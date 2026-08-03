import { zipSync, strToU8 } from 'fflate';
import { BfsCrawler } from './bfsCrawler';
import { extractStructuredText } from './textExtractor';
import { runWithConcurrency } from './concurrency';
import { isValidHttpUrl, normalizeUrl } from './urlUtils';
import { urlToFileName } from './fileUtils';
import { fetchWithTimeout } from './fetchUtils';
import type { DiscoveryJob, DiscoveryOptions, ScrapeJob, ScrapeResult } from './types';
import type { ApiResponse } from '../../types/types';

const DEFAULT_DISCOVERY_OPTIONS: DiscoveryOptions = {
  maxDepth: 3,
  maxPages: 200,
  respectRobotsTxt: false,
  concurrency: 5,
};
const DEFAULT_SCRAPE_CONCURRENCY = 5;
const SCRAPE_TIMEOUT_MS = 20_000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

interface DiscoveryStartPayload {
  url: string;
  maxDepth?: number;
  maxPages?: number;
  respectRobotsTxt?: boolean;
  concurrency?: number;
}

interface ScrapeStartPayload {
  discoveryJobId: string;
  scrapeAll?: boolean;
  pageIds?: string[];
  concurrency?: number;
}

/**
 * Runs the whole discover -> scrape -> export pipeline inside the extension's
 * own background service worker — no separate server. Job metadata and
 * scraped text both live only in memory for the service worker's lifetime
 * (mirrors the original design's in-memory JobStore, adapted for a context
 * with no filesystem). If Chrome kills the service worker mid-crawl (e.g. the
 * popup is closed for an extended stretch with no polling messages arriving),
 * an in-flight job can stall — an accepted trade-off of running with no
 * external process, not something a persistence layer would fully fix here.
 */
class ScraperEngine {
  private discoveryJobs = new Map<string, DiscoveryJob>();
  private scrapeJobs = new Map<string, ScrapeJob>();
  private cancelledDiscovery = new Set<string>();
  private cancelledScrape = new Set<string>();
  // scrapeJobId -> fileName -> extracted text
  private textStore = new Map<string, Map<string, string>>();
  // scrapeJobId -> filenames already claimed, to dedupe collisions like the original StorageService did
  private usedNames = new Map<string, Set<string>>();

  startDiscovery(payload: DiscoveryStartPayload): ApiResponse<{ jobId: string; job: DiscoveryJob }> {
    if (!payload.url || !isValidHttpUrl(payload.url)) {
      return { success: false, error: 'Invalid URL - must be an absolute http:// or https:// address.' };
    }

    const options: DiscoveryOptions = {
      maxDepth: clamp(payload.maxDepth ?? DEFAULT_DISCOVERY_OPTIONS.maxDepth, 1, 10),
      maxPages: clamp(payload.maxPages ?? DEFAULT_DISCOVERY_OPTIONS.maxPages, 1, 1000),
      respectRobotsTxt: payload.respectRobotsTxt ?? DEFAULT_DISCOVERY_OPTIONS.respectRobotsTxt,
      concurrency: clamp(payload.concurrency ?? DEFAULT_DISCOVERY_OPTIONS.concurrency, 1, 20),
    };

    const job: DiscoveryJob = {
      id: crypto.randomUUID(),
      rootUrl: normalizeUrl(payload.url),
      status: 'queued',
      options,
      pages: [],
      stats: { discovered: 0, crawled: 0, queued: 0, currentUrl: null },
      error: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
    };

    this.discoveryJobs.set(job.id, job);
    void this.runDiscoveryJob(job);
    return { success: true, data: { jobId: job.id, job } };
  }

  getDiscoveryJob(jobId: string): ApiResponse<{ job: DiscoveryJob }> {
    const job = this.discoveryJobs.get(jobId);
    if (!job) return { success: false, error: 'Discovery job not found.' };
    return { success: true, data: { job } };
  }

  cancelDiscovery(jobId: string): ApiResponse<{ cancelled: boolean }> {
    const job = this.discoveryJobs.get(jobId);
    const cancelled = !!job && job.status === 'running';
    if (cancelled) this.cancelledDiscovery.add(jobId);
    return { success: true, data: { cancelled } };
  }

