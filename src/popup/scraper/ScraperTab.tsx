import { useEffect, useMemo, useRef, useState } from 'react';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { IconButton, Tooltip } from '@mui/material';
import { i18n } from '../../utils/i18n';

interface DiscoveredPage {
  id: string;
  url: string;
  path: string;
  depth: number;
  status: 'pending' | 'crawling' | 'success' | 'error';
  title?: string;
  lastCrawledAt?: string;
  error?: string;
}

interface DiscoveryJob {
  id: string;
  rootUrl: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  pages: DiscoveredPage[];
  stats: { discovered: number; crawled: number; queued: number; currentUrl: string | null };
  error: string | null;
}

interface ScrapeResult {
  id: string;
  pageId: string;
  url: string;
  status: 'pending' | 'success' | 'error';
  fileName?: string;
  error?: string;
}

interface ScrapeJob {
  id: string;
  discoveryJobId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  results: ScrapeResult[];
  stats: { total: number; completed: number; remaining: number; successCount: number; errorCount: number };
  error: string | null;
}

const POLL_INTERVAL_MS = 1500;
const PAGE_SIZE = 8;
type SortKey = 'status' | 'url' | 'depth' | 'lastCrawledAt';
type StatusFilter = 'all' | DiscoveredPage['status'];

function formatRelativeTime(isoDate?: string): string {
  if (!isoDate) return '-';
  const diffSec = Math.round((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (diffSec < 5) return i18n.scraper.justNow();
  if (diffSec < 60) return i18n.scraper.secondsAgo(diffSec);
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return i18n.scraper.minutesAgo(diffMin);
  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return i18n.scraper.hoursAgo(diffHour);
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function StatusPill({ status }: { status: string }) {
  const labels: Record<string, string> = {
    success: i18n.scraper.statusSuccess(),
    error: i18n.scraper.statusError(),
    pending: i18n.scraper.statusPending(),
    crawling: i18n.scraper.statusCrawling(),
  };
  const colors: Record<string, string> = {
    success: '#22c55e',
    error: 'var(--dark-danger)',
    pending: 'var(--dark-placeholder)',
    crawling: 'var(--dark-primary)',
  };
  const color = colors[status] || 'var(--dark-placeholder)';
  return (
    <span
      style={{
        fontSize: 10,
        fontWeight: 600,
        padding: '3px 8px',
        borderRadius: 999,
        background: `${color}22`,
        color,
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      {labels[status] || status}
    </span>
  );
}

export default function ScraperTab() {
  const [url, setUrl] = useState('');
  const [maxDepth, setMaxDepth] = useState(3);
  const [maxPages, setMaxPages] = useState(200);
  const [respectRobotsTxt, setRespectRobotsTxt] = useState(false);

  const [discoveryJob, setDiscoveryJob] = useState<DiscoveryJob | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [selectedPageIds, setSelectedPageIds] = useState<Set<string>>(new Set());

  const [pageSearch, setPageSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('depth' as SortKey);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [tablePage, setTablePage] = useState(1);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [scrapeJob, setScrapeJob] = useState<ScrapeJob | null>(null);
  const [scraping, setScraping] = useState(false);

  const [viewingText, setViewingText] = useState<{ pageId: string; text: string } | null>(null);
  const [ragSentIds, setRagSentIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');

  const discoveryPollRef = useRef<number | null>(null);
  const scrapePollRef = useRef<number | null>(null);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.url) setUrl(tabs[0].url);
    });
    return () => {
      if (discoveryPollRef.current) clearInterval(discoveryPollRef.current);
      if (scrapePollRef.current) clearInterval(scrapePollRef.current);
    };
  }, []);

  // "/" focuses the discovered-pages search, unless the user is already typing somewhere.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== '/') return;
      const active = document.activeElement;
      const isTyping = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement;
      if (isTyping) return;
      e.preventDefault();
      searchInputRef.current?.focus();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function startDiscovery() {
    if (!url.trim()) return;
    setError('');
    setDiscovering(true);
    setDiscoveryJob(null);
    setScrapeJob(null);
    setSelectedPageIds(new Set());
    setPageSearch('');
    setStatusFilter('all');
    setTablePage(1);

    chrome.runtime.sendMessage(
      { action: 'scraperStartDiscovery', payload: { url: url.trim(), maxDepth, maxPages, respectRobotsTxt } },
      (response) => {
        if (chrome.runtime.lastError || !response?.success) {
          setError(response?.error || i18n.scraper.apiUnreachable());
          setDiscovering(false);
          return;
        }
        setDiscoveryJob(response.job);
        pollDiscoveryJob(response.jobId);
      }
    );
  }

  function pollDiscoveryJob(jobId: string) {
    if (discoveryPollRef.current) clearInterval(discoveryPollRef.current);
    discoveryPollRef.current = window.setInterval(() => {
      chrome.runtime.sendMessage({ action: 'scraperGetDiscoveryJob', jobId }, (response) => {
        if (chrome.runtime.lastError || !response?.success) return;
        const job: DiscoveryJob = response.job;
        setDiscoveryJob(job);
        if (job.status === 'completed' || job.status === 'failed') {
          setDiscovering(false);
          if (discoveryPollRef.current) clearInterval(discoveryPollRef.current);
        }
      });
    }, POLL_INTERVAL_MS);
  }

  function togglePageSelected(pageId: string) {
    setSelectedPageIds((prev) => {
      const next = new Set(prev);
      if (next.has(pageId)) next.delete(pageId); else next.add(pageId);
      return next;
    });
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  function startScrape(scrapeAll: boolean) {
    if (!discoveryJob) return;
    setError('');
    setScraping(true);
    setScrapeJob(null);
    setRagSentIds(new Set());

    chrome.runtime.sendMessage(
      {
        action: 'scraperStartScrape',
        payload: { discoveryJobId: discoveryJob.id, scrapeAll, pageIds: Array.from(selectedPageIds) },
      },
      (response) => {
        if (chrome.runtime.lastError || !response?.success) {
          setError(response?.error || i18n.scraper.apiUnreachable());
          setScraping(false);
          return;
        }
        setScrapeJob(response.job);
        pollScrapeJob(response.jobId);
      }
    );
  }

  function pollScrapeJob(jobId: string) {
    if (scrapePollRef.current) clearInterval(scrapePollRef.current);
    scrapePollRef.current = window.setInterval(() => {
      chrome.runtime.sendMessage({ action: 'scraperGetScrapeJob', jobId }, (response) => {
        if (chrome.runtime.lastError || !response?.success) return;
        const job: ScrapeJob = response.job;
        setScrapeJob(job);
        if (job.status === 'completed' || job.status === 'failed') {
          setScraping(false);
          if (scrapePollRef.current) clearInterval(scrapePollRef.current);
        }
      });
    }, POLL_INTERVAL_MS);
  }

  function retryPage(pageId: string) {
    if (!scrapeJob) return;
    chrome.runtime.sendMessage({ action: 'scraperRetryPage', jobId: scrapeJob.id, pageId }, (response) => {
      if (chrome.runtime.lastError || !response?.success) return;
      setScrapeJob((job) => {
        if (!job) return job;
        const results = job.results.map((r) => (r.pageId === pageId ? { ...r, ...response.result } : r));
        return { ...job, results };
      });
    });
  }

  function viewText(result: ScrapeResult) {
    if (!scrapeJob) return;
    chrome.runtime.sendMessage(
      { action: 'scraperGetPageText', jobId: scrapeJob.id, pageId: result.pageId },
      (response) => {
        if (chrome.runtime.lastError || !response?.success) return;
        setViewingText({ pageId: result.pageId, text: response.text });
      }
    );
  }

  function sendToRag(result: ScrapeResult) {
    if (!scrapeJob) return;
    chrome.runtime.sendMessage(
      { action: 'scraperGetPageText', jobId: scrapeJob.id, pageId: result.pageId },
      (textResponse) => {
        if (chrome.runtime.lastError || !textResponse?.success) return;
        chrome.runtime.sendMessage(
          {
            action: 'saveScrapedContentToRag',
            payload: {
              name: result.url,
              file: result.fileName || result.url,
              file_type: 'text/markdown',
              rag_type: 'plugin',
              file_content_text: textResponse.text,
            },
          },
          (ragResponse) => {
            if (chrome.runtime.lastError || !ragResponse?.success) return;
            setRagSentIds((prev) => new Set(prev).add(result.pageId));
          }
        );
      }
    );
  }

  function exportZip() {
    if (!scrapeJob) return;
    chrome.runtime.sendMessage({ action: 'scraperDownloadExportZip', jobId: scrapeJob.id }, () => {
      /* chrome.downloads handles delivery; nothing further to do here */
    });
  }

  function copyUrl(pageUrl: string) {
    navigator.clipboard.writeText(pageUrl);
  }

  const filteredPages = useMemo(() => {
    const pages = discoveryJob?.pages || [];
    const term = pageSearch.trim().toLowerCase();
    return pages.filter((p) => {
      const matchesTerm = !term || p.url.toLowerCase().includes(term) || (p.title ?? '').toLowerCase().includes(term);
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      return matchesTerm && matchesStatus;
    });
  }, [discoveryJob, pageSearch, statusFilter]);

  const sortedPages = useMemo(() => {
    const copy = [...filteredPages];
    copy.sort((a, b) => {
      let result = 0;
      if (sortKey === 'url') result = a.url.localeCompare(b.url);
      else if (sortKey === 'depth') result = a.depth - b.depth;
      else if (sortKey === 'status') result = a.status.localeCompare(b.status);
      else result = (a.lastCrawledAt ?? '').localeCompare(b.lastCrawledAt ?? '');
      return sortDir === 'asc' ? result : -result;
    });
    return copy;
  }, [filteredPages, sortKey, sortDir]);

  const totalTablePages = Math.max(1, Math.ceil(sortedPages.length / PAGE_SIZE));
  const currentTablePage = Math.min(tablePage, totalTablePages);
  const paginatedPages = sortedPages.slice((currentTablePage - 1) * PAGE_SIZE, currentTablePage * PAGE_SIZE);

  const selectablePageIds = useMemo(
    () => filteredPages.filter((p) => p.status === 'success').map((p) => p.id),
    [filteredPages]
  );
  const selectedInFilter = selectablePageIds.filter((id) => selectedPageIds.has(id));
  const allFilteredSelected = selectablePageIds.length > 0 && selectedInFilter.length === selectablePageIds.length;
  const someFilteredSelected = selectedInFilter.length > 0 && !allFilteredSelected;

  function handleSelectAllToggle() {
    setSelectedPageIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        selectablePageIds.forEach((id) => next.delete(id));
      } else {
        selectablePageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }

  const successfulPages = (discoveryJob?.pages || []).filter((p) => p.status === 'success');
  const discoveryProgress = discoveryJob ? Math.min(100, (discoveryJob.pages.length / maxPages) * 100) : 0;
  const heroStatusLabel = discoveryJob
    ? discovering
      ? discoveryJob.stats.currentUrl || i18n.scraper.startingCrawl()
      : i18n.scraper.pagesDiscovered(discoveryJob.pages.length)
    : '';

  return (
    <div className="max-w-800 m-auto">
      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--dark-text)' }}>{i18n.scraper.heroTitle()}</h2>
        <p style={{ fontSize: 12, color: 'var(--dark-placeholder)', marginTop: 4, lineHeight: 1.5 }}>
          {i18n.scraper.heroSubtitle()}
        </p>

        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <PublicOutlinedIcon
              fontSize="small"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--dark-placeholder)' }}
            />
            <input
              type="text"
              placeholder={i18n.scraper.urlPlaceholder()}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={discovering}
              className="input-field"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
          <button
            onClick={startDiscovery}
            className="button button-primary"
            disabled={discovering || !url.trim()}
            style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
          >
            <SearchIcon fontSize="small" /> {discovering ? i18n.scraper.discovering() : i18n.scraper.discover()}
          </button>
        </div>

        <div className="flex-gap" style={{ marginTop: 10, alignItems: 'center' }}>
          <label style={{ fontSize: 11, color: 'var(--dark-placeholder)', display: 'flex', alignItems: 'center', gap: 4 }}>
            depth
            <input
              type="number"
              min={1}
              max={10}
              value={maxDepth}
              onChange={(e) => setMaxDepth(Number(e.target.value))}
              className="input-field"
              style={{ width: 56, padding: '4px 6px', fontSize: 11 }}
            />
          </label>
          <label style={{ fontSize: 11, color: 'var(--dark-placeholder)', display: 'flex', alignItems: 'center', gap: 4 }}>
            max pages
            <input
              type="number"
              min={1}
              max={1000}
              value={maxPages}
              onChange={(e) => setMaxPages(Number(e.target.value))}
              className="input-field"
              style={{ width: 70, padding: '4px 6px', fontSize: 11 }}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--dark-placeholder)' }}>
            <input
              type="checkbox"
              checked={respectRobotsTxt}
              onChange={(e) => setRespectRobotsTxt(e.target.checked)}
            />
            robots.txt
          </label>
        </div>

        {discoveryJob && (
          <div style={{ marginTop: 16 }}>
            <div className="flex-between" style={{ fontSize: 11, color: 'var(--dark-placeholder)', marginBottom: 6 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{heroStatusLabel}</span>
              <span style={{ flexShrink: 0, marginLeft: 8 }}>{discoveryJob.pages.length} / {maxPages}</span>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: 'var(--dark-border)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${discovering ? discoveryProgress : 100}%`,
                  background: discoveryJob.status === 'failed' ? 'var(--dark-danger)' : 'var(--dark-primary)',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        )}

        {error && <p style={{ color: 'var(--dark-danger)', marginTop: 10, fontSize: 12 }}>{error}</p>}
      </div>

      {discoveryJob && (
        <div className="card">
          <div className="flex-between mb-20">
            <div>
              <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--dark-text)' }}>
                {i18n.scraper.discoveredPagesTitle()}
              </h3>
              <p style={{ fontSize: 11, color: 'var(--dark-placeholder)', marginTop: 2 }}>
                {discoveryJob.rootUrl}
              </p>
            </div>
            <div className="flex-gap">
              <button
                onClick={() => startScrape(false)}
                className="button button-secondary"
                disabled={scraping || selectedPageIds.size === 0}
              >
                {i18n.scraper.scrapeSelected()}
              </button>
              <button
                onClick={() => startScrape(true)}
                className="button button-primary"
                disabled={scraping || successfulPages.length === 0}
              >
                {i18n.scraper.scrapeAll()}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <SearchIcon
                fontSize="small"
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--dark-placeholder)' }}
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={i18n.scraper.searchPlaceholder()}
                value={pageSearch}
                onChange={(e) => { setPageSearch(e.target.value); setTablePage(1); }}
                className="input-field"
                style={{ paddingLeft: 34, paddingRight: pageSearch ? 30 : undefined, width: '100%' }}
              />
              {pageSearch && (
                <button
                  onClick={() => setPageSearch('')}
                  style={{
                    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dark-placeholder)',
                    display: 'flex', padding: 2,
                  }}
                >
                  <CloseIcon fontSize="inherit" style={{ fontSize: 14 }} />
                </button>
              )}
            </div>
            {selectedPageIds.size > 0 && (
              <span style={{ fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 999, background: 'var(--dark-primary)', color: '#fff', whiteSpace: 'nowrap' }}>
                {i18n.scraper.selectedCount(selectedPageIds.size)}
              </span>
            )}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as StatusFilter); setTablePage(1); }}
              className="input-field"
              style={{ width: 130, flexShrink: 0 }}
            >
              <option value="all">{i18n.scraper.allStatuses()}</option>
              <option value="success">{i18n.scraper.statusSuccess()}</option>
              <option value="crawling">{i18n.scraper.statusCrawling()}</option>
              <option value="pending">{i18n.scraper.statusPending()}</option>
              <option value="error">{i18n.scraper.statusError()}</option>
            </select>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid var(--dark-border)', borderRadius: 8 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--dark-border)' }}>
                  <th style={{ padding: '8px 6px', width: 28 }}>
                    <input
                      type="checkbox"
                      ref={(el) => { if (el) el.indeterminate = someFilteredSelected; }}
                      checked={allFilteredSelected}
                      disabled={selectablePageIds.length === 0}
                      onChange={handleSelectAllToggle}
                    />
                  </th>
                  {([
                    ['status', i18n.scraper.colStatus()],
                    ['url', i18n.scraper.colUrl()],
                    ['depth', i18n.scraper.colDepth()],
                    ['lastCrawledAt', i18n.scraper.colLastCrawled()],
                  ] as [SortKey, string][]).map(([key, label]) => (
                    <th
                      key={key}
                      onClick={() => toggleSort(key)}
                      style={{ padding: '8px 6px', textAlign: 'left', color: 'var(--dark-placeholder)', fontWeight: 600, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                    >
                      {label}{sortKey === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                    </th>
                  ))}
                  <th style={{ padding: '8px 6px', textAlign: 'right', color: 'var(--dark-placeholder)', fontWeight: 600 }}>
                    {i18n.scraper.colActions()}
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedPages.map((page) => (
                  <tr key={page.id} style={{ borderBottom: '1px solid var(--dark-border)' }}>
                    <td style={{ padding: '8px 6px' }}>
                      <input
                        type="checkbox"
                        checked={selectedPageIds.has(page.id)}
                        onChange={() => togglePageSelected(page.id)}
                        disabled={page.status !== 'success'}
                      />
                    </td>
                    <td style={{ padding: '8px 6px' }}><StatusPill status={page.status} /></td>
                    <td style={{ padding: '8px 6px', maxWidth: 220 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--dark-text)', fontWeight: 500 }} title={page.url}>
                        {page.path}
                      </div>
                      {page.title && (
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--dark-placeholder)', fontSize: 11 }}>
                          {page.title}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '8px 6px' }}>
                      <span style={{ border: '1px solid var(--dark-border)', borderRadius: 999, padding: '1px 7px', fontSize: 11 }}>
                        {page.depth}
                      </span>
                    </td>
                    <td style={{ padding: '8px 6px', color: 'var(--dark-placeholder)', whiteSpace: 'nowrap' }}>
                      {formatRelativeTime(page.lastCrawledAt)}
                    </td>
                    <td style={{ padding: '8px 6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                        <Tooltip title={i18n.scraper.copyUrl()}>
                          <IconButton size="small" onClick={() => copyUrl(page.url)}>
                            <ContentCopyIcon fontSize="inherit" sx={{ color: 'var(--dark-placeholder)' }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={i18n.scraper.openPage()}>
                          <IconButton size="small" onClick={() => window.open(page.url, '_blank', 'noopener')}>
                            <OpenInNewIcon fontSize="inherit" sx={{ color: 'var(--dark-placeholder)' }} />
                          </IconButton>
                        </Tooltip>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!sortedPages.length && (
              <p style={{ fontSize: 12, color: 'var(--dark-placeholder)', textAlign: 'center', padding: 16 }}>
                {i18n.scraper.noPages()}
              </p>
            )}
          </div>

          <div className="flex-between" style={{ marginTop: 10, fontSize: 11, color: 'var(--dark-placeholder)' }}>
            <span>
              {sortedPages.length === 0
                ? i18n.scraper.noMatchFilters()
                : i18n.scraper.showingRange(
                    (currentTablePage - 1) * PAGE_SIZE + 1,
                    (currentTablePage - 1) * PAGE_SIZE + paginatedPages.length,
                    sortedPages.length
                  )}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <IconButton size="small" onClick={() => setTablePage((p) => Math.max(1, p - 1))} disabled={currentTablePage === 1}>
                <ChevronLeftIcon fontSize="inherit" sx={{ color: 'var(--dark-placeholder)' }} />
              </IconButton>
              <span>{i18n.scraper.pageOf(currentTablePage, totalTablePages)}</span>
              <IconButton
                size="small"
                onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
                disabled={currentTablePage === totalTablePages}
              >
                <ChevronRightIcon fontSize="inherit" sx={{ color: 'var(--dark-placeholder)' }} />
              </IconButton>
            </div>
          </div>
        </div>
      )}

      {scrapeJob && (
        <div className="card">
          <div className="flex-between mb-20">
            <span style={{ fontSize: 12, color: 'var(--dark-placeholder)' }}>
              {scrapeJob.stats.successCount}/{scrapeJob.stats.total}
              {scraping ? ` — ${i18n.scraper.scraping()}` : ''}
            </span>
            <button onClick={exportZip} className="button button-secondary" disabled={scrapeJob.stats.successCount === 0}>
              {i18n.scraper.exportZip()}
            </button>
          </div>

          <div className="contact-list">
            {scrapeJob.results.map((result) => (
              <div key={result.id} className="contact-item" style={{ gap: 10 }}>
                <StatusPill status={result.status} />
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div className="popup-contact-name">{result.url}</div>
                  {result.error && (
                    <div className="popup-contact-phone" style={{ fontSize: 11, color: 'var(--dark-danger)' }}>
                      {result.error}
                    </div>
                  )}
                </div>
                <div className="flex-gap" style={{ flexShrink: 0 }}>
                  {result.status === 'success' && (
                    <>
                      <button onClick={() => viewText(result)} className="button button-transparent" style={{ fontSize: 12 }}>
                        {i18n.scraper.viewText()}
                      </button>
                      <button
                        onClick={() => sendToRag(result)}
                        className="button button-transparent"
                        style={{ fontSize: 12 }}
                        disabled={ragSentIds.has(result.pageId)}
                      >
                        {ragSentIds.has(result.pageId) ? i18n.scraper.sentToRag() : i18n.scraper.sendToRag()}
                      </button>
                    </>
                  )}
                  {result.status === 'error' && (
                    <button onClick={() => retryPage(result.pageId)} className="button button-transparent" style={{ fontSize: 12 }}>
                      {i18n.scraper.retry()}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewingText && (
        <div
          className="card"
          style={{ position: 'fixed', inset: 16, overflowY: 'auto', zIndex: 20, background: 'var(--dark-card)' }}
        >
          <button
            onClick={() => setViewingText(null)}
            className="button button-transparent"
            style={{ float: 'right' }}
          >
            ✕
          </button>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, color: 'var(--dark-text)' }}>{viewingText.text}</pre>
        </div>
      )}
    </div>
  );
}
