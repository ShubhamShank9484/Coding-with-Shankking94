import React, { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Underline } from '@tiptap/extension-underline';
import { Link } from '@tiptap/extension-link';
import { Image } from '@tiptap/extension-image';
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table';
import { TextAlign } from '@tiptap/extension-text-align';
import { EditorToolbar } from './EditorToolbar';
import { CustomSpan } from './extensions/CustomSpan';
import { PreservedAttributes } from './extensions/PreservedAttributes';
import { DEFAULT_BLOGGER_CSS } from './extensions/HighlightMarks';
import { Sparkles, Edit3 } from 'lucide-react';

interface ComposeEditorProps {
  content: string;
  extractedCss?: string;
  onChange: (html: string) => void;
  readOnly?: boolean;
}

export const ComposeEditor: React.FC<ComposeEditorProps> = ({
  content,
  extractedCss,
  onChange,
  readOnly = false,
}) => {
  const isInternalUpdateRef = useRef(false);

  const editor = useEditor({
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        codeBlock: {
          HTMLAttributes: {
            class: 'rounded-lg bg-slate-900 text-slate-100 p-4 font-mono text-xs my-4 overflow-x-auto',
          },
        },
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      CustomSpan,
      PreservedAttributes,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-brand underline hover:opacity-80 transition-opacity',
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Image.configure({
        inline: true,
        allowBase64: false,
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded-xl border border-slate-200 dark:border-slate-800 my-4 shadow-sm',
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'table-auto w-full border-collapse border border-slate-300 dark:border-slate-700 my-4 text-xs',
        },
      }),
      TableRow,
      TableHeader.configure({
        HTMLAttributes: {
          class: 'border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-2 font-bold text-left',
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          class: 'border border-slate-300 dark:border-slate-700 px-3 py-2',
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: content || '<p></p>',
    onUpdate: ({ editor }) => {
      isInternalUpdateRef.current = true;
      const html = editor.getHTML();
      onChange(html);
      setTimeout(() => {
        isInternalUpdateRef.current = false;
      }, 0);
    },
    editorProps: {
      attributes: {
        class:
          'focus:outline-none min-h-[500px] px-6 py-5 prose dark:prose-invert max-w-none prose-headings:font-bold prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-p:my-2 prose-pre:my-3 prose-blockquote:border-l-4 prose-blockquote:border-brand prose-blockquote:pl-4 prose-blockquote:italic text-slate-900 dark:text-slate-100 text-sm leading-relaxed tiptap-content-container',
      },
    },
  });

  // Synchronize when outer content changes (e.g. from HTML View edits or file import)
  useEffect(() => {
    if (!editor || isInternalUpdateRef.current) return;

    const currentHtml = editor.getHTML();
    if (content !== currentHtml) {
      editor.commands.setContent(content || '<p></p>', { emitUpdate: false });
    }
  }, [content, editor]);

  // Expose editor instance to test harness if available
  useEffect(() => {
    if (editor && typeof window !== 'undefined') {
      (window as any).__tiptapEditor = editor;
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete (window as any).__tiptapEditor;
      }
    };
  }, [editor]);

  return (
    <div className="flex flex-col h-full border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm transition-colors relative">
      {/* Scoped CSS Injector for Blogger highlights and custom CSS classes */}
      <style>{`
        ${DEFAULT_BLOGGER_CSS}
        ${extractedCss || ''}
      `}</style>

      {/* Compose View Indicator Bar */}
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-100/70 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
        <div className="flex items-center gap-1.5 text-brand font-semibold">
          <Edit3 className="w-3.5 h-3.5" />
          <span>Blogger Visual Compose Mode</span>
        </div>
        <div className="flex items-center gap-1 text-slate-400">
          <Sparkles className="w-3 h-3 text-amber-500" />
          <span>Interactive Rich Text</span>
        </div>
      </div>

      {/* Formatting Toolbar */}
      <EditorToolbar editor={editor} />

      {/* Editor Content Canvas */}
      <div className="flex-1 overflow-auto bg-white dark:bg-slate-900">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};