  startScrape(payload: ScrapeStartPayload): ApiResponse<{ jobId: string; job: ScrapeJob }> {
    const discoveryJob = this.discoveryJobs.get(payload.discoveryJobId);
    if (!discoveryJob) return { success: false, error: 'Discovery job not found.' };

    const successfulPages = discoveryJob.pages.filter((p) => p.status === 'success');
    const selected = payload.scrapeAll
      ? successfulPages
      : successfulPages.filter((p) => (payload.pageIds || []).includes(p.id));

    if (selected.length === 0) {
      return { success: false, error: 'Provide at least one pageId, or set scrapeAll to true.' };
    }

    const job: ScrapeJob = {
      id: crypto.randomUUID(),
      discoveryJobId: payload.discoveryJobId,
      status: 'queued',
      results: selected.map((page) => ({
        id: crypto.randomUUID(),
        pageId: page.id,
        url: page.url,
        status: 'pending' as const,
      })),
      stats: {
        total: selected.length,
        completed: 0,
        remaining: selected.length,
        successCount: 0,
        errorCount: 0,
        currentUrl: null,
        avgDurationMs: 0,
        etaSeconds: null,
      },
      error: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
    };

    this.scrapeJobs.set(job.id, job);
    this.textStore.set(job.id, new Map());
    this.usedNames.set(job.id, new Set());
    void this.runScrapeJob(job, clamp(payload.concurrency ?? DEFAULT_SCRAPE_CONCURRENCY, 1, 20));
    return { success: true, data: { jobId: job.id, job } };
  }

  getScrapeJob(jobId: string): ApiResponse<{ job: ScrapeJob }> {
    const job = this.scrapeJobs.get(jobId);
    if (!job) return { success: false, error: 'Scrape job not found.' };
    return { success: true, data: { job } };
  }

  cancelScrape(jobId: string): ApiResponse<{ cancelled: boolean }> {
    const job = this.scrapeJobs.get(jobId);
    const cancelled = !!job && job.status === 'running';
    if (cancelled) this.cancelledScrape.add(jobId);
    return { success: true, data: { cancelled } };
  }

  async retryPage(jobId: string, pageId: string): Promise<ApiResponse<{ result: ScrapeResult }>> {
    const job = this.scrapeJobs.get(jobId);
    if (!job) return { success: false, error: 'Scrape job not found.' };
    const result = job.results.find((r) => r.pageId === pageId);
    if (!result) return { success: false, error: 'Page result not found.' };

    result.status = 'pending';
    result.error = undefined;
    await this.scrapeOne(job, result);
    this.recalculateStats(job);
    return { success: true, data: { result } };
  }

  getPageText(jobId: string, pageId: string): ApiResponse<string> {
    const job = this.scrapeJobs.get(jobId);
    if (!job) return { success: false, error: 'Scrape job not found.' };
    const result = job.results.find((r) => r.pageId === pageId);
    if (!result || result.status !== 'success' || !result.fileName) {
      return { success: false, error: 'Scrape result not found.' };
    }
    const text = this.textStore.get(jobId)?.get(result.fileName);
    if (text === undefined) return { success: false, error: 'Scraped text not found.' };
    return { success: true, data: text };
  }

  exportZipBlob(jobId: string): ApiResponse<{ blob: Blob; fileName: string }> {
    const job = this.scrapeJobs.get(jobId);
    if (!job) return { success: false, error: 'Scrape job not found.' };
    const files = this.textStore.get(jobId);
    if (!files || files.size === 0) return { success: false, error: 'Nothing to export yet.' };

    const zipInput: Record<string, Uint8Array> = {};
    for (const [fileName, text] of files) {
      zipInput[fileName] = strToU8(text);
    }
    const zipped = zipSync(zipInput, { level: 9 });
    const blob = new Blob([zipped as BlobPart], { type: 'application/zip' });
    return { success: true, data: { blob, fileName: `scrape-${jobId}.zip` } };
  }

  private async runDiscoveryJob(job: DiscoveryJob): Promise<void> {
    job.status = 'running';

    const crawler = new BfsCrawler(job.rootUrl, job.options, {
      onPageAdded: (page) => job.pages.push(page),
      onPageUpdated: (pageId, patch) => {
        const page = job.pages.find((p) => p.id === pageId);
        if (page) Object.assign(page, patch);
      },
      onStats: (patch) => Object.assign(job.stats, patch),
      isCancelled: () => this.cancelledDiscovery.has(job.id),
    });

    try {
      await crawler.run();
      const wasCancelled = this.cancelledDiscovery.has(job.id);
      job.status = wasCancelled ? 'failed' : 'completed';
      if (wasCancelled) job.error = 'Discovery cancelled by user.';
    } catch (err) {
      job.status = 'failed';
      job.error = err instanceof Error ? err.message : 'Unknown crawler error.';
    } finally {
      job.stats.currentUrl = null;
      job.finishedAt = new Date().toISOString();
      this.cancelledDiscovery.delete(job.id);
    }
  }

