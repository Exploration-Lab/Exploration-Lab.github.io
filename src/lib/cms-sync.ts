export function escHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Shortens text to at most `max` characters: cut at a word boundary where there is one, closed with "…".
 * Text that already fits is returned as it is (trimmed).
 */
export function softTrim(value: unknown, max: number): string {
  const text = String(value ?? '').trim();
  if (text.length <= max) return text;
  if (max < 2) return text.slice(0, Math.max(0, max));
  let cut = text.slice(0, max - 1);
  // Step back to the last whole word, unless the cut already falls right at the end of a word.
  if (!/\s/.test(text.charAt(max - 1))) {
    const lastSpace = cut.search(/\s\S*$/);
    if (lastSpace >= max * 0.6) cut = cut.slice(0, lastSpace);
  }
  return cut.replace(/[\s,;:.\-–—(]+$/, '') + '…';
}

/** A link that is safe to put in an href: http(s) or mailto only, otherwise empty. */
export function safeHref(url?: string | null): string {
  const u = String(url ?? '').trim();
  return /^(https?:\/\/|mailto:)/i.test(u) ? u : '';
}

export function isFilled(val?: string | null): boolean {
  return Boolean(val && val.trim() !== '' && val.trim() !== '#');
}

// Old addresses that may still turn up in stored data or old links, mapped to the area they became.
const AREA_SLUG_ALIASES: Record<string, string> = {
  'common-sense-and-causal-reasoning': 'reasoning-and-interpretability-in-llms',
};

// Slugs are compared in lower case (the CMS stores them that way) and old names are mapped forward.
export function normalizeAreaSlug(slug?: string | null): string {
  const key = String(slug || '').trim().toLowerCase();
  return AREA_SLUG_ALIASES[key] || key;
}

export function sameAreaSlug(a?: string | null, b?: string | null): boolean {
  const x = normalizeAreaSlug(a);
  const y = normalizeAreaSlug(b);
  return Boolean(x && y && x === y);
}

// Every research area opens on the one page that reads its content from the CMS.
export function resolveAreaHref(slug: string): string {
  return `/research-areas/view?slug=${encodeURIComponent(normalizeAreaSlug(slug))}`;
}

// Minimal, safe renderer for the Markdown stored in a research area's body:
// headings (# and ## become section headings, ### a smaller one), paragraphs, bullet and numbered lists,
// quotes, **bold**, *italic*, `code` and http(s) links. Everything else is shown as plain, escaped text.
export function renderMarkdownLite(md: string, skipHeading = ''): string {
  const inline = (s: string) =>
    escHtml(s)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');

  return String(md || '')
    .replace(/\r\n/g, '\n')
    .replace(/^(#{1,3}\s+.+)$/gm, '\n$1\n') // a heading is always a block of its own
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n');
      const heading = block.match(/^(#{1,3})\s+(.+)$/);
      if (heading && lines.length === 1) {
        if (heading[2].trim().toLowerCase() === skipHeading.trim().toLowerCase()) return '';
        const level = heading[1].length === 3 ? 3 : 2;
        return `<h${level}>${inline(heading[2])}</h${level}>`;
      }
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
        return '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('') + '</ul>';
      }
      if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
        return '<ol>' + lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('') + '</ol>';
      }
      if (lines.every((l) => /^>\s?/.test(l))) {
        return `<blockquote>${inline(lines.map((l) => l.replace(/^>\s?/, '')).join(' '))}</blockquote>`;
      }
      return `<p>${inline(lines.join(' '))}</p>`;
    })
    .join('');
}

export function formatClientBibtex(pub: {
  title?: string;
  authors?: string;
  conference?: string;
  year?: number | string;
  paperUrl?: string;
  bibtex?: string;
}): string {
  if (pub.bibtex && String(pub.bibtex).trim() !== '') {
    return String(pub.bibtex).trim();
  }
  const firstAuthorWord =
    String(pub.authors || 'author')
      .split(',')[0]
      ?.trim()
      .split(/\s+/)
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'author';
  const titleWord =
    String(pub.title || 'paper')
      .split(/[:\s]+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'paper';
  const year = pub.year || 2024;
  const citeKey = `${firstAuthorWord}${year}${titleWord}`;
  const formattedAuthors = String(pub.authors || '')
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean)
    .join(' and ');

  const lines = [
    `@inproceedings{${citeKey},`,
    `  title     = {${pub.title || ''}},`,
    `  author    = {${formattedAuthors}},`,
    `  booktitle = {${pub.conference || ''}},`,
    `  year      = {${year}}${isFilled(pub.paperUrl) ? ',' : ''}`,
  ];
  if (isFilled(pub.paperUrl)) {
    lines.push(`  url       = {${pub.paperUrl}}`);
  }
  lines.push('}');
  return lines.join('\n');
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
