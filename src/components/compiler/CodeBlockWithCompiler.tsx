// ============================================================================
// MODULE 8: Reusable Code Block with Inline Compiler & Handoff
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Terminal,
  Code2,
  FileCode,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { OneCompilerEmbed } from './OneCompilerEmbed';
import { normalizeLanguageId, getLanguageConfig } from '@/config/compilerLanguages';
import { storeCompilerHandoff } from '@/services/compilerService';

export interface CodeBlockWithCompilerProps {
  code: string;
  language?: string;
  title?: string;
  fileName?: string;
  initialExpanded?: boolean;
  isExecutable?: boolean;
  questionContext?: string; // For future Module 13 MCQ integration
  className?: string;
}

export const CodeBlockWithCompiler: React.FC<CodeBlockWithCompilerProps> = ({
  code,
  language: rawLang = 'java',
  title,
  fileName,
  initialExpanded = false,
  isExecutable = true,
  questionContext,
  className = '',
}) => {
  const navigate = useNavigate();

  const [isCompilerOpen, setIsCompilerOpen] = useState<boolean>(initialExpanded);
  const [copied, setCopied] = useState<boolean>(false);
  const [isCodeCollapsed, setIsCodeCollapsed] = useState<boolean>(false);

  const normalizedLang = normalizeLanguageId(rawLang);
  const langConfig = getLanguageConfig(normalizedLang);
  const displayTitle = title || fileName || langConfig.defaultFileName;

  // Clean code string without trailing empty lines
  const cleanCode = code ? code.trimEnd() : '';
  const lineCount = cleanCode.split('\n').length;

  // Handle Copy Code with formatting and indentation preservation
  const handleCopyCode = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(cleanCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } else {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = cleanCode;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (err) {
      console.warn('Clipboard write failed:', err);
    }
  };

  // Handle Open in Full Dedicated Compiler (/compiler)
  const handleOpenInCompiler = () => {
    storeCompilerHandoff({
      language: normalizedLang,
      code: cleanCode,
      title: title || displayTitle,
      fileName: fileName || langConfig.defaultFileName,
      sourceUrl: typeof window !== 'undefined' ? window.location.pathname : undefined,
    });

    navigate('/compiler');
  };

  return (
    <div
      className={`my-6 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 shadow-md ${className}`}
    >
      {/* Code Block Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-900 border-b border-slate-800 text-xs">
        {/* Left: Language & Filename */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700/80 font-mono font-bold uppercase tracking-wider text-[11px] text-brand">
            <Code2 className="w-3.5 h-3.5 text-brand" />
            <span>{langConfig.name}</span>
          </div>

          {displayTitle && (
            <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px] truncate max-w-[200px] sm:max-w-xs">
              <FileCode className="w-3.5 h-3.5 shrink-0 text-slate-500" />
              <span className="truncate">{displayTitle}</span>
            </div>
          )}

          {questionContext && (
            <Badge variant="brand" size="sm" className="hidden sm:inline-flex">
              <Sparkles className="w-3 h-3 mr-1" />
              {questionContext}
            </Badge>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 ml-auto">
          {/* Copy Code */}
          <button
            type="button"
            onClick={handleCopyCode}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              copied
                ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Copy entire code snippet to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          {/* Run Code (Toggles Inline Compiler) */}
          {isExecutable && (
            <Button
              variant={isCompilerOpen ? 'outline' : 'primary'}
              size="sm"
              onClick={() => setIsCompilerOpen((prev) => !prev)}
              leftIcon={
                isCompilerOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )
              }
              className={`py-1 px-3 text-xs font-bold ${
                isCompilerOpen
                  ? 'border-brand/40 text-brand bg-brand/10'
                  : 'shadow-brand'
              }`}
            >
              {isCompilerOpen ? 'Hide Compiler' : 'Run Code'}
            </Button>
          )}

          {/* Open in Full Compiler */}
          {isExecutable && (
            <button
              type="button"
              onClick={handleOpenInCompiler}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-brand hover:bg-slate-800 transition-colors"
              title="Open full interactive compiler workspace in /compiler"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Open in Compiler</span>
            </button>
          )}

          {/* Collapse Code Toggle for long snippets (>15 lines) */}
          {lineCount > 15 && (
            <button
              type="button"
              onClick={() => setIsCodeCollapsed((prev) => !prev)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title={isCodeCollapsed ? 'Expand code block' : 'Collapse code block'}
            >
              {isCodeCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Code Display Area (Preserves formatting & indentation) */}
      <div
        className={`relative overflow-x-auto transition-all ${
          isCodeCollapsed ? 'max-h-36 overflow-hidden' : ''
        }`}
      >
        <pre className="p-4 text-xs sm:text-sm font-mono text-slate-100 leading-relaxed tab-4 select-text m-0 bg-transparent">
          <code className={`language-${normalizedLang}`}>{cleanCode}</code>
        </pre>

        {isCodeCollapsed && (
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950 to-transparent flex items-end justify-center pb-2">
            <button
              type="button"
              onClick={() => setIsCodeCollapsed(false)}
              className="text-xs text-brand font-semibold hover:underline bg-slate-900/90 px-3 py-1 rounded-full border border-slate-700 shadow-sm"
            >
              Expand {lineCount} lines...
            </button>
          </div>
        )}
      </div>

      {/* Inline OneCompiler Embed Drawer */}
      {isCompilerOpen && isExecutable && (
        <div className="border-t border-slate-800 bg-slate-900/95 animate-in fade-in duration-200">
          <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Terminal className="w-4 h-4 text-brand" />
              <span className="font-bold">Interactive Inline Compiler</span>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                • Edit and test without affecting the published article
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenInCompiler}
                className="text-[11px] text-brand hover:underline font-semibold flex items-center gap-1"
              >
                <span>Full Workspace</span>
                <ExternalLink className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setIsCompilerOpen(false)}
                className="text-[11px] text-slate-400 hover:text-white px-2 py-0.5 rounded hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>

          <div className="p-3">
            <OneCompilerEmbed
              language={normalizedLang}
              initialCode={cleanCode}
              fileName={displayTitle}
              height="480px"
              minHeight="400px"
              hideLanguageSelection={true}
              hideTitle={true}
              showToolbarActions={true}
              showRunButton={true}
              showFullscreenButton={true}
              showExternalButton={true}
              className="rounded-xl border-slate-800"
            />
          </div>
        </div>
      )}
    </div>
  );
};
