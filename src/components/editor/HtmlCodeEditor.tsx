import React, { useEffect, useRef, useCallback } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, dropCursor, highlightActiveLine, rectangularSelection, crosshairCursor } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, selectAll } from '@codemirror/commands';
import { html } from '@codemirror/lang-html';
import { bracketMatching, foldGutter, foldKeymap, indentOnInput } from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap, autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { oneDark } from '@codemirror/theme-one-dark';
import { Copy, Check, CornerUpLeft, CornerUpRight, MousePointerClick, Code } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

interface HtmlCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}

// Custom theme for light mode matching the platform's clean aesthetic
const lightEditorTheme = EditorView.theme({
  '&': {
    color: '#1e293b',
    backgroundColor: '#ffffff',
    fontSize: '13.5px',
    fontFamily: '"JetBrains Mono", Consolas, "Fira Code", Monaco, Menlo, monospace',
    height: '100%',
  },
  '.cm-content': {
    caretColor: 'var(--color-brand, #f97316)',
    padding: '16px 8px',
    lineHeight: '1.65',
  },
  '&.cm-focused .cm-cursor': {
    borderLeftColor: 'var(--color-brand, #f97316)',
    borderLeftWidth: '2px',
  },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: '#fed7aa80 !important',
  },
  '.cm-gutters': {
    backgroundColor: '#f8fafc',
    color: '#94a3b8',
    borderRight: '1px solid #e2e8f0',
    paddingRight: '6px',
  },
  '.cm-activeLine': {
    backgroundColor: '#f8fafc',
  },
  '.cm-activeLineGutter': {
    backgroundColor: '#f1f5f9',
    color: '#0f172a',
    fontWeight: '600',
  },
  '.cm-foldGutter': {
    paddingRight: '4px',
  },
  '.cm-matchingBracket': {
    backgroundColor: '#fed7aa',
    color: '#000000',
    fontWeight: '700',
  },
});

// Custom additions for dark mode
const darkEditorTheme = EditorView.theme({
  '&': {
    fontSize: '13.5px',
    fontFamily: '"JetBrains Mono", Consolas, "Fira Code", Monaco, Menlo, monospace',
    height: '100%',
    backgroundColor: '#0f172a',
  },
  '.cm-content': {
    caretColor: 'var(--color-brand, #f97316)',
    padding: '16px 8px',
    lineHeight: '1.65',
    color: '#f8fafc',
  },
  '&.cm-focused .cm-cursor': {
    borderLeftColor: 'var(--color-brand, #f97316)',
    borderLeftWidth: '2px',
  },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: '#f9731640 !important',
  },
  '.cm-gutters': {
    backgroundColor: '#0b1120',
    color: '#64748b',
    borderRight: '1px solid #1e293b',
    paddingRight: '6px',
  },
  '.cm-activeLine': {
    backgroundColor: '#1e293b50',
  },
  '.cm-activeLineGutter': {
    backgroundColor: '#1e293b',
    color: '#f8fafc',
    fontWeight: '600',
  },
  '.cm-matchingBracket': {
    backgroundColor: '#f9731650',
    color: '#ffffff',
    fontWeight: '700',
  },
});

export const HtmlCodeEditor: React.FC<HtmlCodeEditorProps> = ({ value, onChange, readOnly = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const isUpdatingRef = useRef(false);
  const { theme } = useTheme();

  const [copied, setCopied] = React.useState(false);

  // Initialize CodeMirror editor view
  useEffect(() => {
    if (!containerRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged && !isUpdatingRef.current) {
        const newDoc = update.state.doc.toString();
        onChange(newDoc);
      }
    });

    const startState = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        foldGutter(),
        drawSelection(),
        dropCursor(),
        EditorState.allowMultipleSelections.of(true),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        rectangularSelection(),
        crosshairCursor(),
        highlightActiveLine(),
        highlightSelectionMatches(),
        html({ matchClosingTags: true, autoCloseTags: true }),
        theme.isDarkMode ? [oneDark, darkEditorTheme] : lightEditorTheme,
        keymap.of([
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
          indentWithTab,
        ]),
        updateListener,
        EditorView.lineWrapping,
        EditorState.readOnly.of(readOnly),
      ],
    });

    const view = new EditorView({
      state: startState,
      parent: containerRef.current,
    });

    viewRef.current = view;
    if (typeof window !== 'undefined') {
      (window as any).__cmEditorView = view;
    }

    return () => {
      view.destroy();
      viewRef.current = null;
      if (typeof window !== 'undefined' && (window as any).__cmEditorView === view) {
        delete (window as any).__cmEditorView;
      }
    };
  }, [theme.isDarkMode, readOnly]); // Reinitialize on theme mode toggle

  // Sync value changes from outside (e.g. Compose sync or file import) without moving cursor unnecessarily
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const currentDoc = view.state.doc.toString();
    if (value !== currentDoc) {
      isUpdatingRef.current = true;
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: value },
      });
      isUpdatingRef.current = false;
    }
  }, [value]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [value]);

  const handleSelectAll = useCallback(() => {
    if (viewRef.current) {
      selectAll(viewRef.current);
      viewRef.current.focus();
    }
  }, []);

  const handleUndo = useCallback(() => {
    if (viewRef.current) {
      undo(viewRef.current);
      viewRef.current.focus();
    }
  }, []);

  const handleRedo = useCallback(() => {
    if (viewRef.current) {
      redo(viewRef.current);
      viewRef.current.focus();
    }
  }, []);

  // Compute code statistics
  const lineCount = value.split('\n').length;
  const characterCount = value.length;

  return (
    <div className="flex flex-col h-full border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm transition-colors">
      {/* CodeMirror Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between px-3.5 py-2 bg-slate-100 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-brand/10 text-brand font-semibold text-[11px]">
            <Code className="w-3.5 h-3.5" />
            <span>HTML & CSS Source Mode</span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'} • {characterCount} chars
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <CornerUpLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <CornerUpRight className="w-3.5 h-3.5" />
          </button>
          <div className="h-3.5 w-px bg-slate-300 dark:bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={handleSelectAll}
            title="Select All (Ctrl+A)"
            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-[11px] font-medium transition-colors"
          >
            <MousePointerClick className="w-3 h-3 text-slate-400" />
            <span className="hidden sm:inline">Select All</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy Source Code"
            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-500" />
                <span className="text-emerald-600 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-slate-400" />
                <span className="hidden sm:inline">Copy HTML</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Editor Mount Area */}
      <div
        ref={containerRef}
        className="flex-1 min-h-[500px] overflow-auto focus:outline-none"
      />
    </div>
  );
};
