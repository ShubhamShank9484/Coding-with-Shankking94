// ============================================================================
// MODULE 9: Revision Diff Viewer Component
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useMemo } from 'react';
import {
  GitCompare,
  CheckCircle2,
  RotateCcw,
  Maximize2,
  Minimize2,
  Columns,
  List,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { PostRevision, PostRecord } from '@/types/post';
import { compareRevisions, stripHtmlTags } from '@/utils/diffUtils';
import { formatIstDisplay } from '@/services/postService';

interface RevisionDiffViewerProps {
  post: PostRecord;
  revisions: PostRevision[];
  onRestoreRevision?: (revision: PostRevision) => Promise<void>;
  readOnly?: boolean;
}

export const RevisionDiffViewer: React.FC<RevisionDiffViewerProps> = ({
  post,
  revisions,
  onRestoreRevision,
  readOnly = false,
}) => {
  // Available versions: Current Post (id: 'current') + all stored revisions
  const allVersions = useMemo(() => {
    const list: { id: string; label: string; date: string; content_html: string; title: string }[] = [
      {
        id: 'current',
        label: `Current Working Version (${post.status.toUpperCase()})`,
        date: post.updated_at || post.created_at,
        content_html: post.content_html,
        title: post.title,
      },
    ];
    revisions.forEach((r) => {
      list.push({
        id: r.id,
        label: `Revision #${r.revision_number} (${r.summary || 'Snapshot'})`,
        date: r.created_at,
        content_html: r.content_html,
        title: r.title,
      });
    });
    return list;
  }, [post, revisions]);

  const [revAId, setRevAId] = useState<string>(
    revisions.length > 0 ? revisions[revisions.length - 1].id : 'current'
  );
  const [revBId, setRevBId] = useState<string>('current');
  const [viewMode, setViewMode] = useState<'unified' | 'split'>('unified');
  const [diffType, setDiffType] = useState<'source' | 'text'>('source');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [restoring, setRestoring] = useState<boolean>(false);

  const versionA = useMemo(() => allVersions.find((v) => v.id === revAId) || allVersions[0], [allVersions, revAId]);
  const versionB = useMemo(() => allVersions.find((v) => v.id === revBId) || allVersions[allVersions.length - 1] || allVersions[0], [allVersions, revBId]);

  const comparison = useMemo(() => {
    const textA = diffType === 'text' ? stripHtmlTags(versionA.content_html) : versionA.content_html;
    const textB = diffType === 'text' ? stripHtmlTags(versionB.content_html) : versionB.content_html;

    return compareRevisions(
      { title: versionA.title, content_html: textA },
      { title: versionB.title, content_html: textB },
      post
    );
  }, [versionA, versionB, diffType, post]);

  const handleRestore = async (revId: string) => {
    if (revId === 'current') return;
    const targetRev = revisions.find((r) => r.id === revId);
    if (!targetRev || !onRestoreRevision) return;

    if (
      window.confirm(
        `Are you sure you want to restore Revision #${targetRev.revision_number} ("${targetRev.title}")? This will create a new revision snapshot.`
      )
    ) {
      setRestoring(true);
      try {
        await onRestoreRevision(targetRev);
      } finally {
        setRestoring(false);
      }
    }
  };

  return (
    <div
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-all duration-200 ${
        isFullscreen ? 'fixed inset-4 z-50 shadow-2xl flex flex-col' : 'space-y-4'
      }`}
    >
      {/* Header & Controls Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand/10 text-brand flex items-center justify-center font-bold">
            <GitCompare className="w-5 h-5" />
          </div>
          <div>
            <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Revision Comparison Engine
              <Badge variant="outline" size="sm">
                LCS Line Diff
              </Badge>
            </Heading>
            <p className="text-xs text-slate-500">
              Inspect additions, removals, and code changes between submissions
            </p>
          </div>
        </div>

        {/* View mode & Diff Type toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Diff Format (Source / Clean Text) */}
          <div className="flex items-center bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => setDiffType('source')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                diffType === 'source'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Raw Source
            </button>
            <button
              onClick={() => setDiffType('text')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                diffType === 'text'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Clean Text
            </button>
          </div>

          {/* Unified / Split toggle */}
          <div className="flex items-center bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => setViewMode('unified')}
              className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1 transition-all ${
                viewMode === 'unified'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Unified
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1 transition-all ${
                viewMode === 'split'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Side-by-Side
            </button>
          </div>

          {/* Fullscreen toggle */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsFullscreen(!isFullscreen)}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Version Pickers Strip */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/30">
        {/* Version A (Base) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center justify-between">
            <span>Base Version (Original / Previous)</span>
            <span className="text-[11px] text-slate-400 font-normal">
              {formatIstDisplay(versionA.date)}
            </span>
          </label>
          <select
            value={revAId}
            onChange={(e) => setRevAId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-sans focus:outline-hidden focus:ring-2 focus:ring-brand"
          >
            {allVersions.map((v) => (
              <option key={`a-${v.id}`} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        {/* Version B (Comparison) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              Target Version (Updated / Current)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 font-normal">
                {formatIstDisplay(versionB.date)}
              </span>
              {!readOnly && onRestoreRevision && versionB.id !== 'current' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRestore(versionB.id)}
                  disabled={restoring}
                  leftIcon={<RotateCcw className="w-3 h-3 text-brand" />}
                >
                  {restoring ? 'Restoring...' : 'Restore This Version'}
                </Button>
              )}
            </div>
          </div>
          <select
            value={revBId}
            onChange={(e) => setRevBId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-sans focus:outline-hidden focus:ring-2 focus:ring-brand"
          >
            {allVersions.map((v) => (
              <option key={`b-${v.id}`} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Diff Metrics Banner */}
      <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Diff Summary:
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold flex items-center gap-1">
            +{comparison.additionsCount} additions
          </span>
          <span className="text-red-600 dark:text-red-400 font-mono font-bold flex items-center gap-1">
            -{comparison.deletionsCount} deletions
          </span>
          <span className="text-slate-500 font-mono">
            {comparison.unchangedCount} unchanged lines
          </span>
        </div>

        {comparison.titleDiff.changed && (
          <div className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
            <span>Title modified:</span>
            <span className="line-through text-slate-400">"{comparison.titleDiff.oldTitle}"</span>
            <span>→</span>
            <strong className="text-slate-900 dark:text-white">"{comparison.titleDiff.newTitle}"</strong>
          </div>
        )}
      </div>

      {/* Main Diff Content Container */}
      <div className={`overflow-auto font-mono text-xs ${isFullscreen ? 'flex-1' : 'max-h-[560px]'}`}>
        {comparison.contentLines.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2" />
            <p className="font-sans font-semibold">The two selected revisions are identical.</p>
            <p className="text-xs text-slate-500 font-sans">No text or code differences detected.</p>
          </div>
        ) : viewMode === 'unified' ? (
          /* Unified Line-by-Line Diff */
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {comparison.contentLines.map((line, idx) => {
              const isAdd = line.type === 'added';
              const isRem = line.type === 'removed';
              return (
                <div
                  key={idx}
                  className={`flex items-start transition-colors ${
                    isAdd
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : isRem
                      ? 'bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {/* Line Number columns */}
                  <div className="w-12 py-1 px-2 select-none text-right font-mono text-[11px] text-slate-400 border-r border-slate-200 dark:border-slate-800 shrink-0">
                    {line.oldLineNumber || ''}
                  </div>
                  <div className="w-12 py-1 px-2 select-none text-right font-mono text-[11px] text-slate-400 border-r border-slate-200 dark:border-slate-800 shrink-0">
                    {line.newLineNumber || ''}
                  </div>
                  {/* Diff Symbol */}
                  <div className="w-6 py-1 text-center font-bold select-none shrink-0">
                    {isAdd ? '+' : isRem ? '-' : ' '}
                  </div>
                  {/* Line Content (Preserving Whitespace & Indentation) */}
                  <div className="py-1 px-3 whitespace-pre-wrap break-all flex-1">
                    {line.content || ' '}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Side-by-Side Split Diff */
          <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-800">
            {/* Left Side: Version A (Old) */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <div className="p-2 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 sticky top-0 z-10">
                Base: {versionA.label}
              </div>
              {comparison.contentLines
                .filter((l) => l.type === 'removed' || l.type === 'unchanged')
                .map((line, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start ${
                      line.type === 'removed'
                        ? 'bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="w-10 py-1 px-1.5 select-none text-right text-[10px] text-slate-400 shrink-0">
                      {line.oldLineNumber}
                    </div>
                    <div className="py-1 px-2 whitespace-pre-wrap break-all flex-1">
                      {line.content || ' '}
                    </div>
                  </div>
                ))}
            </div>

            {/* Right Side: Version B (New) */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <div className="p-2 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 sticky top-0 z-10">
                Target: {versionB.label}
              </div>
              {comparison.contentLines
                .filter((l) => l.type === 'added' || l.type === 'unchanged')
                .map((line, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start ${
                      line.type === 'added'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="w-10 py-1 px-1.5 select-none text-right text-[10px] text-slate-400 shrink-0">
                      {line.newLineNumber}
                    </div>
                    <div className="py-1 px-2 whitespace-pre-wrap break-all flex-1">
                      {line.content || ' '}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
