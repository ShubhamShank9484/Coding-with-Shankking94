import {
  FormArticleData,
  ArticleTemplate,
  TemplateBlock,
  ImageConfig,
} from '@/types/template';
import { formatHtmlBlocks } from './htmlDocumentParser';
import { sanitizeArticleHtml } from './sanitizeHtml';

/**
 * Blogger highlight and responsive image positioning styles
 * embedded into generated articles for 100% fidelity.
 */
export const GENERATED_ARTICLE_STYLES = `
<style>
/* Blogger Highlight Colors */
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

/* Article Typography & Callouts */
.article-lead {
  font-size: 1.15rem;
  line-height: 1.75;
  color: #334155;
  margin-bottom: 1.5rem;
}
.callout-note {
  border-left: 4px solid #3b82f6;
  background-color: #eff6ff;
  padding: 1rem 1.25rem;
  border-radius: 0 0.5rem 0.5rem 0;
  margin: 1.5rem 0;
}
.callout-warning {
  border-left: 4px solid #f59e0b;
  background-color: #fffbeb;
  padding: 1rem 1.25rem;
  border-radius: 0 0.5rem 0.5rem 0;
  margin: 1.5rem 0;
}
.callout-tip {
  border-left: 4px solid #10b981;
  background-color: #ecfdf5;
  padding: 1rem 1.25rem;
  border-radius: 0 0.5rem 0.5rem 0;
  margin: 1.5rem 0;
}
.example-io-box {
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  padding: 1rem 1.25rem;
  margin: 1.25rem 0;
}

/* Responsive Image Positioning */
.article-img-wrap-left {
  float: left;
  margin: 0.5rem 1.5rem 1rem 0;
  max-width: 380px;
}
.article-img-wrap-right {
  float: right;
  margin: 0.5rem 0 1rem 1.5rem;
  max-width: 380px;
}
.article-img-center {
  margin: 1.5rem auto;
  text-align: center;
  clear: both;
}
.article-img-full {
  width: 100%;
  margin: 2rem 0;
  clear: both;
}
.article-img-caption {
  font-size: 0.8rem;
  color: #64748b;
  font-style: italic;
  margin-top: 0.35rem;
  text-align: center;
}

/* Clearfix for wrapped images */
.clearfix::after {
  content: "";
  clear: both;
  display: table;
}

@media (max-width: 640px) {
  .article-img-wrap-left,
  .article-img-wrap-right {
    float: none !important;
    margin: 1.25rem auto !important;
    max-width: 100% !important;
  }
}
</style>
`;

/**
 * Helper to render an image container HTML from an ImageConfig object.
 */
export const renderImageHtml = (config: ImageConfig): string => {
  if (!config || !config.url) return '';

  const shapeClass =
    config.shape === 'circular'
      ? 'rounded-full aspect-square object-cover w-48 h-48 mx-auto'
      : config.shape === 'rounded'
      ? 'rounded-xl shadow-md'
      : 'rounded-none shadow-sm';

  const sizeStyle =
    config.size === 'small'
      ? 'max-width: 250px;'
      : config.size === 'medium'
      ? 'max-width: 450px;'
      : config.size === 'large'
      ? 'max-width: 700px;'
      : config.size === 'custom' && config.customWidth
      ? `max-width: ${config.customWidth}px;`
      : 'width: 100%;';

  let containerClass = 'article-img-center';
  if (config.position === 'left') {
    containerClass = config.textWrap ? 'article-img-wrap-left' : 'article-img-left mb-4';
  } else if (config.position === 'right') {
    containerClass = config.textWrap ? 'article-img-wrap-right' : 'article-img-right mb-4';
  } else if (config.position === 'full_width') {
    containerClass = 'article-img-full';
  }

  const captionHtml = config.caption
    ? `<p class="article-img-caption">${sanitizeArticleHtml(config.caption)}</p>`
    : '';

  return `<div class="${containerClass}" style="${sizeStyle}">
  <img src="${config.url}" alt="${config.altText || config.caption || 'Article illustration'}" class="${shapeClass}" loading="lazy" />
  ${captionHtml}
</div>`;
};

