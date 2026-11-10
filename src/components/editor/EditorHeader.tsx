import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code,
  Edit3,
  Eye,
  Columns,
  Upload,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileCode,
  HardDrive,
  Info,
  ClipboardPaste,
  X,
  RotateCcw,
  LayoutTemplate,
  FileEdit,
  Send,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { EditorMode, PostStatus } from '@/types';
import { SaveStatus } from '@/hooks/useLocalDraft';

interface EditorHeaderProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  mode: EditorMode;
  onModeChange: (newMode: EditorMode) => void;
  splitView: boolean;
  onToggleSplitView: () => void;
  onOpenFullPreview: () => void;
  onImportHtml: (html: string, title?: string) => void;
  onExportHtml: () => void;
  onClearDraft: () => void;
  onRestoreOriginal?: () => void;
  canRestoreOriginal?: boolean;
  onSaveAsTemplate?: () => void;
  onOpenPublishSettings?: () => void;
  postStatus?: PostStatus;
  rejectionReason?: string | null;
  saveStatus: SaveStatus;
  lastSavedTime: string | null;
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  title,
  onTitleChange,
  mode,
  onModeChange,
  splitView,
  onToggleSplitView,
  onOpenFullPreview,
  onImportHtml,
  onExportHtml,
  onClearDraft,
  onRestoreOriginal,
  canRestoreOriginal = false,
  onSaveAsTemplate,
  onOpenPublishSettings,
  postStatus = 'draft',
  rejectionReason,
  saveStatus,
  lastSavedTime,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pasteHtmlValue, setPasteHtmlValue] = useState('');
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);

  // File upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.html') && !file.name.endsWith('.htm')) {
      alert('Please upload a valid .html or .htm file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds the 5MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        // Attempt to extract title from <title> tag if present
        const titleMatch = content.match(/<title[^>]*>([^<]+)<\/title>/i);
        const extractedTitle = titleMatch ? titleMatch[1].trim() : file.name.replace(/\.html?$/i, '');
        onImportHtml(content, extractedTitle);
      }
    };
    reader.readAsText(file);

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pasteHtmlValue.trim()) {
      onImportHtml(pasteHtmlValue.trim());
      setPasteHtmlValue('');
      setIsPasteModalOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar (Blogger-Inspired Layout) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Left: Blogger Mode Selector (HTML vs Compose) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onModeChange('compose')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === 'compose'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Compose View</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('html')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === 'html'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>&lt;HTML&gt; View</span>
            </button>
          </div>

          {/* Autosave Status Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-500">
            {saveStatus === 'saving' ? (
              <>
                <Clock className="w-3 h-3 text-amber-500 animate-spin" />
                <span className="text-amber-600 dark:text-amber-400 font-semibold">Autosaving...</span>
              </>
            ) : saveStatus === 'saved' && lastSavedTime ? (
              <>
                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                <span>Saved locally at {lastSavedTime}</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3 h-3 text-slate-400" />
                <span>Local Draft Active</span>
              </>
            )}
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Split Preview Toggle (Desktop) */}
          <Button
            variant={splitView ? 'primary' : 'outline'}
            size="sm"
            onClick={onToggleSplitView}
            leftIcon={<Columns className="w-3.5 h-3.5" />}
            className="hidden md:inline-flex"
            title="Toggle Side-by-Side Live Preview"
          >
            Split Preview
          </Button>

          {/* Full Screen Preview */}
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenFullPreview}
            leftIcon={<Eye className="w-3.5 h-3.5" />}
          >
            Preview
          </Button>

          {/* Import Dropdown/Button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".html,.htm,text/html"
            className="hidden"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<Upload className="w-3.5 h-3.5" />}
            title="Import an existing .html file"
          >
            Import File
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPasteModalOpen(true)}
            leftIcon={<ClipboardPaste className="w-3.5 h-3.5" />}
            title="Paste raw HTML source directly"
          >
            Paste HTML
          </Button>

          {/* Publish / Settings Button (Module 6) */}
          {onOpenPublishSettings && (
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenPublishSettings}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="shadow-brand font-bold"
              title="Open Blogger-Style Publishing Settings Panel"
            >
              Publish / Settings
            </Button>
          )}

          {/* Export Button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={onExportHtml}
            leftIcon={<Download className="w-3.5 h-3.5" />}
            title="Export clean HTML file"
          >
            Export HTML
          </Button>

          {/* Save Current Layout as Template (Module 5) */}
          {onSaveAsTemplate && (
            <Button
              variant="outline"
              size="sm"
              onClick={onSaveAsTemplate}
              leftIcon={<LayoutTemplate className="w-3.5 h-3.5 text-brand" />}
              title="Extract article layout and save as a reusable template"
            >
              Save as Template
            </Button>
          )}

          {/* Quick links to Templates & Form Editor */}
          <div className="hidden xl:flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-2 ml-1">
            <Link to="/editor/templates" title="Browse Ready-Made Templates">
              <Button variant="ghost" size="sm" leftIcon={<LayoutTemplate className="w-3.5 h-3.5 text-brand" />}>
                Templates
              </Button>
            </Link>
            <Link to="/editor/form" title="Form-Based Editor">
              <Button variant="ghost" size="sm" leftIcon={<FileEdit className="w-3.5 h-3.5 text-brand" />}>
                Form
              </Button>
            </Link>
          </div>

          {/* Restore Original Snapshot Button */}
          {canRestoreOriginal && onRestoreOriginal && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRestoreModalOpen(true)}
              leftIcon={<RotateCcw className="w-3.5 h-3.5 text-amber-500" />}
              title="Restore original unmodified HTML source"
            >
              Restore Original
            </Button>
          )}

          {/* Clear Draft */}
          <button
            type="button"
            onClick={() => setIsClearModalOpen(true)}
            title="Clear current working draft"
            className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Post Title Field */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
          <FileCode className="w-5 h-5" />
        </div>
        <div className="flex-1 relative">
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Post Title (e.g. Binary Search in a Descending Sorted Array)..."
            className="w-full pr-16 bg-transparent text-lg sm:text-xl font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            maxLength={150}
          />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
            {title.length}/150
          </span>
        </div>
      </div>

      {/* Publishing Status Banner */}
      {postStatus === 'rejected' ? (
        <div className="p-3 rounded-lg bg-red-50/90 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300 text-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              Submission Rejected by Administrator
            </span>
            {onOpenPublishSettings && (
              <button
                type="button"
                onClick={onOpenPublishSettings}
                className="font-bold underline text-red-700 dark:text-red-400 hover:text-red-900"
              >
                Review &amp; Resubmit
              </button>
            )}
          </div>
          {rejectionReason && (
            <p className="bg-white/80 dark:bg-slate-900/80 p-2 rounded border border-red-200 dark:border-red-800">
              {rejectionReason}
            </p>
          )}
        </div>
      ) : postStatus === 'pending_approval' ? (
        <div className="p-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Pending Admin Review:</strong> This article has been submitted to the moderation queue.
            </span>
          </div>
          {onOpenPublishSettings && (
            <button
              type="button"
              onClick={onOpenPublishSettings}
              className="text-amber-700 dark:text-amber-300 font-bold underline shrink-0"
            >
              Settings
            </button>
          )}
        </div>
      ) : postStatus === 'published' ? (
        <div className="p-3 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Published Live:</strong> This article is live on the public learning platform.
            </span>
          </div>
          {onOpenPublishSettings && (
            <button
              type="button"
              onClick={onOpenPublishSettings}
              className="text-emerald-700 dark:text-emerald-300 font-bold underline shrink-0"
            >
              Settings
            </button>
          )}
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-brand shrink-0" />
            <span>
              <strong>Publishing Workflow:</strong> Save drafts, private articles, or submit for admin moderation and scheduling via <strong>Publish / Settings</strong>.
            </span>
          </div>
          {onOpenPublishSettings && (
            <button
              type="button"
              onClick={onOpenPublishSettings}
              className="text-brand font-bold underline shrink-0"
            >
              Open Settings
            </button>
          )}
        </div>
      )}

      {/* Paste HTML Modal */}
      {isPasteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ClipboardPaste className="w-4 h-4 text-brand" />
                Paste Raw HTML Code
              </span>
              <button
                type="button"
                onClick={() => setIsPasteModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePasteSubmit} className="space-y-3">
              <textarea
                rows={8}
                required
                placeholder="Paste your <h2>, <p>, <table>, <pre><code> HTML snippet here..."
                value={pasteHtmlValue}
                onChange={(e) => setPasteHtmlValue(e.target.value)}
                className="w-full p-3 font-mono text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setIsPasteModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Load HTML into Editor
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clear Draft Confirmation Modal */}
      {isClearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-600 font-bold text-sm">
              <AlertCircle className="w-5 h-5" />
              <span>Clear Working Draft?</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              This will clear the current title and content from your local browser storage. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsClearModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  onClearDraft();
                  setIsClearModalOpen(false);
                }}
              >
                Clear Everything
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Restore Original Confirmation Modal */}
      {isRestoreModalOpen && onRestoreOriginal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-amber-600 font-bold text-sm">
              <RotateCcw className="w-5 h-5" />
              <span>Restore Original HTML Source?</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              This will discard any visual changes made during Compose mode and restore the exact original HTML source, including all &lt;style&gt; blocks, custom CSS classes, and original document structure.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsRestoreModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onRestoreOriginal();
                  setIsRestoreModalOpen(false);
                }}
              >
                Restore Original
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
