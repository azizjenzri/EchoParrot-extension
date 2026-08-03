import * as cheerio from 'cheerio';
import { isIgnoredResource, isSameOrigin, resolveUrl } from './urlUtils';

export interface ExtractedPage {
  title: string | null;
  links: string[];
}

/**
 * Parses an HTML document and returns the deduplicated, filtered set of
 * internal, crawlable links found in it, plus the page <title>.
 * External links, anchors, non-http schemes, and static assets
 * (images/css/js/pdf/fonts/archives/media) are dropped here.
 */
export function extractPageLinks(html: string, pageUrl: string, rootUrl: string): ExtractedPage {
  const $ = cheerio.load(html);
  const title = $('title').first().text().trim() || null;

  const seen = new Set<string>();
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href) return;
    const resolved = resolveUrl(pageUrl, href);
    if (!resolved) return;
    if (!isSameOrigin(rootUrl, resolved)) return;
    if (isIgnoredResource(resolved)) return;
    seen.add(resolved);
  });

  return { title, links: Array.from(seen) };
}
