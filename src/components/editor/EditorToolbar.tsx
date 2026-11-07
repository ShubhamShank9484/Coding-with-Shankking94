import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Highlighter,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link as LinkIcon,
  Unlink,
  Image as ImageIcon,
  Table as TableIcon,
  Code,
  FileCode,
  CornerUpLeft,
  CornerUpRight,
  Plus,
  Trash2,
  ChevronDown,
  X,
  Palette,
} from 'lucide-react';
import {
  BLOGGER_HIGHLIGHT_PRESETS,
  applyBloggerHighlight,
  getActiveBloggerHighlight,
} from './extensions/HighlightMarks';

interface EditorToolbarProps {
  editor: Editor | null;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({ editor }) => {
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [isTableDropdownOpen, setIsTableDropdownOpen] = useState(false);
  const [isHighlightDropdownOpen, setIsHighlightDropdownOpen] = useState(false);

  if (!editor) return null;

  // Link Handlers
  const openLinkModal = () => {
    const previousUrl = editor.getAttributes('link').href || '';
    setLinkUrl(previousUrl);
    setIsLinkModalOpen(true);
  };

  const handleSetLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      let finalUrl = linkUrl.trim();
      if (!/^https?:\/\//i.test(finalUrl) && !finalUrl.startsWith('mailto:') && !finalUrl.startsWith('/')) {
        finalUrl = `https://${finalUrl}`;
      }
      editor.chain().focus().extendMarkRange('link').setLink({ href: finalUrl, target: '_blank' }).run();
    }
    setIsLinkModalOpen(false);
  };

  // Image Handlers
  const handleInsertImage = (e: React.FormEvent) => {
    e.preventDefault();
    if (imageUrl.trim()) {
      editor.chain().focus().setImage({ src: imageUrl.trim(), alt: imageAlt.trim() }).run();
      setImageUrl('');
      setImageAlt('');
      setIsImageModalOpen(false);
    }
  };

  const handleHeadingChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'p') editor.chain().focus().setParagraph().run();
    else if (val === 'h1') editor.chain().focus().toggleHeading({ level: 1 }).run();
    else if (val === 'h2') editor.chain().focus().toggleHeading({ level: 2 }).run();
    else if (val === 'h3') editor.chain().focus().toggleHeading({ level: 3 }).run();
  };

  const isBtnActive = (type: string, opts?: Record<string, unknown>) => {
    return editor.isActive(type, opts);
  };

  const btnClass = (active: boolean) =>
    `p-1.5 rounded transition-colors text-slate-700 dark:text-slate-200 ${
      active
        ? 'bg-brand/20 text-brand dark:text-brand font-semibold shadow-sm'
        : 'hover:bg-slate-200 dark:hover:bg-slate-800'
    }`;

  return (
    <div className="relative border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 px-3 py-2 flex flex-wrap items-center gap-1 text-xs">
      {/* Undo & Redo */}
      <button
        type="button"
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Undo (Ctrl+Z)"
        className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40"
      >
        <CornerUpLeft className="w-4 h-4 text-slate-600 dark:text-slate-300" />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Redo (Ctrl+Y)"
        className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40"
      >
        <CornerUpRight className="w-4 h-4 text-slate-600 dark:text-slate-300" />
      </button>

      <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

      {/* Heading Selector */}
      <div className="relative inline-flex items-center">
        <select
          value={
            editor.isActive('heading', { level: 1 })
              ? 'h1'
              : editor.isActive('heading', { level: 2 })
              ? 'h2'
              : editor.isActive('heading', { level: 3 })
              ? 'h3'
              : 'p'
          }
          onChange={handleHeadingChange}
          className="appearance-none pl-2.5 pr-7 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand"
        >
          <option value="p">Normal text</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 pointer-events-none" />
      </div>

      <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

      {/* Bold, Italic, Underline, Strikethrough */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold (Ctrl+B)"
        className={btnClass(isBtnActive('bold'))}
      >
        <Bold className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic (Ctrl+I)"
        className={btnClass(isBtnActive('italic'))}
      >
        <Italic className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        title="Underline (Ctrl+U)"
        className={btnClass(isBtnActive('underline'))}
      >
        <UnderlineIcon className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="Strikethrough"
        className={btnClass(isBtnActive('strike'))}
      >
        <Strikethrough className="w-4 h-4" />
      </button>

      {/* Blogger Highlight Color Dropdown */}
      <div className="relative inline-block">
        <button
          type="button"
          onClick={() => setIsHighlightDropdownOpen(!isHighlightDropdownOpen)}
          title="Blogger Color Highlight (.highlight, .highlight-green, etc.)"
          className={btnClass(editor.isActive('customSpan'))}
        >
          <div className="flex items-center gap-0.5">
            <Highlighter className="w-4 h-4 text-amber-500" />
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </div>
        </button>

        {isHighlightDropdownOpen && (
          <div className="absolute left-0 mt-1.5 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-2 z-30 text-xs space-y-1">
            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between">
              <span>Blogger Highlights</span>
              <Palette className="w-3 h-3 text-slate-400" />
            </div>

            {BLOGGER_HIGHLIGHT_PRESETS.map((preset) => {
              const activeClass = getActiveBloggerHighlight(editor);
              const isActive = activeClass === preset.className;

              return (
                <button
                  key={preset.className}
                  type="button"
                  onClick={() => {
                    applyBloggerHighlight(editor, preset.className);
                    setIsHighlightDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-slate-100 dark:bg-slate-800 font-bold text-slate-900 dark:text-white'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-700 shrink-0"
                      style={{ backgroundColor: preset.color }}
                    />
                    <span style={{ color: preset.color, fontWeight: 'bold' }}>{preset.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">.{preset.className}</span>
                </button>
              );
            })}

            {editor.isActive('customSpan') && (
              <>
                <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().unsetCustomSpan().run();
                    setIsHighlightDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-left font-medium"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove Highlight</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

      {/* Text Alignment */}
      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        title="Align Left"
        className={btnClass(editor.isActive({ textAlign: 'left' }))}
      >
        <AlignLeft className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        title="Align Center"
        className={btnClass(editor.isActive({ textAlign: 'center' }))}
      >
        <AlignCenter className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        title="Align Right"
        className={btnClass(editor.isActive({ textAlign: 'right' }))}
      >
        <AlignRight className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        title="Justify"
        className={btnClass(editor.isActive({ textAlign: 'justify' }))}
      >
        <AlignJustify className="w-4 h-4" />
      </button>

      <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

      {/* Lists */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Bulleted List"
        className={btnClass(isBtnActive('bulletList'))}
      >
        <List className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Numbered List"
        className={btnClass(isBtnActive('orderedList'))}
      >
        <ListOrdered className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        title="Blockquote"
        className={btnClass(isBtnActive('blockquote'))}
      >
        <Quote className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="Horizontal Divider"
        className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
      >
        <Minus className="w-4 h-4" />
      </button>

      <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

      {/* Links & Images */}
      <button
        type="button"
        onClick={openLinkModal}
        title="Insert or Edit Link"
        className={btnClass(isBtnActive('link'))}
      >
        <LinkIcon className="w-4 h-4" />
      </button>

      {isBtnActive('link') && (
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetLink().run()}
          title="Remove Link"
          className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-950/40 text-red-600 transition-colors"
        >
          <Unlink className="w-4 h-4" />
        </button>
      )}

      <button
        type="button"
        onClick={() => setIsImageModalOpen(true)}
        title="Insert Image by URL"
        className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
      >
        <ImageIcon className="w-4 h-4" />
      </button>

      {/* Code Elements */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleCode().run()}
        title="Inline Code"
        className={btnClass(isBtnActive('code'))}
      >
        <Code className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        title="Code Block"
        className={btnClass(isBtnActive('codeBlock'))}
      >
        <FileCode className="w-4 h-4" />
      </button>

      <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

      {/* Tables Dropdown */}
      <div className="relative inline-block">
        <button
          type="button"
          onClick={() => setIsTableDropdownOpen(!isTableDropdownOpen)}
          title="Table Operations"
          className={btnClass(isBtnActive('table'))}
        >
          <div className="flex items-center gap-0.5">
            <TableIcon className="w-4 h-4" />
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </div>
        </button>

        {isTableDropdownOpen && (
          <div className="absolute left-0 mt-1.5 w-48 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1 z-30 text-xs">
            {!editor.isActive('table') ? (
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
                  setIsTableDropdownOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-200"
              >
                <Plus className="w-3.5 h-3.5 text-brand" />
                <span>Insert Table (3x3)</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().addRowAfter().run();
                    setIsTableDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  + Add Row Below
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().addColumnAfter().run();
                    setIsTableDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  + Add Column Right
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().deleteRow().run();
                    setIsTableDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  - Delete Row
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().deleteColumn().run();
                    setIsTableDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  - Delete Column
                </button>
                <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().deleteTable().run();
                    setIsTableDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Table</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Link Modal */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <LinkIcon className="w-4 h-4 text-brand" />
                Insert / Edit Hyperlink
              </span>
              <button
                type="button"
                onClick={() => setIsLinkModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSetLink} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Target URL
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLinkModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-bold shadow-sm hover:brightness-105"
                >
                  Apply Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Modal */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-brand" />
                Insert Image via URL
              </span>
              <button
                type="button"
                onClick={() => setIsImageModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInsertImage} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Image URL
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://images.unsplash.com/..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Alt Description (Accessibility)
                </label>
                <input
                  type="text"
                  placeholder="Binary tree search illustration"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsImageModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-bold shadow-sm hover:brightness-105"
                >
                  Insert Image
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
