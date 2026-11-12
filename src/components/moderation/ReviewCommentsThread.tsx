// ============================================================================
// MODULE 9: Section-Based Review Comments Component
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState } from 'react';
import {
  MessageSquare,
  Send,
  Lock,
  CheckCircle2,
  Filter,
  ShieldCheck,
  Tag,
  AlertCircle,
} from 'lucide-react';
import { PostReviewComment } from '@/types/moderation';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { formatIstDisplay } from '@/services/postService';

interface ReviewCommentsThreadProps {
  comments: PostReviewComment[];
  currentUserId?: string;
  currentUserEmail?: string;
  currentUserRole?: string;
  isAdmin: boolean;
  onAddComment: (
    commentText: string,
    sectionReference: string,
    isAdminPrivate: boolean
  ) => Promise<void>;
  onToggleResolve?: (commentId: string, isResolved: boolean) => Promise<void>;
  readOnly?: boolean;
}

export const SECTION_OPTIONS = [
  'General Feedback',
  'Introduction & Title',
  'Theory & Explanation',
  'Source Code & Syntax',
  'Indentation & Formatting',
  'Time & Space Complexity',
  'Diagrams & Images',
  'Conclusion & Summary',
];

export const ReviewCommentsThread: React.FC<ReviewCommentsThreadProps> = ({
  comments,
  isAdmin,
  onAddComment,
  onToggleResolve,
  readOnly = false,
}) => {
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [targetSection, setTargetSection] = useState<string>('General Feedback');
  const [isAdminPrivate, setIsAdminPrivate] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter comments (students will never receive private notes from the service layer, but we double-check)
  const visibleComments = comments.filter((c) => {
    if (!isAdmin && c.is_admin_private) return false;
    if (selectedSection === 'all') return true;
    return c.section_reference === selectedSection;
  });

  const distinctSections = Array.from(new Set(comments.map((c) => c.section_reference || 'General Feedback')));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddComment(
        newCommentText.trim(),
        targetSection,
        isAdmin ? isAdminPrivate : false
      );
      setNewCommentText('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to post comment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden space-y-4">
      {/* Thread Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand/10 text-brand flex items-center justify-center font-bold">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <Heading as="h4" className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Review Feedback & Discussion
              <Badge variant="brand" size="sm">
                {visibleComments.length}
              </Badge>
            </Heading>
            <p className="text-[11px] text-slate-500">
              Section-anchored comments and editorial discussion
            </p>
          </div>
        </div>

        {/* Section Filter Dropdown */}
        {distinctSections.length > 1 && (
          <div className="flex items-center gap-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
            >
              <option value="all">All Sections ({comments.length})</option>
              {distinctSections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Comments List */}
      <div className="p-4 sm:p-5 space-y-3 max-h-[460px] overflow-y-auto">
        {visibleComments.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            <MessageSquare className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
            <p className="font-semibold">No comments posted yet.</p>
            <p className="text-slate-500">
              {isAdmin
                ? 'Add section feedback or private review notes below.'
                : 'Any reviewer feedback or suggestions will appear here.'}
            </p>
          </div>
        ) : (
          visibleComments.map((comment) => {
            const isAuthorAdmin = comment.author?.role === 'admin';
            return (
              <div
                key={comment.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  comment.is_admin_private
                    ? 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800/60'
                    : comment.is_resolved
                    ? 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-75'
                    : isAuthorAdmin
                    ? 'bg-orange-50/30 dark:bg-orange-950/10 border-orange-200 dark:border-orange-900/40'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                }`}
              >
                {/* Header row: Author, Role, Section, Timestamp */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                        isAuthorAdmin
                          ? 'bg-brand text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {(comment.author?.fullName || comment.author?.email || 'U')[0].toUpperCase()}
                    </div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {comment.author?.fullName || comment.author?.email}
                    </span>
                    {isAuthorAdmin && (
                      <Badge variant="brand" size="sm">
                        <ShieldCheck className="w-3 h-3 mr-0.5" />
                        Admin
                      </Badge>
                    )}
                    {comment.is_admin_private && (
                      <Badge variant="warning" size="sm">
                        <Lock className="w-3 h-3 mr-0.5 text-purple-600" />
                        Internal Note
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                    <Badge variant="neutral" size="sm">
                      <Tag className="w-2.5 h-2.5 mr-1 text-slate-400" />
                      {comment.section_reference || 'General'}
                    </Badge>
                    <span className="font-mono">{formatIstDisplay(comment.created_at)}</span>
                  </div>
                </div>

                {/* Comment Body */}
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap pl-8 font-sans">
                  {comment.comment_text}
                </p>

                {/* Resolution Footer for Admins */}
                {isAdmin && onToggleResolve && (
                  <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-end gap-2 pl-8">
                    <button
                      onClick={() => onToggleResolve(comment.id, !comment.is_resolved)}
                      className={`text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                        comment.is_resolved
                          ? 'text-slate-400 hover:text-slate-600'
                          : 'text-emerald-600 hover:text-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {comment.is_resolved ? 'Mark Unresolved' : 'Mark as Resolved'}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Comment Form */}
      {!readOnly && (
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
          {errorMsg && (
            <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 text-xs flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {/* Section Anchor Selector */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-400">Anchor to:</span>
              <select
                value={targetSection}
                onChange={(e) => setTargetSection(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-sans focus:ring-1 focus:ring-brand"
              >
                {SECTION_OPTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            {/* Admin Private Note Checkbox */}
            {isAdmin && (
              <label className="flex items-center gap-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 cursor-pointer ml-auto">
                <input
                  type="checkbox"
                  checked={isAdminPrivate}
                  onChange={(e) => setIsAdminPrivate(e.target.checked)}
                  className="w-3.5 h-3.5 rounded-sm text-purple-600 focus:ring-purple-500"
                />
                <Lock className="w-3 h-3" />
                <span>Internal Admin-only Note</span>
              </label>
            )}
          </div>

          <div className="flex gap-2">
            <textarea
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              placeholder={
                isAdmin
                  ? isAdminPrivate
                    ? 'Write internal moderator notes (visible only to admins)...'
                    : 'Add feedback or constructive instructions for the author...'
                  : 'Reply to reviewer feedback or explain updates made...'
              }
              rows={2}
              className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 placeholder-slate-400 font-sans focus:outline-hidden focus:ring-2 focus:ring-brand resize-none"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting || !newCommentText.trim()}
              className="self-end"
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              {submitting ? 'Posting...' : 'Post'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
