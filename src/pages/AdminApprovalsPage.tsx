// ============================================================================
// MODULE 6: Admin Moderation & Approval Workflow (/admin/approvals)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Calendar,
  ArrowLeft,
  Tag,
  Folder,
  X,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Heading } from '@/components/common/Heading';
import { PostRecord } from '@/types/post';
import {
  getPosts,
  approveAndPublish,
  approveAndSchedule,
  rejectPost,
  formatIstDisplay,
  convertIstToUtc,
  convertUtcToIstInputString,
} from '@/services/postService';
import { useAuth } from '@/hooks/useAuth';

export const AdminApprovalsPage: React.FC = () => {
  const { user } = useAuth();
  const [pendingPosts, setPendingPosts] = useState<PostRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<string | null>(null);

  // Preview Modal
  const [previewPost, setPreviewPost] = useState<PostRecord | null>(null);
  const [previewMode, setPreviewMode] = useState<'rendered' | 'source'>('rendered');

  // Reject Modal
  const [rejectingPost, setRejectingPost] = useState<PostRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  // Schedule Modal
  const [schedulingPost, setSchedulingPost] = useState<PostRecord | null>(null);
  const [scheduleIstTime, setScheduleIstTime] = useState<string>('');

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const loadPending = async () => {
    setIsLoading(true);
    try {
      const response = await getPosts({ status: 'pending_approval', limit: 100 });
      setPendingPosts(response.posts);
    } catch (err: any) {
      console.error('Failed to load pending posts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  // Quick Approval & Publish
  const handleApprovePublish = async (post: PostRecord) => {
    const adminId = user?.id || 'admin_test_uuid';
    const adminEmail = user?.email || 'admin@example.com';
    try {
      await approveAndPublish(post.id, adminId, adminEmail);
      showToast(`Approved & published "${post.title}" live!`);
      loadPending();
      if (previewPost?.id === post.id) setPreviewPost(null);
    } catch (err: any) {
      alert(`Approval failed: ${err.message}`);
    }
  };

  // Schedule Approval
  const handleOpenSchedule = (post: PostRecord) => {
    setSchedulingPost(post);
    setScheduleIstTime(convertUtcToIstInputString());
  };

  const handleConfirmSchedule = async () => {
    if (!schedulingPost) return;
    const adminId = user?.id || 'admin_test_uuid';
    const adminEmail = user?.email || 'admin@example.com';
    const utcTime = convertIstToUtc(scheduleIstTime);
    if (!utcTime) {
      alert('Please choose a valid date and time in IST.');
      return;
    }
    if (new Date(utcTime).getTime() <= Date.now()) {
      alert('Scheduled time must be in the future. For immediate publication, click "Publish Now".');
      return;
    }

    try {
      await approveAndSchedule(
        schedulingPost.id,
        adminId,
        adminEmail,
        utcTime
      );
      showToast(`Approved & scheduled "${schedulingPost.title}" for ${formatIstDisplay(utcTime)}.`);
      setSchedulingPost(null);
      loadPending();
      if (previewPost?.id === schedulingPost.id) setPreviewPost(null);
    } catch (err: any) {
      alert(`Scheduling failed: ${err.message}`);
    }
  };

  // Reject with Mandatory Reason
  const handleOpenReject = (post: PostRecord) => {
    setRejectingPost(post);
    setRejectionReason('');
    setRejectionError(null);
  };

  const handleConfirmReject = async () => {
    if (!rejectingPost) return;
    const adminId = user?.id || 'admin_test_uuid';
    const adminEmail = user?.email || 'admin@example.com';
    if (!rejectionReason.trim()) {
      setRejectionError('A rejection reason is required so the student author understands what to revise.');
      return;
    }

    try {
      await rejectPost(
        rejectingPost.id,
        adminId,
        adminEmail,
        rejectionReason.trim()
      );
      showToast(`Rejected "${rejectingPost.title}". Author has received reviewer notes.`);
      setRejectingPost(null);
      loadPending();
      if (previewPost?.id === rejectingPost.id) setPreviewPost(null);
    } catch (err: any) {
      setRejectionError(err.message || 'Failed to submit rejection.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 py-6 px-4 sm:px-6 lg:px-8">
      {/* Toast */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link to="/admin/posts" className="text-xs text-brand hover:underline flex items-center gap-1 font-semibold">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Posts</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <Badge variant="warning" size="md">
              <Clock className="w-3.5 h-3.5" />
              <span>Moderation Queue ({pendingPosts.length} Pending)</span>
            </Badge>
          </div>

          <Heading as="h1" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Article Review &amp; Moderation
          </Heading>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Review student-submitted articles for accuracy, formatting, code quality, and styling before approving them for live publication or scheduling.
          </p>
        </div>

        <Link to="/admin/posts">
          <Button variant="outline" size="sm">
            All Content
          </Button>
        </Link>
      </div>

      {/* Pending Submissions List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            Checking moderation queue...
          </div>
        ) : pendingPosts.length === 0 ? (
          <div className="p-12 text-center space-y-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Queue is Clear!
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No pending student submissions waiting for review at this time. All submitted articles have been moderated.
              </p>
            </div>
            <Link to="/admin/posts">
              <Button variant="outline" size="sm">
                Return to Content Management
              </Button>
            </Link>
          </div>
        ) : (
          pendingPosts.map((post) => (
            <Card
              key={post.id}
              variant="default"
              className="p-5 sm:p-6 border-amber-200 dark:border-amber-900/40 bg-white dark:bg-slate-900 shadow-xs space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                {/* Left Details */}
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="warning" size="sm">
                      <Clock className="w-3 h-3 mr-1" />
                      Pending Approval
                    </Badge>
                    <span className="text-[11px] font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      /{post.slug}
                    </span>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                      {post.editor_type} editor
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {post.title}
                  </h2>

                  {post.excerpt && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {post.excerpt}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                    <div className="flex items-center gap-1">
                      <Folder className="w-3.5 h-3.5 text-brand" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {post.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                      <span>{post.tags.join(', ') || 'No tags'}</span>
                    </div>

                    <div className="flex items-center gap-1 font-mono text-[11px]">
                      <span>Submitted: </span>
                      <strong className="text-slate-700 dark:text-slate-300">
                        {formatIstDisplay(post.updated_at)}
                      </strong>
                    </div>
                  </div>

                  {/* Author Information */}
                  <div className="pt-2 flex items-center gap-2 text-xs">
                    <span className="text-slate-400">Author:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {post.author?.fullName || 'Student'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      ({post.author?.email})
                    </span>
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap lg:flex-col items-stretch gap-2 shrink-0 lg:w-48">
                  {/* Full Preview */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPreviewPost(post);
                      setPreviewMode('rendered');
                    }}
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                    className="justify-center"
                  >
                    Review Content
                  </Button>

                  {/* Approve & Publish Immediately */}
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleApprovePublish(post)}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    className="justify-center font-bold shadow-brand"
                  >
                    Approve &amp; Publish
                  </Button>

                  {/* Approve & Schedule */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenSchedule(post)}
                    leftIcon={<Calendar className="w-3.5 h-3.5 text-brand" />}
                    className="justify-center border-brand text-brand hover:bg-brand/10"
                  >
                    Approve &amp; Schedule
                  </Button>

                  {/* Reject with Reason */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenReject(post)}
                    leftIcon={<XCircle className="w-3.5 h-3.5 text-red-500" />}
                    className="justify-center text-red-600 border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    Reject with Feedback
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Full Content Preview Modal */}
      {previewPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-xs">
          <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/40">
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Moderation Preview
                </span>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-1">
                  {previewPost.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex p-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs">
                  <button
                    onClick={() => setPreviewMode('rendered')}
                    className={`px-2.5 py-1 rounded font-bold transition-all ${
                      previewMode === 'rendered' ? 'bg-white dark:bg-slate-900 text-brand shadow-xs' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Rendered
                  </button>
                  <button
                    onClick={() => setPreviewMode('source')}
                    className={`px-2.5 py-1 rounded font-bold transition-all ${
                      previewMode === 'source' ? 'bg-white dark:bg-slate-900 text-brand shadow-xs' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    &lt;HTML&gt; Source
                  </button>
                </div>

                <button
                  onClick={() => setPreviewPost(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 text-sm">
              {previewMode === 'rendered' ? (
                <div
                  className="prose prose-slate dark:prose-invert max-w-none preview-body"
                  dangerouslySetInnerHTML={{ __html: previewPost.content_html }}
                />
              ) : (
                <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                  {previewPost.content_html}
                </pre>
              )}
            </div>

            {/* Footer with Moderation Decision Buttons */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-500 font-mono">
                Author: {previewPost.author?.email}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenReject(previewPost)}
                  leftIcon={<XCircle className="w-3.5 h-3.5 text-red-500" />}
                  className="text-red-600 border-red-200"
                >
                  Reject
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenSchedule(previewPost)}
                  leftIcon={<Calendar className="w-3.5 h-3.5 text-brand" />}
                  className="border-brand text-brand"
                >
                  Schedule
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleApprovePublish(previewPost)}
                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  className="shadow-brand font-bold"
                >
                  Approve &amp; Publish
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-red-600 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-600" />
                Reject Submission with Feedback
              </span>
              <button
                onClick={() => setRejectingPost(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Article: <strong className="text-slate-900 dark:text-white">"{rejectingPost.title}"</strong> by <strong>{rejectingPost.author?.fullName || rejectingPost.author?.email}</strong>.
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Detailed Feedback &amp; Required Changes (Mandatory):
              </label>
              <textarea
                rows={4}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain clearly what requires correction (e.g. 'Please add the O(log N) complexity justification table and verify edge cases for empty arrays before resubmission')."
                className="w-full p-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              {rejectionError && (
                <p className="text-[11px] text-red-600 font-semibold">{rejectionError}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setRejectingPost(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmReject}
                leftIcon={<XCircle className="w-3.5 h-3.5" />}
              >
                Send Rejection Feedback
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {schedulingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand" />
                Approve &amp; Schedule Publication (IST)
              </span>
              <button
                onClick={() => setSchedulingPost(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Article: <strong className="text-slate-900 dark:text-white">{schedulingPost.title}</strong>
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Choose Scheduled Date &amp; Time in Asia/Kolkata (IST):
              </label>
              <input
                type="datetime-local"
                value={scheduleIstTime}
                onChange={(e) => setScheduleIstTime(e.target.value)}
                className="w-full p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <p className="text-[11px] text-slate-500">
                Will publish on: <strong>{formatIstDisplay(convertIstToUtc(scheduleIstTime))}</strong>
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setSchedulingPost(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleConfirmSchedule}>
                Approve &amp; Schedule
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
