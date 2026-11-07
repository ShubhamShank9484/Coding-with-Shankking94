import React, { useState, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLocalDraft } from '@/hooks/useLocalDraft';
import { EditorMode, LocalDraft } from '@/types';
import { EditorHeader } from '@/components/editor/EditorHeader';
import { HtmlCodeEditor } from '@/components/editor/HtmlCodeEditor';
import { ComposeEditor } from '@/components/editor/ComposeEditor';
import { EditorPreview } from '@/components/editor/EditorPreview';
import {
  decomposeHtml,
  reconstructHtml,
  formatHtmlBlocks,
  DecomposedDocument,
} from '@/utils/htmlDocumentParser';
import { detectUnsupportedMarkup, generateExportHtml } from '@/utils/sanitizeHtml';
import { AlertTriangle, X, CheckCircle } from 'lucide-react';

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
  const { user } = useAuth();

  const [title, setTitle] = useState('Binary Search in a Descending Sorted Array');
  const [htmlContent, setHtmlContent] = useState(DEFAULT_SAMPLE_HTML);
  const [mode, setMode] = useState<EditorMode>('compose');
  const [splitView, setSplitView] = useState(false);
  const [isFullPreviewOpen, setIsFullPreviewOpen] = useState(false);
  const [unsupportedWarnings, setUnsupportedWarnings] = useState<string[]>([]);
  const [dismissWarning, setDismissWarning] = useState(false);
  const [isComposeModified, setIsComposeModified] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Decomposed document structure separating shell & styles from editable body
  const [decomposedDoc, setDecomposedDoc] = useState<DecomposedDocument>(() =>
    decomposeHtml(DEFAULT_SAMPLE_HTML)
  );
  // Current editable body content passed to TipTap in Compose view
  const [composeBodyContent, setComposeBodyContent] = useState<string>(() =>
    decomposeHtml(DEFAULT_SAMPLE_HTML).bodyContent
  );

  // Snapshot of pristine original HTML before any edits, allowing byte-for-byte unmodified roundtrips
  const originalSourceSnapshotRef = useRef<string>(DEFAULT_SAMPLE_HTML);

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
        onTitleChange={setTitle}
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
    </div>
  );
};
