import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLocalDraft } from '@/hooks/useLocalDraft';
import { EditorMode, LocalDraft } from '@/types';
import { TemplateCategory } from '@/types/template';
import { PostRecord } from '@/types/post';
import { EditorHeader } from '@/components/editor/EditorHeader';
import { HtmlCodeEditor } from '@/components/editor/HtmlCodeEditor';
import { ComposeEditor } from '@/components/editor/ComposeEditor';
import { EditorPreview } from '@/components/editor/EditorPreview';
import { PublishingSettingsPanel } from '@/components/editor/publishing/PublishingSettingsPanel';
import {
  decomposeHtml,
  reconstructHtml,
  formatHtmlBlocks,
  DecomposedDocument,
} from '@/utils/htmlDocumentParser';
import { detectUnsupportedMarkup, generateExportHtml } from '@/utils/sanitizeHtml';
import { extractLayoutAsTemplate } from '@/utils/articleHtmlGenerator';
import { saveCustomTemplate } from '@/services/templateService';
import {
  getPostById,
  saveDraft,
  savePrivate,
  submitForApproval,
  approveAndPublish,
  approveAndSchedule,
  slugify,
} from '@/services/postService';
import { AlertTriangle, X, CheckCircle, LayoutTemplate, BookmarkPlus } from 'lucide-react';
import { Button } from '@/components/common/Button';

const DEFAULT_SAMPLE_HTML = `<style>
.highlight {
  color: #7c9cff;
  font-weight: bold;
}

.highlight-green {
  color: #8bd49c;
  font-weight: bold;
}

.highlight-pink {
  color: #ff6b9d;
  font-weight: bold;
}

.highlight-yellow {
  color: #e6c86e;
  font-weight: bold;
}
</style>

<h2>Problem Statement</h2>
<p>Given an array of integers sorted in <span class="highlight">descending order</span>, write an efficient algorithm to find the index of a target value. If the target does not exist, return <code>-1</code>.</p>

<h3>Example</h3>
<pre><code class="language-java">Input: nums = [90, 75, 60, 45, 30, 15], target = 45
Output: 3
Explanation: Element 45 is located at index 3.</code></pre>

<h3>Algorithm Approach</h3>
<ul>
  <li>Calculate <code>mid = left + Math.floor((right - left) / 2)</code>.</li>
  <li>If <code>nums[mid] === target</code>, return <span class="highlight-green">mid</span>.</li>
  <li>In a <strong>descending</strong> array, if <code>target &gt; nums[mid]</code>, search the <span class="highlight-yellow">left</span> partition (<code>right = mid - 1</code>).</li>
  <li>Otherwise, search the <span class="highlight-pink">right</span> partition (<code>left = mid + 1</code>).</li>
</ul>

<h3>Complexity Analysis</h3>
<table>
  <thead>
    <tr>
      <th>Metric</th>
      <th>Complexity</th>
      <th>Justification</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Time Complexity</td>
      <td><span class="highlight">O(log N)</span></td>
      <td>Search space halved at each step.</td>
    </tr>
    <tr>
      <td>Space Complexity</td>
      <td><span class="highlight-green">O(1)</span></td>
      <td>Iterative pointers use constant memory.</td>
    </tr>
  </tbody>
</table>

<blockquote>
  <p><strong>Interview Pro-Tip:</strong> Always clarify whether duplicates can exist in the input array before implementing binary search.</p>
</blockquote>`;

