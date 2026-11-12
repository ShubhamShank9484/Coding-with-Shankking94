// ============================================================================
// MODULE 8: Article Content Renderer with Interactive Compiler Injection
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useMemo } from 'react';
import { CodeBlockWithCompiler } from '@/components/compiler/CodeBlockWithCompiler';
import { normalizeLanguageId } from '@/config/compilerLanguages';

export interface ArticleContentWithCompilerProps {
  contentHtml: string;
  defaultLanguage?: string;
  articleTitle?: string;
  className?: string;
}

interface ContentSegment {
  type: 'html' | 'code';
  content: string;
  language?: string;
  title?: string;
  isExecutable?: boolean;
}

/**
 * Decodes HTML entities commonly escaped inside <pre><code> blocks
 */
const unescapeHtmlEntities = (escaped: string): string => {
  return escaped
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/');
};

/**
 * Extracts language identifier from code tag attributes
 */
const extractLanguageFromAttrs = (attrs: string, defaultLang: string): string => {
  // Check for class="language-xyz" or class="lang-xyz"
  const classMatch = attrs.match(/class=["'][^"']*(?:language|lang)-([a-zA-Z0-9#+-]+)[^"']*["']/i);
  if (classMatch && classMatch[1]) {
    return normalizeLanguageId(classMatch[1]);
  }

  // Check for data-language="xyz"
  const dataLangMatch = attrs.match(/data-language=["']([^"']+)["']/i);
  if (dataLangMatch && dataLangMatch[1]) {
    return normalizeLanguageId(dataLangMatch[1]);
  }

  return normalizeLanguageId(defaultLang);
};

/**
 * Extracts optional title/filename from code tag attributes
 */
const extractTitleFromAttrs = (attrs: string): string | undefined => {
  const titleMatch = attrs.match(/data-title=["']([^"']+)["']/i) || attrs.match(/title=["']([^"']+)["']/i);
  return titleMatch ? titleMatch[1] : undefined;
};

export const ArticleContentWithCompiler: React.FC<ArticleContentWithCompilerProps> = ({
  contentHtml,
  defaultLanguage = 'java',
  articleTitle,
  className = '',
}) => {
  // Parse contentHtml into alternating HTML and Code segments
  const segments = useMemo<ContentSegment[]>(() => {
    if (!contentHtml) return [];

    const result: ContentSegment[] = [];
    const preRegex = /<pre[^>]*><code([^>]*)>([\s\S]*?)<\/code><\/pre>/gi;

    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = preRegex.exec(contentHtml)) !== null) {
      const matchIndex = match.index;

      // 1. Preceding HTML segment
      if (matchIndex > lastIndex) {
        const precedingHtml = contentHtml.substring(lastIndex, matchIndex);
        if (precedingHtml.trim()) {
          result.push({
            type: 'html',
            content: precedingHtml,
          });
        }
      }

      // 2. Extracted Code Block
      const attrs = match[1] || '';
      const rawCode = match[2] || '';
      const decodedCode = unescapeHtmlEntities(rawCode);
      const language = extractLanguageFromAttrs(attrs, defaultLanguage);
      const title = extractTitleFromAttrs(attrs) || articleTitle;

      // Distinguish executable code blocks from short 1-line I/O explanations
      const isExecutable =
        !attrs.includes('data-executable="false"') &&
        (decodedCode.includes('class ') ||
          decodedCode.includes('def ') ||
          decodedCode.includes('#include') ||
          decodedCode.includes('function ') ||
          decodedCode.includes('const ') ||
          decodedCode.includes('let ') ||
          decodedCode.includes('public ') ||
          decodedCode.includes('import ') ||
          decodedCode.includes('console.log') ||
          decodedCode.includes('System.out') ||
          decodedCode.includes('printf') ||
          decodedCode.split('\n').length > 2);

      result.push({
        type: 'code',
        content: decodedCode,
        language,
        title,
        isExecutable,
      });

      lastIndex = matchIndex + match[0].length;
    }

    // 3. Trailing HTML segment
    if (lastIndex < contentHtml.length) {
      const trailingHtml = contentHtml.substring(lastIndex);
      if (trailingHtml.trim()) {
        result.push({
          type: 'html',
          content: trailingHtml,
        });
      }
    }

    return result;
  }, [contentHtml, defaultLanguage]);

  return (
    <div className={`preview-body text-slate-800 dark:text-slate-200 leading-relaxed font-sans ${className}`}>
      {segments.map((segment, index) => {
        if (segment.type === 'code') {
          return (
            <CodeBlockWithCompiler
              key={`code-${index}`}
              code={segment.content}
              language={segment.language}
              title={segment.title}
              isExecutable={segment.isExecutable}
            />
          );
        }

        // Render HTML segment with intact styles and classes
        return (
          <div
            key={`html-${index}`}
            className="prose prose-slate dark:prose-invert max-w-none my-3"
            dangerouslySetInnerHTML={{ __html: segment.content }}
          />
        );
      })}
    </div>
  );
};
