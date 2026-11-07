/**
 * HTML Document Parser & Reconstructor
 *
 * Separates full HTML document shells (DOCTYPE, <html>, <head>, <style>, <meta>, <body>)
 * and top-level style blocks from the editable body content.
 *
 * This guarantees that when TipTap edits visual content, the document shell,
 * style definitions, custom CSS classes, and metadata are 100% preserved.
 */

export interface DecomposedDocument {
  /** Full unmodified raw source string */
  rawSource: string;
  /** True if source contains <html> or <body> tags */
  isFullHtmlDoc: boolean;
  /** True if source has top-level <style> block(s) outside/inside head */
  hasTopStyleBlock: boolean;
  /** The DOCTYPE declaration (e.g. <!DOCTYPE html>) */
  doctype: string;
  /** Attributes on <html> tag (e.g. lang="en") */
  htmlAttributes: string;
  /** Content of <head> tag excluding extracted <style> blocks */
  headContent: string;
  /** Raw <style>...</style> block strings in order of occurrence */
  styleBlocks: string[];
  /** Combined inner CSS text from all <style> blocks */
  extractedCss: string;
  /** Attributes on <body> tag (e.g. class="blogger-post") */
  bodyAttributes: string;
  /** The editable body HTML content */
  bodyContent: string;
  /** Prefix content before body (for non-full HTML documents with top styles/comments) */
  prefixContent: string;
  /** Suffix content after body */
  suffixContent: string;
}

/**
 * Extracts all CSS from <style> blocks in an HTML string.
 */
export const extractCssFromHtml = (html: string): { extractedCss: string; styleBlocks: string[] } => {
  const styleBlocks: string[] = [];
  const cssParts: string[] = [];

  const styleRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let match: RegExpExecArray | null;

  while ((match = styleRegex.exec(html)) !== null) {
    styleBlocks.push(match[0]);
    cssParts.push(match[1]);
  }

  return {
    extractedCss: cssParts.join('\n\n').trim(),
    styleBlocks,
  };
};

/**
 * Decomposes an HTML document or snippet into structural shell and editable body content.
 */
export const decomposeHtml = (rawHtml: string): DecomposedDocument => {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return {
      rawSource: '',
      isFullHtmlDoc: false,
      hasTopStyleBlock: false,
      doctype: '',
      htmlAttributes: '',
      headContent: '',
      styleBlocks: [],
      extractedCss: '',
      bodyAttributes: '',
      bodyContent: '',
      prefixContent: '',
      suffixContent: '',
    };
  }

  const { extractedCss, styleBlocks } = extractCssFromHtml(rawHtml);

  // Check if it's a full HTML document with <html> and <body>
  const isFullHtml = /<html\b/i.test(rawHtml) && /<body\b/i.test(rawHtml);

  if (isFullHtml) {
    // 1. Extract DOCTYPE
    const doctypeMatch = rawHtml.match(/<!DOCTYPE\b[^>]*>/i);
    const doctype = doctypeMatch ? doctypeMatch[0] : '<!DOCTYPE html>';

    // 2. Extract <html> attributes
    const htmlTagMatch = rawHtml.match(/<html\b([^>]*)>/i);
    const htmlAttributes = htmlTagMatch ? htmlTagMatch[1].trim() : '';

    // 3. Extract <head> content
    const headMatch = rawHtml.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
    const rawHead = headMatch ? headMatch[1] : '';

    // Remove <style> blocks from headContent so they are tracked independently
    const headContentClean = rawHead.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '').trim();

    // 4. Extract <body> attributes and inner content
    const bodyMatch = rawHtml.match(/<body\b([^>]*)>([\s\S]*?)<\/body>/i);
    const bodyAttributes = bodyMatch ? bodyMatch[1].trim() : '';
    const rawBodyContent = bodyMatch ? bodyMatch[2] : rawHtml;

    // Remove any embedded style blocks from body content for clean TipTap editing
    const bodyContentClean = rawBodyContent.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '').trim();

    return {
      rawSource: rawHtml,
      isFullHtmlDoc: true,
      hasTopStyleBlock: styleBlocks.length > 0,
      doctype,
      htmlAttributes,
      headContent: headContentClean,
      styleBlocks,
      extractedCss,
      bodyAttributes,
      bodyContent: bodyContentClean,
      prefixContent: '',
      suffixContent: '',
    };
  }

  // It's an HTML fragment / Blogger post snippet
  // Separate top-level <style> blocks, comments, and doctypes from the actual body content
  let bodyContent = rawHtml;
  const prefixParts: string[] = [];

  // Remove <style> blocks from the bodyContent passed to TipTap
  bodyContent = bodyContent.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '').trim();

  // If there were top style blocks, prefix them
  const hasTopStyleBlock = styleBlocks.length > 0;
  if (hasTopStyleBlock) {
    prefixParts.push(styleBlocks.join('\n\n'));
  }

  return {
    rawSource: rawHtml,
    isFullHtmlDoc: false,
    hasTopStyleBlock,
    doctype: '',
    htmlAttributes: '',
    headContent: '',
    styleBlocks,
    extractedCss,
    bodyAttributes: '',
    bodyContent,
    prefixContent: prefixParts.join('\n\n'),
    suffixContent: '',
  };
};

