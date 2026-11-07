import React, { useState } from 'react';
import { Check, Copy, Terminal as TerminalIcon, Code2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useTheme } from '@/hooks/useTheme';
import { CodeBlockStyle } from '@/types';

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  styleVariant?: CodeBlockStyle;
  showLineNumbers?: boolean;
  className?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = 'python',
  filename,
  styleVariant,
  showLineNumbers = true,
  className,
}) => {
  const [copied, setCopied] = useState(false);

  let activeStyle: CodeBlockStyle = 'dark-editor';
  try {
    const { theme } = useTheme();
    activeStyle = styleVariant || theme.codeBlockStyle;
  } catch {
    activeStyle = styleVariant || 'dark-editor';
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('Failed to copy code to clipboard', e);
    }
  };

  const lines = code.trim().split('\n');

  // Simple token highlighter for common keywords/strings/comments in mock/code samples
  const highlightLine = (line: string) => {
    // If it's a comment
    if (line.trim().startsWith('#') || line.trim().startsWith('//')) {
      return <span className={activeStyle === 'light-editor' ? 'text-slate-500 italic' : 'text-slate-400 italic'}>{line}</span>;
    }

    // Split words and highlight keywords
    const keywords = ['def', 'class', 'return', 'import', 'from', 'if', 'else', 'elif', 'for', 'while', 'const', 'let', 'function', 'public', 'static', 'void', 'int', 'String', 'new'];
    const parts = line.split(/(\s+|[(),.:;{}[\\]])/);

    return parts.map((part, i) => {
      if (keywords.includes(part)) {
        return (
          <span
            key={i}
            className={
              activeStyle === 'light-editor'
                ? 'text-purple-700 font-semibold'
                : activeStyle === 'terminal'
                ? 'text-emerald-300 font-bold'
                : 'text-amber-400 font-semibold'
            }
          >
            {part}
          </span>
        );
      }
      if (/^["'].*["']$/.test(part)) {
        return (
          <span
            key={i}
            className={
              activeStyle === 'light-editor'
                ? 'text-emerald-700'
                : activeStyle === 'terminal'
                ? 'text-amber-300'
                : 'text-emerald-400'
            }
          >
            {part}
          </span>
        );
      }
      if (/^\d+$/.test(part)) {
        return (
          <span
            key={i}
            className={
              activeStyle === 'light-editor'
                ? 'text-blue-700'
                : activeStyle === 'terminal'
                ? 'text-cyan-300'
                : 'text-blue-400'
            }
          >
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  if (activeStyle === 'terminal') {
    return (
      <div className={cn('rounded-xl overflow-hidden border border-slate-900 bg-black font-mono shadow-2xl text-xs sm:text-sm', className)}>
        {/* Terminal Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-900 select-none">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500/90 inline-block" />
            <span className="w-3 h-3 rounded-full bg-yellow-500/90 inline-block" />
            <span className="w-3 h-3 rounded-full bg-green-500/90 inline-block" />
            <span className="ml-2 text-slate-400 text-xs flex items-center gap-1.5 font-sans">
              <TerminalIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>shankking-terminal ~ {filename || `app.${language === 'python' ? 'py' : 'js'}`}</span>
            </span>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition-colors bg-slate-900/80 px-2 py-1 rounded"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy'}</span>
          </button>
        </div>

        {/* Terminal Body */}
        <div className="p-4 overflow-x-auto text-slate-100">
          <div className="text-emerald-400 mb-2 font-bold flex items-center gap-2">
            <span>$</span>
            <span className="text-slate-300">cat {filename || `solution.${language}`}</span>
          </div>
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="leading-relaxed hover:bg-slate-900/40">
                  {showLineNumbers && (
                    <td className="pr-4 select-none text-slate-600 text-right w-8 align-top text-xs">
                      {idx + 1}
                    </td>
                  )}
                  <td className="font-mono whitespace-pre text-slate-200">
                    {highlightLine(line)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (activeStyle === 'light-editor') {
    return (
      <div className={cn('rounded-xl overflow-hidden border border-slate-300 bg-white shadow-sm font-mono text-xs sm:text-sm', className)}>
        {/* Light Editor Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-slate-100 border-b border-slate-200 select-none">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-brand" />
            <span className="font-sans font-medium text-xs text-slate-700">
              {filename || `solution.${language}`}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded">
              {language}
            </span>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs text-slate-600 hover:text-brand transition-colors bg-white border border-slate-200 px-2.5 py-1 rounded-md shadow-2xs"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {/* Light Editor Body */}
        <div className="p-4 overflow-x-auto bg-white text-slate-900">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="leading-relaxed hover:bg-slate-50">
                  {showLineNumbers && (
                    <td className="pr-4 select-none text-slate-400 text-right w-8 align-top text-xs">
                      {idx + 1}
                    </td>
                  )}
                  <td className="font-mono whitespace-pre text-slate-800">
                    {highlightLine(line)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Default: Style 1 – Dark Editor
  return (
    <div className={cn('rounded-xl overflow-hidden border border-slate-800 bg-navy-900 shadow-xl font-mono text-xs sm:text-sm', className)}>
      {/* Dark Navy Editor Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-navy-950 border-b border-slate-800/80 select-none">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
          </div>
          <span className="font-sans font-medium text-xs text-slate-300">
            {filename || `solution.${language}`}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand bg-brand-dark-surface px-1.5 py-0.5 rounded border border-brand/30">
            {language}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/60"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {/* Dark Editor Body */}
      <div className="p-4 overflow-x-auto bg-navy-900 text-slate-200">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="leading-relaxed hover:bg-slate-800/30">
                {showLineNumbers && (
                  <td className="pr-4 select-none text-slate-600 text-right w-8 align-top text-xs">
                    {idx + 1}
                  </td>
                )}
                <td className="font-mono whitespace-pre text-slate-100">
                  {highlightLine(line)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
