/** URL parsing, validation, and filtering helpers shared by the crawler. */

const IGNORED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.bmp', '.avif',
  '.css', '.js', '.mjs', '.map',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.zip', '.rar', '.tar', '.gz', '.7z',
  '.mp3', '.mp4', '.wav', '.avi', '.mov', '.webm', '.ogg',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
  '.json', '.xml', '.rss', '.atom',
]);

const NON_CRAWLABLE_SCHEMES = ['mailto:', 'tel:', 'javascript:', 'sms:', 'data:', 'ftp:', 'whatsapp:'];

/** Validates a user-supplied root URL (must be absolute http/https). */
export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Normalizes a URL for deduplication: strips hash/fragment, trailing slash, default ports. */
export function normalizeUrl(rawUrl: string): string {
  const url = new URL(rawUrl);
  url.hash = '';
  if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) {
    url.port = '';
  }
  let normalized = url.toString();
  if (normalized.endsWith('/') && url.pathname === '/') {
    normalized = normalized.slice(0, -1) + '/';
  } else if (normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

/** Resolves an href found on a page against the page's own URL. Returns null if unresolvable or non-http. */
export function resolveUrl(baseUrl: string, href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  if (NON_CRAWLABLE_SCHEMES.some((scheme) => trimmed.toLowerCase().startsWith(scheme))) return null;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    return normalizeUrl(resolved.toString());
  } catch {
    return null;
  }
}

/** True when target shares the same hostname as the root (internal link). */
export function isSameOrigin(rootUrl: string, targetUrl: string): boolean {
  try {
    const root = new URL(rootUrl);
    const target = new URL(targetUrl);
    return root.hostname.replace(/^www\./, '') === target.hostname.replace(/^www\./, '');
  } catch {
    return false;
  }
}

/** True when the URL points at a static asset we should never crawl or fetch (images, css, js, pdf, ...). */
export function isIgnoredResource(targetUrl: string): boolean {
  try {
    const { pathname } = new URL(targetUrl);
    const lastDot = pathname.lastIndexOf('.');
    if (lastDot === -1) return false;
    const ext = pathname.slice(lastDot).toLowerCase();
    return IGNORED_EXTENSIONS.has(ext);
  } catch {
    return true;
  }
}

/** Returns the pathname (+ search) portion of a URL for compact table display. */
export function getDisplayPath(targetUrl: string): string {
  try {
    const url = new URL(targetUrl);
    return `${url.pathname}${url.search}` || '/';
  } catch {
    return targetUrl;
  }
}

export function getOrigin(targetUrl: string): string {
  return new URL(targetUrl).origin;
}
