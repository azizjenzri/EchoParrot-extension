/** Builds a filename-safe, human-readable .md name from a crawled URL. */
export function urlToFileName(targetUrl: string): string {
  const url = new URL(targetUrl);
  let base = `${url.hostname}${url.pathname}`;
  if (base.endsWith('/')) base += 'index';
  base = base.replace(/[^a-zA-Z0-9/_-]/g, '-');
  base = base.replace(/\//g, '_').replace(/-+/g, '-').replace(/^_+|_+$/g, '');
  if (!base) base = 'page';
  return `${base.slice(0, 150)}.md`;
}