  private async runScrapeJob(job: ScrapeJob, concurrency: number): Promise<void> {
    job.status = 'running';
    try {
      await runWithConcurrency(job.results, concurrency, async (result) => {
        if (this.cancelledScrape.has(job.id)) return;
        await this.scrapeOne(job, result);
        this.recalculateStats(job);
      });
      job.status = this.cancelledScrape.has(job.id) ? 'failed' : 'completed';
      if (this.cancelledScrape.has(job.id)) job.error = 'Scrape cancelled by user.';
    } catch (err) {
      job.status = 'failed';
      job.error = err instanceof Error ? err.message : 'Unknown scrape error.';
    } finally {
      job.stats.currentUrl = null;
      job.finishedAt = new Date().toISOString();
      this.cancelledScrape.delete(job.id);
    }
  }

  private async scrapeOne(job: ScrapeJob, result: ScrapeResult): Promise<void> {
    job.stats.currentUrl = result.url;
    const startedAt = Date.now();

    try {
      const response = await fetchWithTimeout(result.url, SCRAPE_TIMEOUT_MS);
      const durationMs = Date.now() - startedAt;
      const isOk = response.status >= 200 && response.status < 400;

      if (isOk) {
        const html = await response.text();
        const text = extractStructuredText(html);
        const fileName = this.claimFileName(job.id, result.url);
        this.textStore.get(job.id)!.set(fileName, text);
        Object.assign(result, {
          status: 'success',
          httpStatus: response.status,
          byteSize: new TextEncoder().encode(text).length,
          fileName,
          durationMs,
          error: undefined,
          scrapedAt: new Date().toISOString(),
        });
      } else {
        Object.assign(result, {
          status: 'error',
          httpStatus: response.status,
          durationMs,
          error: `Request failed with status ${response.status}`,
          scrapedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      Object.assign(result, {
        status: 'error',
        durationMs: Date.now() - startedAt,
        error: err instanceof Error ? err.message : 'Request failed',
        scrapedAt: new Date().toISOString(),
      });
    }
  }

  private claimFileName(scrapeJobId: string, url: string): string {
    const used = this.usedNames.get(scrapeJobId)!;
    const base = urlToFileName(url);
    if (!used.has(base)) {
      used.add(base);
      return base;
    }
    const ext = '.md';
    const stem = base.slice(0, -ext.length);
    let i = 1;
    let candidate = `${stem}-${i}${ext}`;
    while (used.has(candidate)) {
      i++;
      candidate = `${stem}-${i}${ext}`;
    }
    used.add(candidate);
    return candidate;
  }

  private recalculateStats(job: ScrapeJob): void {
    const total = job.results.length;
    const finished = job.results.filter((r) => r.status !== 'pending');
    const successCount = job.results.filter((r) => r.status === 'success').length;
    const errorCount = job.results.filter((r) => r.status === 'error').length;
    const completed = finished.length;
    const remaining = total - completed;
    const durations = finished.map((r) => r.durationMs ?? 0).filter((d) => d > 0);
    const avgDurationMs = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;

    job.stats.total = total;
    job.stats.completed = completed;
    job.stats.remaining = remaining;
    job.stats.successCount = successCount;
    job.stats.errorCount = errorCount;
    job.stats.avgDurationMs = avgDurationMs;
    job.stats.etaSeconds =
      remaining === 0 ? 0 : avgDurationMs > 0 ? Math.round((avgDurationMs * remaining) / 1000) : null;
  }
}

const engine = new ScraperEngine();

export const scraperService = {
  async startDiscovery(payload: DiscoveryStartPayload) {
    return engine.startDiscovery(payload);
  },
  async getDiscoveryJob(jobId: string) {
    return engine.getDiscoveryJob(jobId);
  },
  async cancelDiscovery(jobId: string) {
    return engine.cancelDiscovery(jobId);
  },
  async startScrape(payload: ScrapeStartPayload) {
    return engine.startScrape(payload);
  },
  async getScrapeJob(jobId: string) {
    return engine.getScrapeJob(jobId);
  },
  async cancelScrape(jobId: string) {
    return engine.cancelScrape(jobId);
  },
  async retryPage(jobId: string, pageId: string) {
    return engine.retryPage(jobId, pageId);
  },
  async getPageText(jobId: string, pageId: string) {
    return engine.getPageText(jobId, pageId);
  },
  async exportZipBlob(jobId: string) {
    return engine.exportZipBlob(jobId);
  },
};
