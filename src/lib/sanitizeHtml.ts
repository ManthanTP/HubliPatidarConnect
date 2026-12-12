import DOMPurify from 'dompurify';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Converts a restricted markdown subset (headings + bullet lists + paragraphs) to HTML
 * and passes it through DOMPurify on the client so no raw un-sanitized HTML ever renders.
 */
export function renderSafeMarkdownHtml(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const blocks: string[] = [];
  let inList = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        blocks.push('</ul>');
        inList = false;
      }
      continue;
    }

    if (line.startsWith('## ')) {
      if (inList) {
        blocks.push('</ul>');
        inList = false;
      }
      blocks.push(
        `<h2 class="mt-4 mb-2 text-lg font-bold text-ink">${escapeHtml(line.slice(3))}</h2>`,
      );
    } else if (line.startsWith('# ')) {
      if (inList) {
        blocks.push('</ul>');
        inList = false;
      }
      blocks.push(`<h1 class="mb-2 text-xl font-bold text-ink">${escapeHtml(line.slice(2))}</h1>`);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) {
        blocks.push('<ul class="list-disc space-y-1 pl-5 text-sm text-ink">');
        inList = true;
      }
      blocks.push(`<li>${escapeHtml(line.slice(2))}</li>`);
    } else {
      if (inList) {
        blocks.push('</ul>');
        inList = false;
      }
      blocks.push(`<p class="mb-2 text-sm leading-relaxed text-ink">${escapeHtml(line)}</p>`);
    }
  }

  if (inList) {
    blocks.push('</ul>');
  }

  const html = blocks.join('');
  if (typeof window === 'undefined') {
    return html;
  }
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['h1', 'h2', 'p', 'ul', 'li', 'strong', 'em', 'br'],
    ALLOWED_ATTR: ['class'],
  });
}