export const HtmlEditorPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const incomingState = location.state as {
    incomingHtml?: string;
    incomingTitle?: string;
    targetMode?: EditorMode;
  } | null;

  const initialTitle = incomingState?.incomingTitle || 'Binary Search in a Descending Sorted Array';
  const initialHtml = incomingState?.incomingHtml || DEFAULT_SAMPLE_HTML;
  const initialMode = incomingState?.targetMode || 'compose';

  const [title, setTitle] = useState(initialTitle);
  const [htmlContent, setHtmlContent] = useState(initialHtml);
  const [mode, setMode] = useState<EditorMode>(initialMode);
  const [splitView, setSplitView] = useState(false);
  const [isFullPreviewOpen, setIsFullPreviewOpen] = useState(false);
  const [unsupportedWarnings, setUnsupportedWarnings] = useState<string[]>([]);
  const [dismissWarning, setDismissWarning] = useState(false);
  const [isComposeModified, setIsComposeModified] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Module 6: Post & Publishing Management State
  const [searchParams] = useSearchParams();
  const queryPostId = searchParams.get('id');
  const [isPublishingPanelOpen, setIsPublishingPanelOpen] = useState(false);
  const [isPublishSaving, setIsPublishSaving] = useState(false);
  const [currentPost, setCurrentPost] = useState<Partial<PostRecord>>({
    title: initialTitle,
    slug: slugify(initialTitle),
    content_html: initialHtml,
    category: 'Data Structures & Algorithms',
    tags: ['DSA', 'Binary Search', 'Java'],
    status: 'draft',
    editor_type: 'html',
  });

  // Template Save Modal state
  const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState(false);
  const [saveTemplateName, setSaveTemplateName] = useState('');
  const [saveTemplateCategory, setSaveTemplateCategory] = useState<TemplateCategory>('custom');
  const [saveTemplateDescription, setSaveTemplateDescription] = useState('');
  const [saveTemplateTags, setSaveTemplateTags] = useState('algorithm, coding');
  const [saveTemplateVisibility, setSaveTemplateVisibility] = useState<'private' | 'global'>('private');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // Decomposed document structure separating shell & styles from editable body
  const [decomposedDoc, setDecomposedDoc] = useState<DecomposedDocument>(() =>
    decomposeHtml(initialHtml)
  );
  // Current editable body content passed to TipTap in Compose view
  const [composeBodyContent, setComposeBodyContent] = useState<string>(() =>
    decomposeHtml(initialHtml).bodyContent
  );

  // Snapshot of pristine original HTML before any edits, allowing byte-for-byte unmodified roundtrips
  const originalSourceSnapshotRef = useRef<string>(initialHtml);

  // Synchronize when incomingState arrives via navigation after mount
  useEffect(() => {
    if (incomingState?.incomingHtml) {
      if (incomingState.incomingTitle) setTitle(incomingState.incomingTitle);
      setHtmlContent(incomingState.incomingHtml);
      const decomposed = decomposeHtml(incomingState.incomingHtml);
      setDecomposedDoc(decomposed);
      setComposeBodyContent(decomposed.bodyContent);
      originalSourceSnapshotRef.current = incomingState.incomingHtml;
      setIsComposeModified(false);
      if (incomingState.targetMode) setMode(incomingState.targetMode);
      setStatusFeedback('Article loaded from Form Editor!');
      const timer = setTimeout(() => setStatusFeedback(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [incomingState]);

  // Load existing post if id query param exists
  useEffect(() => {
    if (queryPostId) {
      getPostById(queryPostId).then((found) => {
        if (found) {
          setCurrentPost(found);
          setTitle(found.title);
          setHtmlContent(found.content_html);
          const decomposed = decomposeHtml(found.content_html);
          setDecomposedDoc(decomposed);
          setComposeBodyContent(decomposed.bodyContent);
          originalSourceSnapshotRef.current = found.content_html;
          setStatusFeedback(`Loaded post: "${found.title}"`);
          const timer = setTimeout(() => setStatusFeedback(null), 3500);
          return () => clearTimeout(timer);
        }
      });
    }
  }, [queryPostId]);

  // Restore draft callback
  const handleRestoreDraft = useCallback((draft: LocalDraft) => {
    if (draft.title) setTitle(draft.title);
    if (draft.htmlContent) {
      setHtmlContent(draft.htmlContent);
      const decomposed = decomposeHtml(draft.htmlContent);
      setDecomposedDoc(decomposed);
      setComposeBodyContent(decomposed.bodyContent);
    }
    if (draft.originalSourceSnapshot) {
      originalSourceSnapshotRef.current = draft.originalSourceSnapshot;
    }
    if (draft.activeMode) setMode(draft.activeMode);
  }, []);

  // Scoped user identifier for local draft autosave (supports authenticated users & test harness)
  const effectiveUserId =
    user?.id ||
    (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true'
      ? 'test_student_uuid'
      : undefined);

  // Local draft autosave hook scoped to authenticated user ID
  const { saveStatus, lastSavedTime, clearDraft } = useLocalDraft({
    userId: effectiveUserId,
    title,
    htmlContent,
    activeMode: mode,
    originalSourceSnapshot: originalSourceSnapshotRef.current,
    preservedCss: decomposedDoc.extractedCss,
    onRestore: handleRestoreDraft,
  });

  // Switch between HTML View and Compose View with 100% markup and style preservation
  const handleModeChange = (newMode: EditorMode) => {
    if (newMode === mode) return;

    if (newMode === 'compose') {
      // Decompose current raw HTML from CodeMirror into shell/styles and body content
      const decomposed = decomposeHtml(htmlContent);
      setDecomposedDoc(decomposed);
      setComposeBodyContent(decomposed.bodyContent);

      // Record snapshot to guarantee byte-for-byte restoration if user does not edit
      originalSourceSnapshotRef.current = htmlContent;
      setIsComposeModified(false);

      const warnings = detectUnsupportedMarkup(htmlContent);
      setUnsupportedWarnings(warnings);
      setDismissWarning(false);
    } else if (newMode === 'html') {
      // If user did not modify content in Compose View, restore original source without reformatting
      if (!isComposeModified && originalSourceSnapshotRef.current) {
        setHtmlContent(originalSourceSnapshotRef.current);
      }
    }

    setMode(newMode);
  };

  // Content change in HTML View (CodeMirror)
  const handleHtmlSourceChange = (newHtml: string) => {
    setHtmlContent(newHtml);
    const decomposed = decomposeHtml(newHtml);
    setDecomposedDoc(decomposed);
    setComposeBodyContent(decomposed.bodyContent);
    setIsComposeModified(false);
  };

  // Content change in Compose View (TipTap visual editor)
  const handleComposeChange = (newBodyHtml: string) => {
    setIsComposeModified(true);
    setComposeBodyContent(newBodyHtml);

    // Reconstruct full HTML document embedding preserved shell, styles, and updated body
    const reconstructed = reconstructHtml(decomposedDoc, newBodyHtml);
    const formatted = formatHtmlBlocks(reconstructed);
    setHtmlContent(formatted);
  };

  // Import HTML file or pasted code
  const handleImportHtml = (importedHtml: string, extractedTitle?: string) => {
    setHtmlContent(importedHtml);
    originalSourceSnapshotRef.current = importedHtml;

    const decomposed = decomposeHtml(importedHtml);
    setDecomposedDoc(decomposed);
    setComposeBodyContent(decomposed.bodyContent);
    setIsComposeModified(false);

    if (extractedTitle) {
      setTitle(extractedTitle);
    }

    const warnings = detectUnsupportedMarkup(importedHtml);
    setUnsupportedWarnings(warnings);
    setDismissWarning(false);

    setStatusFeedback('HTML content successfully imported!');
    setTimeout(() => setStatusFeedback(null), 3500);
  };

  // Restore original unmodified HTML source
  const handleRestoreOriginal = () => {
    const original = originalSourceSnapshotRef.current || DEFAULT_SAMPLE_HTML;
    setHtmlContent(original);
    const decomposed = decomposeHtml(original);
    setDecomposedDoc(decomposed);
    setComposeBodyContent(decomposed.bodyContent);
    setIsComposeModified(false);

    setStatusFeedback('Original HTML source restored!');
    setTimeout(() => setStatusFeedback(null), 3500);
  };

  // Export current article as clean .html file
  const handleExportHtml = () => {
    try {
      let exportDoc: string;
      if (decomposedDoc.isFullHtmlDoc) {
        // Already a complete standalone HTML document
        exportDoc = htmlContent;
      } else {
        // Fragment: wrap with clean template preserving styles
        exportDoc = generateExportHtml(title, htmlContent, decomposedDoc.extractedCss);
      }

      const blob = new Blob([exportDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const filename = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'article'}.html`;

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setStatusFeedback(`Exported "${filename}" successfully!`);
      setTimeout(() => setStatusFeedback(null), 3500);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export HTML file.');
    }
  };

  // Clear draft
  const handleClearDraft = () => {
    clearDraft();
    setTitle('');
    setHtmlContent('<p></p>');
    setComposeBodyContent('<p></p>');
    setDecomposedDoc(decomposeHtml('<p></p>'));
    originalSourceSnapshotRef.current = '<p></p>';
    setIsComposeModified(false);
    setStatusFeedback('Local working draft cleared.');
    setTimeout(() => setStatusFeedback(null), 3000);
  };

  // Save current HTML layout as template (Module 5 Section 10)
  const handleSaveAsTemplateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveTemplateName.trim()) return;

    try {
      setIsSavingTemplate(true);
      const tagsArray = saveTemplateTags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const templateToSave = extractLayoutAsTemplate(
        htmlContent,
        saveTemplateName.trim(),
        saveTemplateCategory,
        saveTemplateDescription.trim() || `Custom layout extracted from "${title}"`,
        tagsArray
      );

      if (isAdmin && saveTemplateVisibility === 'global') {
        templateToSave.visibility = 'global';
      }

      await saveCustomTemplate(templateToSave, user?.id, isAdmin);
      setIsSaveTemplateModalOpen(false);
      setStatusFeedback(`Template "${saveTemplateName.trim()}" saved to your Library!`);
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      console.error('Failed to save template:', err);
      alert(err.message || 'Failed to save template.');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  // Module 6: Publishing Workflow Handlers
  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    setCurrentPost((prev) => ({
      ...prev,
      title: newTitle,
      slug: prev.slug || slugify(newTitle),
    }));
  };

  const getEffectiveAuthor = () => {
    const testId = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true'
      ? 'test_student_uuid'
      : 'f49368ee-0000-0000-0000-000000000000';
    return {
      id: user?.id || testId,
      email: user?.email || (testId === 'test_student_uuid' ? 'student@example.com' : 'shankking94@example.com'),
      fullName: user?.user_metadata?.full_name || (isAdmin ? 'Admin' : 'Student Author'),
    };
  };

  const handleSaveDraft = async () => {
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      const saved = await saveDraft(
        {
          ...currentPost,
          title,
          content_html: htmlContent,
          editor_type: 'html',
        },
        author.id,
        author
      );
      setCurrentPost(saved);
      setStatusFeedback('Draft saved successfully!');
      setTimeout(() => setStatusFeedback(null), 3500);
    } catch (err: any) {
      alert(`Failed to save draft: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handleSavePrivate = async () => {
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      const saved = await savePrivate(
        {
          ...currentPost,
          title,
          content_html: htmlContent,
          editor_type: 'html',
        },
        author.id,
        author
      );
      setCurrentPost(saved);
      setStatusFeedback('Post saved privately!');
      setTimeout(() => setStatusFeedback(null), 3500);
    } catch (err: any) {
      alert(`Failed to save private post: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handleSubmitForApproval = async (notes?: string) => {
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      let postToSubmit = currentPost;
      if (!postToSubmit.id) {
        postToSubmit = await saveDraft(
          {
            ...currentPost,
            title,
            content_html: htmlContent,
            editor_type: 'html',
          },
          author.id,
          author
        );
      } else {
        postToSubmit = await saveDraft(
          {
            ...currentPost,
            id: postToSubmit.id,
            title,
            content_html: htmlContent,
            editor_type: 'html',
          },
          author.id,
          author
        );
      }
      const submitted = await submitForApproval(postToSubmit.id!, author.email, notes);
      setCurrentPost(submitted);
      setStatusFeedback('Submitted for admin approval! Reviewers notified.');
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      alert(`Failed to submit for approval: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handlePublishNow = async (customDateUtc?: string) => {
    if (!isAdmin) {
      alert('Only administrators can publish articles live.');
      return;
    }
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      let targetPost = currentPost;
      if (!targetPost.id) {
        targetPost = await saveDraft(
          {
            ...currentPost,
            title,
            content_html: htmlContent,
            editor_type: 'html',
          },
          author.id,
          author
        );
      }
      const published = await approveAndPublish(
        targetPost.id!,
        author.id,
        author.email,
        customDateUtc
      );
      setCurrentPost(published);
      setStatusFeedback('Article published live to the platform!');
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      alert(`Failed to publish: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handleSchedule = async (scheduledDateUtc: string) => {
    if (!isAdmin) {
      alert('Only administrators can schedule articles.');
      return;
    }
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      let targetPost = currentPost;
      if (!targetPost.id) {
        targetPost = await saveDraft(
          {
            ...currentPost,
            title,
            content_html: htmlContent,
            editor_type: 'html',
          },
          author.id,
          author
        );
      }
      const scheduled = await approveAndSchedule(
        targetPost.id!,
        author.id,
        author.email,
        scheduledDateUtc
      );
      setCurrentPost(scheduled);
      setStatusFeedback('Article scheduled successfully!');
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      alert(`Failed to schedule article: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handleRevisionRestored = (restoredPost: PostRecord) => {
    setCurrentPost(restoredPost);
    setTitle(restoredPost.title);
    setHtmlContent(restoredPost.content_html);
    const decomposed = decomposeHtml(restoredPost.content_html);
    setDecomposedDoc(decomposed);
    setComposeBodyContent(decomposed.bodyContent);
    originalSourceSnapshotRef.current = restoredPost.content_html;
    setStatusFeedback('Revision restored successfully!');
    setTimeout(() => setStatusFeedback(null), 3500);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 py-6 px-4 sm:px-6 lg:px-8">
      {/* Toast Feedback */}
      {statusFeedback && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle className="w-4 h-4" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {/* Editor Header Bar */}
      <EditorHeader
        title={title}
        onTitleChange={handleTitleChange}
        mode={mode}
        onModeChange={handleModeChange}
        splitView={splitView}
        onToggleSplitView={() => setSplitView(!splitView)}
        onOpenFullPreview={() => setIsFullPreviewOpen(true)}
        onImportHtml={handleImportHtml}
        onExportHtml={handleExportHtml}
        onClearDraft={handleClearDraft}
        onRestoreOriginal={handleRestoreOriginal}
        canRestoreOriginal={isComposeModified || htmlContent !== originalSourceSnapshotRef.current}
        onSaveAsTemplate={() => {
          setSaveTemplateName(title || 'Custom Layout');
          setIsSaveTemplateModalOpen(true);
        }}
        onOpenPublishSettings={() => setIsPublishingPanelOpen(true)}
        postStatus={currentPost.status || 'draft'}
        rejectionReason={currentPost.rejection_reason}
        saveStatus={saveStatus}
        lastSavedTime={lastSavedTime}
      />

      {/* Unsupported HTML Warning Banner (when entering Compose View) */}
      {mode === 'compose' && unsupportedWarnings.length > 0 && !dismissWarning && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs space-y-2 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Source Markup Warning (Compose Mode)
            </span>
            <button
              type="button"
              onClick={() => setDismissWarning(true)}
              className="p-1 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="leading-relaxed">
            The HTML source contains complex elements that cannot be visually represented in Compose mode. Your raw markup remains untouched in <strong>&lt;HTML&gt; View</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-0.5">
            {unsupportedWarnings.map((warn, i) => (
              <li key={i}>{warn}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Workspace Area (Editor + Optional Split Preview) */}
      <div className={`grid gap-5 ${splitView ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
        {/* Active Editor Component */}
        <div className="min-h-[550px] flex flex-col">
          {mode === 'html' ? (
            <HtmlCodeEditor value={htmlContent} onChange={handleHtmlSourceChange} />
          ) : (
            <ComposeEditor
              content={composeBodyContent}
              extractedCss={decomposedDoc.extractedCss}
              onChange={handleComposeChange}
            />
          )}
        </div>

        {/* Live Split Preview (Side-by-Side on Desktop) */}
        {splitView && (
          <div className="hidden lg:flex flex-col min-h-[550px]">
            <EditorPreview
              title={title}
              htmlContent={htmlContent}
              extractedCss={decomposedDoc.extractedCss}
            />
          </div>
        )}
      </div>

      {/* Full-Screen Preview Modal */}
      {isFullPreviewOpen && (
        <div className="fixed inset-0 z-50 p-4 sm:p-8 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center">
          <div className="w-full max-w-5xl h-[90vh]">
            <EditorPreview
              title={title}
              htmlContent={htmlContent}
              extractedCss={decomposedDoc.extractedCss}
              isModal
              onClose={() => setIsFullPreviewOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Save Current Layout as Template Modal (Module 5 Section 10) */}
      {isSaveTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
                  <LayoutTemplate className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Save Layout as Custom Template
                  </h3>
                  <p className="text-xs text-slate-500">
                    Extracts block structure &amp; formatting without saving private body text.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveTemplateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAsTemplateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  required
                  value={saveTemplateName}
                  onChange={(e) => setSaveTemplateName(e.target.value)}
                  placeholder="e.g. Dynamic Programming Breakdown"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={saveTemplateCategory}
                    onChange={(e) => setSaveTemplateCategory(e.target.value as TemplateCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                  >
                    <option value="coding">Coding Solution</option>
                    <option value="tech">Technology Article</option>
                    <option value="notes">Theory &amp; Notes</option>
                    <option value="project">Project Idea</option>
                    <option value="tutorial">Step-by-Step Tutorial</option>
                    <option value="media">Image &amp; Text</option>
                    <option value="blog">Simple Blog</option>
                    <option value="qa">Q&amp;A Interview</option>
                    <option value="custom">Custom Layout</option>
                  </select>
                </div>

                {isAdmin ? (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Visibility (Admin)
                    </label>
                    <select
                      value={saveTemplateVisibility}
                      onChange={(e) => setSaveTemplateVisibility(e.target.value as 'private' | 'global')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                    >
                      <option value="private">Private (My Account Only)</option>
                      <option value="global">Global (All Students)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Visibility
                    </label>
                    <input
                      type="text"
                      disabled
                      value="Private to your account"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={saveTemplateDescription}
                  onChange={(e) => setSaveTemplateDescription(e.target.value)}
                  placeholder="Short description of this article layout..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={saveTemplateTags}
                  onChange={(e) => setSaveTemplateTags(e.target.value)}
                  placeholder="e.g. dsa, dynamic programming, java"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSaveTemplateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSavingTemplate}
                  leftIcon={<BookmarkPlus className="w-3.5 h-3.5" />}
                >
                  Save to Template Library
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Blogger-Style Publishing Settings Slide-over Panel (Module 6) */}
      <PublishingSettingsPanel
        isOpen={isPublishingPanelOpen}
        onClose={() => setIsPublishingPanelOpen(false)}
        post={{
          ...currentPost,
          title,
          content_html: htmlContent,
        }}
        onPostChange={(updates) => setCurrentPost((prev) => ({ ...prev, ...updates }))}
        onSaveDraft={handleSaveDraft}
        onSavePrivate={handleSavePrivate}
        onSubmitForApproval={handleSubmitForApproval}
        onPublishNow={handlePublishNow}
        onSchedule={handleSchedule}
        isAdmin={isAdmin}
        isSaving={isPublishSaving}
        currentPostId={currentPost.id}
        onRevisionRestored={handleRevisionRestored}
      />
    </div>
  );
};