/**
 * Transforms FormArticleData and template blocks into structured, valid HTML.
 */
export const generateArticleHtml = (
  data: FormArticleData,
  template?: ArticleTemplate
): string => {
  const parts: string[] = [];

  // 1. Embed styling rules
  parts.push(GENERATED_ARTICLE_STYLES);

  // 2. Article Title (H1)
  const cleanTitle = data.title.trim() || 'Untitled Educational Article';
  parts.push(`<h1>${cleanTitle}</h1>`);

  // 3. Short Description / Subheading if present
  if (data.shortDescription && data.shortDescription.trim()) {
    parts.push(`<p class="article-lead"><strong>Overview:</strong> ${data.shortDescription.trim()}</p>`);
  }

  // 4. Determine blocks list: prefer template blocks, supplemented by custom blocks
  const blocksToRender: TemplateBlock[] = [
    ...(template?.blocks || []),
    ...(data.customBlocks || []),
  ];

  // If no template provided, build from blockValues keys
  if (blocksToRender.length === 0) {
    Object.keys(data.blockValues).forEach((key) => {
      blocksToRender.push({
        id: key,
        type: 'paragraph',
        title: key.replace(/^block-/, '').replace(/-/g, ' '),
        headingLevel: 2,
      });
    });
  }

  // 5. Render each block in order
  blocksToRender.forEach((block) => {
    const rawVal = data.blockValues[block.id];
    const imageConfig = data.blockImages[block.id] || block.defaultImageConfig;

    // Check if this block has an associated image
    const hasImage = imageConfig && imageConfig.url;

    // A. TITLE / HEADING BLOCKS
    if (block.type === 'heading') {
      const headingText = rawVal || block.title;
      if (headingText && headingText.trim()) {
        const level = block.headingLevel || 2;
        parts.push(`<h${level}>${headingText.trim()}</h${level}>`);
      }
      return;
    }

    // B. INTRO BLOCK
    if (block.type === 'intro') {
      if (rawVal && rawVal.trim()) {
        parts.push(`<p class="article-lead">${rawVal.trim()}</p>`);
      }
      if (hasImage) {
        parts.push(renderImageHtml(imageConfig as ImageConfig));
      }
      return;
    }

    // C. IMAGE BLOCK ONLY
    if (block.type === 'image') {
      if (hasImage) {
        parts.push(renderImageHtml(imageConfig as ImageConfig));
      }
      return;
    }

    // D. IMAGE WITH TEXT BLOCK
    if (block.type === 'image_text') {
      const level = block.headingLevel || 2;
      parts.push(`<h${level}>${block.title}</h${level}>`);
      parts.push('<div class="clearfix">');
      if (hasImage) {
        parts.push(renderImageHtml(imageConfig as ImageConfig));
      }
      if (rawVal && rawVal.trim()) {
        parts.push(`<p>${rawVal.trim()}</p>`);
      }
      parts.push('</div>');
      return;
    }

    // E. CODE BLOCK
    if (block.type === 'code') {
      const codeLang = block.language || data.language || 'java';
      const codeContent = rawVal || block.placeholder || '// Code implementation';
      const level = block.headingLevel || 2;
      parts.push(`<h${level}>${block.title}</h${level}>`);
      parts.push(`<pre><code class="language-${codeLang}">${escapeHtmlCode(codeContent)}</code></pre>`);
      return;
    }

    // F. EXAMPLE INPUT & OUTPUT
    if (block.type === 'example_io') {
      const level = block.headingLevel || 3;
      parts.push(`<h${level}>${block.title}</h${level}>`);

      const exampleData = data.blockExamples?.[block.id] || block.exampleIo;
      if (exampleData) {
        parts.push(`<div class="example-io-box">
  <p><strong>Input:</strong> <code>${sanitizeArticleHtml(exampleData.input)}</code></p>
  <p><strong>Output:</strong> <code>${sanitizeArticleHtml(exampleData.output)}</code></p>
  ${exampleData.explanation ? `<p><strong>Explanation:</strong> ${sanitizeArticleHtml(exampleData.explanation)}</p>` : ''}
</div>`);
      } else if (rawVal && rawVal.trim()) {
        parts.push(`<div class="example-io-box"><p>${rawVal.trim()}</p></div>`);
      }
      return;
    }

    // G. TABLE BLOCK
    if (block.type === 'table') {
      const level = block.headingLevel || 2;
      parts.push(`<h${level}>${block.title}</h${level}>`);

      const tableData = data.blockTables?.[block.id] || block.tableConfig;
      if (tableData && tableData.headers && tableData.headers.length > 0) {
        const headerCells = tableData.headers.map((h) => `<th>${sanitizeArticleHtml(h)}</th>`).join('');
        const rowCells = (tableData.rows || [])
          .map((row) => `<tr>${row.map((cell) => `<td>${sanitizeArticleHtml(cell)}</td>`).join('')}</tr>`)
          .join('\n');

        parts.push(`<table>
  <thead>
    <tr>${headerCells}</tr>
  </thead>
  <tbody>
    ${rowCells}
  </tbody>
</table>`);
      }
      return;
    }

    // H. CALLOUT BLOCKS: NOTE, WARNING, TIP
    if (block.type === 'note' || block.type === 'warning' || block.type === 'tip') {
      const calloutClass =
        block.type === 'warning' ? 'callout-warning' : block.type === 'tip' ? 'callout-tip' : 'callout-note';
      const prefix = block.type === 'warning' ? '⚠️ Important Warning:' : block.type === 'tip' ? '💡 Pro Tip:' : '📌 Key Note:';
      const content = rawVal || block.placeholder || '';
      if (content.trim()) {
        parts.push(`<div class="${calloutClass}"><p><strong>${prefix}</strong> ${content.trim()}</p></div>`);
      }
      return;
    }

    // I. BLOCKQUOTE
    if (block.type === 'blockquote') {
      const quoteText = rawVal || block.placeholder || '';
      if (quoteText.trim()) {
        parts.push(`<blockquote><p>${quoteText.trim()}</p></blockquote>`);
      }
      return;
    }

    // J. LIST BLOCK
    if (block.type === 'list') {
      const level = block.headingLevel || 2;
      parts.push(`<h${level}>${block.title}</h${level}>`);

      const listItems = data.blockLists?.[block.id] || (rawVal ? rawVal.split('\n').filter((l) => l.trim()) : []);
      if (listItems.length > 0) {
        const isOrdered = block.listType === 'ordered';
        const tag = isOrdered ? 'ol' : 'ul';
        const lis = listItems
          .map((item) => `  <li>${item.replace(/^[0-9]+[.)]\s*|^[•\-*]\s*/, '').trim()}</li>`)
          .join('\n');
        parts.push(`<${tag}>\n${lis}\n</${tag}>`);
      }
      return;
    }

    // K. CONCLUSION BLOCK
    if (block.type === 'conclusion') {
      const level = block.headingLevel || 2;
      parts.push(`<h${level}>${block.title}</h${level}>`);
      if (rawVal && rawVal.trim()) {
        parts.push(`<p>${rawVal.trim()}</p>`);
      }
      return;
    }

    // L. CUSTOM HTML BLOCK
    if (block.type === 'custom_html') {
      if (rawVal && rawVal.trim()) {
        parts.push(sanitizeArticleHtml(rawVal.trim()));
      }
      return;
    }

    // M. DEFAULT PARAGRAPH BLOCK
    const level = block.headingLevel || 2;
    parts.push(`<h${level}>${block.title}</h${level}>`);
    if (hasImage) {
      parts.push(renderImageHtml(imageConfig as ImageConfig));
    }
    if (rawVal && rawVal.trim()) {
      parts.push(`<p>${rawVal.trim()}</p>`);
    }
  });

  const fullHtml = parts.join('\n\n');
  return formatHtmlBlocks(fullHtml);
};

