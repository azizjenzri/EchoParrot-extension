export type JobStatus = 'queued' | 'running' | 'completed' | 'failed';

export type PageStatus = 'pending' | 'crawling' | 'success' | 'error';

export interface DiscoveredPage {
  id: string;
  url: string;
  path: string;
  depth: number;
  status: PageStatus;
  httpStatus?: number;
  parentUrl?: string;
  title?: string;
  discoveredAt: string;
  lastCrawledAt?: string;
  error?: string;
}

export interface DiscoveryOptions {
  maxDepth: number;
  maxPages: number;
  respectRobotsTxt: boolean;
  concurrency: number;
}

export interface DiscoveryStats {
  discovered: number;
  crawled: number;
  queued: number;
  currentUrl: string | null;
}

export interface DiscoveryJob {
  id: string;
  rootUrl: string;
  status: JobStatus;
  options: DiscoveryOptions;
  pages: DiscoveredPage[];
  stats: DiscoveryStats;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export type ScrapeResultStatus = 'pending' | 'success' | 'error';

export interface ScrapeResult {
  id: string;
  pageId: string;
  url: string;
  status: ScrapeResultStatus;
  httpStatus?: number;
  byteSize?: number;
  fileName?: string;
  durationMs?: number;
  error?: string;
  scrapedAt?: string;
}

export interface ScrapeStats {
  total: number;
  completed: number;
  remaining: number;
  successCount: number;
  errorCount: number;
  currentUrl: string | null;
  avgDurationMs: number;
  etaSeconds: number | null;
}

export interface ScrapeJob {
  id: string;
  discoveryJobId: string;
  status: JobStatus;
  results: ScrapeResult[];
  stats: ScrapeStats;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
}
