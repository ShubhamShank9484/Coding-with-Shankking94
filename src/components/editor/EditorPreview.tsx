import React, { useState } from 'react';
import { Monitor, Tablet, Smartphone, ShieldCheck, X, Eye } from 'lucide-react';
import { sanitizeArticleHtml } from '@/utils/sanitizeHtml';
import { decomposeHtml } from '@/utils/htmlDocumentParser';
import { DEFAULT_BLOGGER_CSS } from './extensions/HighlightMarks';
import { useTheme } from '@/hooks/useTheme';
import { PreviewDevice } from '@/types';

interface EditorPreviewProps {
  title: string;
  htmlContent: string;
  extractedCss?: string;
  isModal?: boolean;
  onClose?: () => void;
}

export const EditorPreview: React.FC<EditorPreviewProps> = ({
  title,
  htmlContent,
  extractedCss,
  isModal = false,
  onClose,
}) => {
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const { theme } = useTheme();

  // Decompose HTML so top style blocks and document shells are separated from body content
  const decomposed = decomposeHtml(htmlContent);
  const sanitizedHtml = sanitizeArticleHtml(decomposed.bodyContent || htmlContent);

  // Combine custom styles from Blogger presets, page-level CSS, and embedded <style> blocks
  const combinedCustomStyles = [DEFAULT_BLOGGER_CSS, extractedCss, decomposed.extractedCss]
    .filter(Boolean)
    .join('\n\n');

  // Generate complete sandboxed document content with theme-matched CSS
  const previewDoc = `
    <!DOCTYPE html>
    <html lang="en" class="${theme.isDarkMode ? 'dark' : ''}">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        :root {
          --color-brand: #F97316;
          --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        * { box-sizing: border-box; }
        body {
          margin: 0;
          padding: 1.5rem;
          font-family: var(--font-sans);
          line-height: 1.7;
          color: ${theme.isDarkMode ? '#F8FAFC' : '#1E293B'};
          background-color: ${theme.isDarkMode ? '#0F172A' : '#FFFFFF'};
          word-break: break-word;
        }
        .article-title {
          font-size: 2rem;
          font-weight: 800;
          color: ${theme.isDarkMode ? '#FFFFFF' : '#0F172A'};
          margin-bottom: 0.75rem;
          line-height: 1.25;
          border-bottom: 2px solid ${theme.isDarkMode ? '#1E293B' : '#E2E8F0'};
          padding-bottom: 0.5rem;
        }
        .article-meta {
          font-size: 0.8rem;
          color: #94A3B8;
          margin-bottom: 1.5rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        h1, h2, h3, h4, h5, h6 {
          color: ${theme.isDarkMode ? '#F1F5F9' : '#0F172A'};
          margin-top: 1.75em;
          margin-bottom: 0.6em;
          line-height: 1.35;
          font-weight: 700;
        }
        h1 { font-size: 1.75rem; }
        h2 { font-size: 1.45rem; border-left: 4px solid var(--color-brand); padding-left: 0.6rem; }
        h3 { font-size: 1.2rem; }
        p { margin: 1em 0; }
        a {
          color: var(--color-brand);
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        a:hover { opacity: 0.85; }
        img {
          max-width: 100%;
          height: auto;
          border-radius: 12px;
          margin: 1.5rem auto;
          display: block;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        blockquote {
          margin: 1.5rem 0;
          padding: 0.75rem 1.25rem;
          border-left: 4px solid var(--color-brand);
          background-color: ${theme.isDarkMode ? '#1E293B60' : '#FFF7ED'};
          color: ${theme.isDarkMode ? '#FED7AA' : '#9A3412'};
          border-radius: 0 8px 8px 0;
          font-style: italic;
        }
        pre {
          background-color: #0B1120;
          color: #F8FAFC;
          padding: 1.25rem;
          border-radius: 10px;
          overflow-x: auto;
          font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
          font-size: 0.875rem;
          line-height: 1.6;
          border: 1px solid ${theme.isDarkMode ? '#1E293B' : '#334155'};
          margin: 1.5rem 0;
        }
        code {
          font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
          background-color: ${theme.isDarkMode ? '#1E293B' : '#F1F5F9'};
          color: var(--color-brand);
          padding: 0.2em 0.45em;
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
          margin: 1.5rem 0;
          font-size: 0.875rem;
        }
        th, td {
          border: 1px solid ${theme.isDarkMode ? '#334155' : '#CBD5E1'};
          padding: 0.65rem 0.9rem;
          text-align: left;
        }
        th {
          background-color: ${theme.isDarkMode ? '#1E293B' : '#F8FAFC'};
          font-weight: 700;
          color: ${theme.isDarkMode ? '#F8FAFC' : '#0F172A'};
        }
        tr:nth-child(even) {
          background-color: ${theme.isDarkMode ? '#0F172A80' : '#F8FAFC80'};
        }
        hr {
          border: none;
          border-top: 1px solid ${theme.isDarkMode ? '#334155' : '#E2E8F0'};
          margin: 2rem 0;
        }
        ul, ol { padding-left: 1.5rem; margin: 1rem 0; }
        li { margin-bottom: 0.4rem; }

        /* Preserved Blogger & Custom Extracted Styles */
        ${combinedCustomStyles}
      </style>
    </head>
    <body>
      <h1 class="article-title">${title.trim() || 'Untitled Educational Article'}</h1>
      <div class="article-meta">
        <span>By Shankking94 Contributor</span>
        <span>•</span>
        <span>Preview Mode</span>
      </div>
      <div class="article-body">
        ${sanitizedHtml || '<p style="color:#94a3b8; font-style:italic;">No article content written yet. Switch to HTML View or Compose View to add content.</p>'}
      </div>
    </body>
    </html>
  `;

  // Frame width styles based on selected device simulator
  const frameContainerStyle =
    device === 'mobile'
      ? 'max-w-[375px] mx-auto border-8 border-slate-800 rounded-[36px] shadow-2xl overflow-hidden'
      : device === 'tablet'
      ? 'max-w-[768px] mx-auto border-8 border-slate-700 rounded-[24px] shadow-xl overflow-hidden'
      : 'w-full h-full rounded-lg shadow-sm';

  return (
    <div className={`flex flex-col h-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden ${isModal ? 'fixed inset-4 z-50 shadow-2xl' : ''}`}>
      {/* Preview Header & Controls */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
            <Eye className="w-4 h-4 text-brand" />
            <span>Article Preview</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold border border-emerald-200 dark:border-emerald-800">
            <ShieldCheck className="w-3 h-3 text-emerald-500" />
            Sandboxed (No Scripts)
          </span>
        </div>

        {/* Device Switcher (Desktop / Tablet / Mobile) */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            title="Desktop Preview (100%)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
              device === 'desktop'
                ? 'bg-white dark:bg-slate-900 text-brand font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[11px]">Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('tablet')}
            title="Tablet Preview (768px)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
              device === 'tablet'
                ? 'bg-white dark:bg-slate-900 text-brand font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[11px]">Tablet</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            title="Mobile Preview (375px)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
              device === 'mobile'
                ? 'bg-white dark:bg-slate-900 text-brand font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[11px]">Mobile</span>
          </button>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Frame Container */}
      <div className="flex-1 p-3 sm:p-5 overflow-auto flex items-center justify-center bg-slate-100 dark:bg-slate-950">
        <div className={`transition-all duration-300 w-full h-[650px] ${frameContainerStyle}`}>
          <iframe
            title="Article Sandboxed Preview"
            srcDoc={previewDoc}
            sandbox="allow-same-origin"
            className="w-full h-full bg-white dark:bg-slate-900 border-0"
          />
        </div>
      </div>
    </div>
  );
};