/**
 * Escapes characters for safe representation in <pre><code> blocks without code execution.
 */
const escapeHtmlCode = (code: string): string => {
  return code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * Extracts a reusable ArticleTemplate from an existing HTML article structure (Section 10).
 * Strips user-specific text so only clean structural blocks remain.
 */
export const extractLayoutAsTemplate = (
  html: string,
  templateName: string,
  category: string = 'custom',
  description: string = 'Custom template extracted from existing article layout.',
  tags: string[] = []
): ArticleTemplate => {
  const blocks: TemplateBlock[] = [];
  const cleanTitle = templateName.trim() || 'Custom Extracted Template';
  const slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  if (typeof window !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Extract headings, code blocks, images, tables, blockquotes
    const elements = doc.body.children;
    let blockIndex = 1;

    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const tag = el.tagName.toLowerCase();

      if (/^h[1-6]$/.test(tag)) {
        const rawLevel = parseInt(tag[1], 10);
        if (rawLevel === 1) continue; // H1 is represented as Article Title
        const headingLevel = (rawLevel >= 2 && rawLevel <= 4 ? rawLevel : 2) as 2 | 3 | 4;

        blocks.push({
          id: `custom-block-${blockIndex++}`,
          type: 'heading',
          title: el.textContent?.trim() || `Section Heading`,
          headingLevel,
        });
      } else if (tag === 'pre') {
        const codeEl = el.querySelector('code');
        const langMatch = codeEl?.className.match(/language-([a-z0-9_-]+)/i);

        blocks.push({
          id: `custom-block-${blockIndex++}`,
          type: 'code',
          title: 'Source Code Block',
          language: langMatch ? langMatch[1] : 'java',
          placeholder: '// Insert your source code here',
        });
      } else if (tag === 'table') {
        const headers = Array.from(el.querySelectorAll('th')).map((th) => th.textContent?.trim() || 'Header');
        blocks.push({
          id: `custom-block-${blockIndex++}`,
          type: 'table',
          title: 'Data & Comparison Table',
          tableConfig: {
            headers: headers.length > 0 ? headers : ['Column 1', 'Column 2'],
            rows: [['Value 1', 'Value 2']],
          },
        });
      } else if (tag === 'blockquote') {
        blocks.push({
          id: `custom-block-${blockIndex++}`,
          type: 'blockquote',
          title: 'Quote / Highlighted Thought',
          placeholder: 'Key conceptual takeaway or citation...',
        });
      } else if (tag === 'ul' || tag === 'ol') {
        blocks.push({
          id: `custom-block-${blockIndex++}`,
          type: 'list',
          title: 'Summary Points List',
          listType: tag === 'ol' ? 'ordered' : 'bullet',
          placeholder: '• First key principle\n• Second key principle',
        });
      } else if (tag === 'img' || el.querySelector('img')) {
        blocks.push({
          id: `custom-block-${blockIndex++}`,
          type: 'image',
          title: 'Illustration / Diagram',
          defaultImageConfig: {
            position: 'right',
            shape: 'rounded',
            size: 'medium',
          },
        });
      } else if (tag === 'p') {
        // Only add if there is meaningful text
        if (blocks.length === 0) {
          blocks.push({
            id: `custom-block-${blockIndex++}`,
            type: 'intro',
            title: 'Introduction',
            placeholder: 'Article opening introduction...',
          });
        }
      }
    }
  }

  // Ensure at least 3 blocks exist
  if (blocks.length === 0) {
    blocks.push(
      { id: 'custom-block-1', type: 'intro', title: 'Introduction', required: true },
      { id: 'custom-block-2', type: 'paragraph', title: 'Core Explanation', headingLevel: 2 },
      { id: 'custom-block-3', type: 'conclusion', title: 'Conclusion', headingLevel: 2 }
    );
  }

  const now = new Date().toISOString();
  return {
    id: `template-${Date.now()}`,
    name: cleanTitle,
    slug,
    description,
    category: (category as any) || 'custom',
    icon: 'Layers',
    isSystem: false,
    visibility: 'private',
    blocks,
    tags,
    defaultImagePlacement: 'right',
    createdAt: now,
    updatedAt: now,
  };
};
