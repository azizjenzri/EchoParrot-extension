import * as cheerio from 'cheerio';
import type { AnyNode, Element } from 'domhandler';

const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template', 'svg', 'head']);

/**
 * Block-level tags get their own line(s), separated by a blank line from
 * neighboring blocks - mirrors how a div/section/list visually separates
 * content on a page, even though none of them carry markdown syntax of
 * their own the way headings do.
 */
const BLOCK_TAGS = new Set([
  'div', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside',
  'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
  'blockquote', 'pre', 'form', 'figure', 'figcaption',
]);

// A <nav>/<footer> nested under one of these is scoped to a widget or article
// (e.g. an <article><footer> holding post metadata) rather than being the
// page's own chrome, so it's left in place for the Content section instead of
// being pulled into Navbar/Footer.
const NAV_EXCLUDE_ANCESTORS = 'main, article, section, aside, footer';
const FOOTER_EXCLUDE_ANCESTORS = 'main, article, section, aside';

/**
 * Walks a DOM subtree and returns its content as text blocks: headings
 * (h1-h6) become `#`.."######" markdown-style lines, paragraphs and other
 * block-level containers (div, li, section, ...) become their own
 * blank-line-separated blocks, and inline elements (span, a, strong, ...)
 * just contribute their text to the enclosing block. No tags, attributes,
 * or scripts/styles survive in the output.
 */
function extractBlocks($: cheerio.CheerioAPI, root: AnyNode): string[] {
  const blocks: string[] = [];
  let inline = '';

  function flushInline(): void {
    // Text nodes are already whitespace-collapsed as they're ingested, so the
    // only "\n" characters left here are the ones <br> deliberately inserted -
    // preserve those as real line breaks instead of flattening them to spaces.
    const text = inline
      .split('\n')
      .map((line) => collapseWhitespace(line))
      .filter(Boolean)
      .join('\n');
    if (text) blocks.push(text);
    inline = '';
  }

  function walk(node: AnyNode): void {
    const children = ($(node) as unknown as { contents(): ReturnType<typeof $> }).contents().toArray();
    for (const child of children) {
      if (child.type === 'text') {
        inline += (('data' in child ? child.data : '') ?? '').replace(/\s+/g, ' ');
        continue;
      }
      if (child.type !== 'tag' && child.type !== 'script' && child.type !== 'style') continue;

      const el = child as Element;
      const tag = el.tagName?.toLowerCase();
      if (!tag || SKIP_TAGS.has(tag)) continue;

      const headingLevel = /^h([1-6])$/.exec(tag)?.[1];
      if (headingLevel) {
        flushInline();
        const text = collapseWhitespace($(el).text());
        if (text) blocks.push(`${'#'.repeat(Number(headingLevel))} ${text}`);
        continue;
      }

      if (tag === 'br') {
        inline += '\n';
        continue;
      }

      if (tag === 'p' || BLOCK_TAGS.has(tag)) {
        flushInline();
        walk(el);
        flushInline();
        continue;
      }

      // span, a, strong, em, and any other inline/unrecognized tag: recurse
      // in place so its text joins the surrounding block.
      walk(el);
    }
  }

  walk(root);
  flushInline();

  return blocks.filter(Boolean);
}

function joinBlocks(blocks: string[]): string {
  return blocks.join('\n\n').trim();
}

/**
 * Converts a raw HTML document into structured, text-only content. Pages
 * with page-level <nav> and/or <footer> landmarks come back split into
 * "## Navbar" / "## Content" / "## Footer" sections; pages with neither
 * (or fragments with no chrome at all) come back as a single unlabeled block.
 */
export function extractStructuredText(html: string): string {
  const $ = cheerio.load(html);
  const root = $('body').length ? $('body').get(0) : $.root().get(0);
  if (!root) return '';

  const navElements = $('nav')
    .filter((_, el) => $(el).parents(NAV_EXCLUDE_ANCESTORS).length === 0)
    .toArray();
  const footerElements = $('footer')
    .filter((_, el) => $(el).parents(FOOTER_EXCLUDE_ANCESTORS).length === 0)
    .toArray();

  const navbarText = joinBlocks(navElements.flatMap((el) => extractBlocks($, el)));
  const footerText = joinBlocks(footerElements.flatMap((el) => extractBlocks($, el)));

  // Pull the chrome out before walking the rest, so its text isn't duplicated
  // in the Content section.
  for (const el of [...navElements, ...footerElements]) $(el).remove();
  const contentText = joinBlocks(extractBlocks($, root));

  if (!navbarText && !footerText) return contentText;

  const sections: string[] = [];
  if (navbarText) sections.push(`## Navbar\n\n${navbarText}`);
  sections.push(`## Content\n\n${contentText}`);
  if (footerText) sections.push(`## Footer\n\n${footerText}`);

  return sections.join('\n\n').trim();
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}