/**
 * Reconstructs the complete HTML document preserving the original document shell and styles,
 * while safely incorporating updated body content from visual editing.
 */
export const reconstructHtml = (decomposed: DecomposedDocument, updatedBodyContent: string): string => {
  const cleanBody = updatedBodyContent.trim();

  if (decomposed.isFullHtmlDoc) {
    // Build <head> section with preserved metadata, links, and style blocks
    const stylesSection = decomposed.styleBlocks.length > 0
      ? `\n  ${decomposed.styleBlocks.join('\n  ')}`
      : (decomposed.extractedCss ? `\n  <style>\n${decomposed.extractedCss}\n  </style>` : '');

    const headSection = `  ${decomposed.headContent ? decomposed.headContent + '\n' : ''}${stylesSection}`.trim();

    const htmlAttrs = decomposed.htmlAttributes ? ` ${decomposed.htmlAttributes}` : '';
    const bodyAttrs = decomposed.bodyAttributes ? ` ${decomposed.bodyAttributes}` : '';

    return `${decomposed.doctype || '<!DOCTYPE html>'}
<html${htmlAttrs}>
<head>
  ${headSection}
</head>
<body${bodyAttrs}>
${cleanBody}
</body>
</html>`;
  }

  // Non-full document (Blogger snippet / article fragment)
  const stylesPrefix = decomposed.styleBlocks.length > 0
    ? `${decomposed.styleBlocks.join('\n\n')}\n\n`
    : (decomposed.extractedCss ? `<style>\n${decomposed.extractedCss}\n</style>\n\n` : '');

  return `${stylesPrefix}${cleanBody}`.trim();
};

/**
 * Formats HTML block-level elements with readable newlines without altering
 * whitespace or indentation inside <pre><code> blocks or <style> tags.
 */
export const formatHtmlBlocks = (html: string): string => {
  if (!html || typeof html !== 'string') return '';

  // Protect <pre><code> and <style> contents from being modified
  const preservedBlocks: string[] = [];
  let placeholderIndex = 0;

  let protectedHtml = html.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, (match) => {
    const key = `___PRESERVED_PRE_BLOCK_${placeholderIndex++}___`;
    preservedBlocks.push(match);
    return key;
  });

  protectedHtml = protectedHtml.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (match) => {
    const key = `___PRESERVED_STYLE_BLOCK_${placeholderIndex++}___`;
    preservedBlocks.push(match);
    return key;
  });

  // Add line breaks after major block closing tags
  protectedHtml = protectedHtml
    .replace(/<\/(p|h1|h2|h3|h4|h5|h6|blockquote|table|ul|ol|hr|div)>/gi, '$&\n')
    .replace(/<hr\b[^>]*>/gi, '$&\n')
    .replace(/(<\/tr>)/gi, '$&\n')
    .replace(/\n{3,}/g, '\n\n');

  // Restore preserved blocks exactly
  placeholderIndex = 0;
  protectedHtml = protectedHtml.replace(/___PRESERVED_(?:PRE|STYLE)_BLOCK_\d+___/g, () => {
    return preservedBlocks[placeholderIndex++] || '';
  });

  return protectedHtml.trim();
};
