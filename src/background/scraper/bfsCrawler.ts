import { extractPageLinks } from './linkExtractor';
import { RobotsChecker } from './robotsChecker';
import { getDisplayPath, normalizeUrl } from './urlUtils';
import { fetchWithTimeout } from './fetchUtils';
import type { DiscoveredPage, DiscoveryOptions, DiscoveryStats } from './types';

interface QueueItem {
  url: string;
  depth: number;
  parentUrl?: string;
}

export interface CrawlerCallbacks {
  onPageAdded: (page: DiscoveredPage) => void;
  onPageUpdated: (pageId: string, patch: Partial<DiscoveredPage>) => void;
  onStats: (stats: Partial<DiscoveryStats>) => void;
  isCancelled: () => boolean;
}

/**
 * Breadth-first internal-link crawler. Discovers pages up to `maxDepth` /
 * `maxPages`, skipping duplicates, external hosts, and static assets
 * (filtering happens in linkExtractor / urlUtils). Runs a bounded worker
 * pool so multiple pages are fetched concurrently while staying BFS-ordered
 * overall (children are only enqueued after their parent resolves).
 */
export class BfsCrawler {
  private readonly queue: QueueItem[] = [];
  private readonly visited = new Set<string>();
  private readonly robotsChecker = new RobotsChecker();
  private crawledCount = 0;

  constructor(
    private readonly rootUrl: string,
    private readonly options: DiscoveryOptions,
    private readonly callbacks: CrawlerCallbacks,
  ) {}

  async run(): Promise<void> {
    const normalizedRoot = normalizeUrl(this.rootUrl);
    this.visited.add(normalizedRoot);
    this.queue.push({ url: normalizedRoot, depth: 0 });

    await new Promise<void>((resolve) => {
      let active = 0;

      const maybeFinish = () => {
        if (active === 0 && (this.queue.length === 0 || this.callbacks.isCancelled())) resolve();
      };

      const spawn = () => {
        if (this.callbacks.isCancelled()) return maybeFinish();
        while (active < this.options.concurrency && this.queue.length > 0) {
          const item = this.queue.shift()!;
          active++;
          this.processItem(item)
            .catch(() => undefined)
            .finally(() => {
              active--;
              spawn();
              maybeFinish();
            });
        }
        maybeFinish();
      };

      spawn();
    });

    this.callbacks.onStats({ currentUrl: null, queued: 0, crawled: this.crawledCount, discovered: this.visited.size });
  }

  private async processItem({ url, depth, parentUrl }: QueueItem): Promise<void> {
    const id = crypto.randomUUID();
    const discoveredAt = new Date().toISOString();

    this.callbacks.onPageAdded({
      id,
      url,
      path: getDisplayPath(url),
      depth,
      status: 'crawling',
      parentUrl,
      discoveredAt,
    });
    this.callbacks.onStats({ currentUrl: url, queued: this.queue.length, discovered: this.visited.size });

    try {
      if (this.options.respectRobotsTxt && !(await this.robotsChecker.isAllowed(url))) {
        this.callbacks.onPageUpdated(id, {
          status: 'error',
          error: 'Disallowed by robots.txt',
          lastCrawledAt: new Date().toISOString(),
        });
        return;
      }

      const response = await fetchWithTimeout(url, 10_000);
      const contentType = response.headers.get('content-type') ?? '';
      const isHtml = contentType.includes('html') || contentType === '';
      const lastCrawledAt = new Date().toISOString();
      const isOk = response.status >= 200 && response.status < 400;
      const html = isOk ? await response.text() : '';

      let title: string | undefined;
      if (isOk && isHtml && html) {
        const extracted = extractPageLinks(html, url, this.rootUrl);
        title = extracted.title ?? undefined;
        if (depth < this.options.maxDepth) {
          this.enqueueChildren(extracted.links, url, depth + 1);
        }
      }

      this.callbacks.onPageUpdated(id, {
        status: isOk ? 'success' : 'error',
        httpStatus: response.status,
        title,
        error: isOk ? undefined : `Request failed with status ${response.status}`,
        lastCrawledAt,
      });
    } catch (err) {
      this.callbacks.onPageUpdated(id, {
        status: 'error',
        error: err instanceof Error ? err.message : 'Request failed',
        lastCrawledAt: new Date().toISOString(),
      });
    } finally {
      this.crawledCount++;
      this.callbacks.onStats({ crawled: this.crawledCount, queued: this.queue.length, discovered: this.visited.size });
    }
  }

  private enqueueChildren(links: string[], parentUrl: string, childDepth: number): void {
    for (const link of links) {
      if (this.visited.size >= this.options.maxPages) break;
      if (this.visited.has(link)) continue;
      this.visited.add(link);
      this.queue.push({ url: link, depth: childDepth, parentUrl });
    }
  }
}
