import DOMPurify from 'dompurify';
import { decomposeHtml } from './htmlDocumentParser';

/**
 * Gets the active DOMPurify sanitizer instance.
 * Supports standard browser runtime as well as Node.js test environments.
 */
const getPurifyInstance = () => {
  if (typeof (DOMPurify as any)?.sanitize === 'function') {
    return DOMPurify;
  }
  if (typeof window !== 'undefined') {
    if (typeof (DOMPurify as any) === 'function') {
      return (DOMPurify as any)(window);
    }
    return DOMPurify;
  }
  return null;
};

/**
 * Sanitizes article HTML content for safe previewing and exporting.
 * Prevents XSS, script injection, and unsafe attributes while preserving
 * rich typography, tables, code blocks, and educational styling.
 */
export const sanitizeArticleHtml = (dirtyHtml: string): string => {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';

  const purifier = getPurifyInstance();

  if (purifier && typeof purifier.sanitize === 'function') {
    return purifier.sanitize(dirtyHtml, {
      ALLOWED_TAGS: [
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'p',
        'span',
        'div',
        'strong',
        'b',
        'em',
        'i',
        'u',
        's',
        'strike',
        'del',
        'code',
        'pre',
        'blockquote',
        'ul',
        'ol',
        'li',
        'a',
        'img',
        'table',
        'thead',
        'tbody',
        'tfoot',
        'tr',
        'th',
        'td',
        'hr',
        'br',
        'figure',
        'figcaption',
        'sub',
        'sup',
        'mark',
        'kbd',
        'details',
        'summary',
        'section',
        'article',
      ],
      ALLOWED_ATTR: [
        'class',
        'style',
        'id',
        'href',
        'target',
        'rel',
        'src',
        'alt',
        'title',
        'width',
        'height',
        'align',
        'colspan',
        'rowspan',
        'border',
        'cellpadding',
        'cellspacing',
        'open',
        'lang',
      ],
      FORBID_TAGS: [
        'script',
        'iframe',
        'object',
        'embed',
        'form',
        'input',
        'button',
        'textarea',
        'select',
        'link',
        'meta',
        'base',
        'applet',
        'canvas',
        'audio',
        'video',
      ],
      FORBID_ATTR: [
        'onerror',
        'onload',
        'onclick',
        'onmouseover',
        'onfocus',
        'onblur',
        'onchange',
        'onsubmit',
        'onkeydown',
        'onkeypress',
        'onkeyup',
        'javascript:',
      ],
      ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|data:image\/):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
      ADD_ATTR: ['target'],
    });
  }

  // Fallback for headless environments without window DOM
  return dirtyHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/on\w+\s*=\s*(["'])[\s\S]*?\1/gi, '')
    .replace(/on\w+\s*=\s*[^ >]+/gi, '')
    .replace(/javascript:[^"']*/gi, '');
};

/**
 * Detects tags, attributes, or constructs in raw HTML that visual Compose (TipTap)
 * cannot natively represent, helping warn the user before switching to visual mode.
 */
export const detectUnsupportedMarkup = (html: string): string[] => {
  if (!html || typeof html !== 'string') return [];

  const warnings: string[] = [];
  const lowerHtml = html.toLowerCase();

  if (/<script\b[^>]*>/i.test(lowerHtml)) {
    warnings.push('Contains <script> tags. JavaScript execution is blocked for security.');
  }

  if (/<style\b[^>]*>/i.test(lowerHtml)) {
    warnings.push('Contains embedded <style> blocks. CSS stylesheets should be managed in HTML View.');
  }

  if (/<(form|input|button|textarea|select)\b/i.test(lowerHtml)) {
    warnings.push('Contains interactive form elements (<form>, <input>, etc.) which are not visual article components.');
  }

  if (/<iframe\b/i.test(lowerHtml)) {
    warnings.push('Contains <iframe> elements. Embedded frames are blocked in Compose View.');
  }

  if (/on\w+\s*=/i.test(lowerHtml)) {
    warnings.push('Contains inline JavaScript event handlers (e.g. onclick, onerror) which are stripped for safety.');
  }

  if (/<(details|summary)\b/i.test(lowerHtml)) {
    warnings.push('Contains collapsible <details>/<summary> tags. These will display best in HTML View.');
  }

  return warnings;
};

/**
 * Wraps body HTML in a complete, self-contained HTML document for export or download,
 * preserving embedded <style> blocks and Blogger highlight rules.
 */
export const generateExportHtml = (title: string, bodyContent: string, customCss?: string): string => {
  const cleanTitle = title.trim() || 'Untitled Article';
  const decomposed = decomposeHtml(bodyContent);
  const sanitizedContent = sanitizeArticleHtml(decomposed.bodyContent || bodyContent);
  const combinedCss = [customCss, decomposed.extractedCss].filter(Boolean).join('\n\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${cleanTitle} - Coding with Shankking94</title>
  <style>
    :root {
      --color-brand: #F97316;
      --color-bg: #FFFFFF;
      --color-text: #1E293B;
      --color-border: #E2E8F0;
      --color-code-bg: #0F172A;
    }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      line-height: 1.7;
      color: var(--color-text);
      background-color: var(--color-bg);
      margin: 0;
      padding: 2rem 1rem;
    }
    .article-container {
      max-width: 800px;
      margin: 0 auto;
    }
    h1, h2, h3, h4, h5, h6 {
      color: #0F172A;
      margin-top: 1.5em;
      margin-bottom: 0.5em;
      line-height: 1.3;
    }
    h1 { font-size: 2.25rem; font-weight: 800; border-bottom: 2px solid var(--color-border); padding-bottom: 0.3em; }
    h2 { font-size: 1.75rem; font-weight: 700; }
    h3 { font-size: 1.35rem; font-weight: 600; }
    p { margin: 1em 0; }
    a { color: var(--color-brand); text-decoration: underline; }
    img { max-width: 100%; height: auto; border-radius: 8px; margin: 1.5em 0; }
    blockquote {
      border-left: 4px solid var(--color-brand);
      margin: 1.5em 0;
      padding: 0.5em 1em;
      background-color: #FFF7ED;
      color: #7C2D12;
      border-radius: 0 8px 8px 0;
    }
    pre {
      background-color: var(--color-code-bg);
      color: #F8FAFC;
      padding: 1.25rem;
      border-radius: 8px;
      overflow-x: auto;
      font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
      font-size: 0.9rem;
      line-height: 1.5;
    }
    code {
      font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
      background-color: #F1F5F9;
      color: #0F172A;
      padding: 0.2em 0.4em;
      border-radius: 4px;
      font-size: 0.875em;
    }
    pre code {
      background-color: transparent;
      color: inherit;
      padding: 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1.5em 0;
    }
    th, td {
      border: 1px solid var(--color-border);
      padding: 0.75rem 1rem;
      text-align: left;
    }
    th {
      background-color: #F8FAFC;
      font-weight: 700;
    }
    tr:nth-child(even) {
      background-color: #F8FAFC;
    }
    hr {
      border: none;
      border-top: 1px solid var(--color-border);
      margin: 2em 0;
    }
    footer {
      margin-top: 3rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--color-border);
      font-size: 0.85rem;
      color: #64748B;
      text-align: center;
    }

    /* Preserved Blogger & Custom Highlight Rules */
    .highlight {
      color: #7c9cff !important;
      font-weight: bold;
    }
    .highlight-green {
      color: #8bd49c !important;
      font-weight: bold;
    }
    .highlight-pink {
      color: #ff6b9d !important;
      font-weight: bold;
    }
    .highlight-yellow {
      color: #e6c86e !important;
      font-weight: bold;
    }
    ${combinedCss}
  </style>
</head>
<body>
  <article class="article-container">
    <header>
      <h1>${cleanTitle}</h1>
    </header>
    <main>
      ${sanitizedContent}
    </main>
    <footer>
      <p>Published via <strong>Coding with Shankking94</strong> educational platform.</p>
    </footer>
  </article>
</body>
</html>`;
};
