// ============================================================================
// MODULE 9: Complete Article Review Page (/admin/moderation/:postId)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  GitCompare,
  FileText,
  ShieldCheck,
  Folder,
  Eye,
  Send,
  Lock,
  ExternalLink,
  History,
  Edit3,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { PostRecord, PostRevision, ArticleActivityLog } from '@/types/post';
import {
  PostReview,
  PostReviewComment,
  ChecklistItem,
} from '@/types/moderation';
import {
  getPostById,
  getLocalRevisions,
  getLocalActivityLogs,
  saveLocalRevision,
  updatePost,
  formatIstDisplay,
} from '@/services/postService';
import {
  getOrCreatePostReview,
  startReview,
  approveArticleSubmission,
  requestChangesOnSubmission,
  rejectArticleSubmission,
  getReviewChecklist,
  toggleChecklistItem,
  getReviewComments,
  addReviewComment,
  toggleCommentResolved,
} from '@/services/moderationService';
import { useAuth } from '@/hooks/useAuth';
import { ArticleContentWithCompiler } from '@/components/article/ArticleContentWithCompiler';
import { RevisionDiffViewer } from '@/components/moderation/RevisionDiffViewer';
import { ReviewChecklistCard } from '@/components/moderation/ReviewChecklistCard';
import { ReviewCommentsThread } from '@/components/moderation/ReviewCommentsThread';

type ActiveReviewTab = 'article' | 'diff' | 'timeline';

export const AdminArticleReviewPage: React.FC = () => {
  const { postId } = useParams<{ postId: string }>();
  const { user } = useAuth();

  const effectiveUserId =
    user?.id ||
    (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true'
      ? 'admin_test_uuid'
      : 'admin_user');
  const effectiveUserEmail =
    user?.email ||
    (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true'
      ? 'admin@shankking94.com'
      : 'admin@shankking94.com');

  const [post, setPost] = useState<PostRecord | null>(null);
  const [revisions, setRevisions] = useState<PostRevision[]>([]);
  const [review, setReview] = useState<PostReview | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [comments, setComments] = useState<PostReviewComment[]>([]);
  const [activityLogs, setActivityLogs] = useState<ArticleActivityLog[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveReviewTab>('article');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<string | null>(null);

  // Modals for Decision Actions
  const [showApproveModal, setShowApproveModal] = useState<boolean>(false);
  const [approvalNotes, setApprovalNotes] = useState<string>('');
  const [publishImmediately, setPublishImmediately] = useState<boolean>(false);

  const [showChangesModal, setShowChangesModal] = useState<boolean>(false);
  const [changesFeedback, setChangesFeedback] = useState<string>('');
  const [changesPrivateNotes, setChangesPrivateNotes] = useState<string>('');

  const [showRejectModal, setShowRejectModal] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [rejectionPrivateNotes, setRejectionPrivateNotes] = useState<string>('');

  const [isSubmittingDecision, setIsSubmittingDecision] = useState<boolean>(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const loadAllReviewData = async () => {
    if (!postId) return;
    setIsLoading(true);
    try {
      const postData = await getPostById(postId);
      if (!postData) {
        setIsLoading(false);
        return;
      }
      setPost(postData);

      const adminId = effectiveUserId;
      const adminEmail = effectiveUserEmail;

      const [revs, revData, chkData, commsData, logsData] = await Promise.all([
        getLocalRevisions(postId),
        getOrCreatePostReview(postId, adminId, adminEmail),
        getOrCreatePostReview(postId, adminId, adminEmail).then((r) => getReviewChecklist(r.id)),
        getReviewComments(postId, true), // Admin includes private
        getLocalActivityLogs(postId),
      ]);

      setRevisions(revs);
      setReview(revData);
      setChecklist(chkData);
      setComments(commsData);
      setActivityLogs(logsData);
    } catch (err: any) {
      console.error('Failed to load review data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllReviewData();
  }, [postId]);

  // Start Review Handler
  const handleStartReview = async () => {
    if (!postId) return;
    try {
      const updatedRev = await startReview(postId, effectiveUserId, effectiveUserEmail);
      setReview(updatedRev);
      if (post) setPost({ ...post, review_status: 'in_review' });
      showToast('Review session started.');
    } catch (err: any) {
      alert(`Error starting review: ${err.message}`);
    }
  };

  // Approve Submission Handler
  const handleConfirmApprove = async () => {
    if (!postId) return;
    setIsSubmittingDecision(true);
    setDecisionError(null);
    try {
      const result = await approveArticleSubmission(
        postId,
        effectiveUserId,
        effectiveUserEmail,
        approvalNotes,
        publishImmediately
      );
      setPost(result.post);
      setReview(result.review);
      setShowApproveModal(false);
      showToast(
        publishImmediately
          ? `Article approved & published live!`
          : `Article approved! Saved ready for scheduled or manual release.`
      );
      loadAllReviewData();
    } catch (err: any) {
      setDecisionError(err.message || 'Approval failed.');
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  // Request Changes Handler
  const handleConfirmRequestChanges = async () => {
    if (!postId) return;
    if (!changesFeedback.trim()) {
      setDecisionError('Detailed feedback is required so the student knows what to revise.');
      return;
    }
    setIsSubmittingDecision(true);
    setDecisionError(null);
    try {
      const result = await requestChangesOnSubmission(
        postId,
        effectiveUserId,
        effectiveUserEmail,
        changesFeedback,
        changesPrivateNotes
      );
      setPost(result.post);
      setReview(result.review);
      setShowChangesModal(false);
      showToast('Changes requested. Student notified with instructions.');
      loadAllReviewData();
    } catch (err: any) {
      setDecisionError(err.message || 'Action failed.');
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  // Reject Submission Handler
  const handleConfirmReject = async () => {
    if (!postId) return;
    if (!rejectionReason.trim()) {
      setDecisionError('A clear rejection reason must be provided.');
      return;
    }
    setIsSubmittingDecision(true);
    setDecisionError(null);
    try {
      const result = await rejectArticleSubmission(
        postId,
        effectiveUserId,
        effectiveUserEmail,
        rejectionReason,
        rejectionPrivateNotes
      );
      setPost(result.post);
      setReview(result.review);
      setShowRejectModal(false);
      showToast('Submission rejected with reason recorded.');
      loadAllReviewData();
    } catch (err: any) {
      setDecisionError(err.message || 'Rejection failed.');
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  // Checklist Item Toggle Handler
  const handleToggleChecklist = async (key: string, isPassed: boolean) => {
    if (!review) return;
    await toggleChecklistItem(review.id, key, isPassed, effectiveUserId);
    setChecklist((prev) =>
      prev.map((item) => (item.checklist_key === key ? { ...item, is_passed: isPassed } : item))
    );
  };

  // Add Comment Handler
  const handleAddComment = async (
    text: string,
    section: string,
    isAdminPrivate: boolean
  ) => {
    if (!postId || !review) return;
    const newComm = await addReviewComment(
      postId,
      review.id,
      effectiveUserId,
      effectiveUserEmail,
      text,
      section,
      isAdminPrivate,
      'admin'
    );
    setComments((prev) => [...prev, newComm]);
    showToast('Feedback comment added.');
  };

  // Toggle Resolve Comment Handler
  const handleToggleResolve = async (commentId: string, isResolved: boolean) => {
    await toggleCommentResolved(commentId, isResolved);
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, is_resolved: isResolved } : c))
    );
  };

  // Restore Revision Handler
  const handleRestoreRevision = async (targetRev: PostRevision) => {
    if (!postId || !user) return;
    const now = new Date().toISOString();
    const nextRevNum = revisions.length + 1;

    // Create new snapshot
    const newRev: PostRevision = {
      id: `rev-${Date.now()}-${nextRevNum}`,
      post_id: postId,
      author_id: user.id,
      revision_number: nextRevNum,
      title: targetRev.title,
      content_html: targetRev.content_html,
      summary: `Restored from Revision #${targetRev.revision_number} by Admin (${user.email})`,
      created_at: now,
    };
    saveLocalRevision(newRev);

    const updated = await updatePost(
      postId,
      {
        title: targetRev.title,
        content_html: targetRev.content_html,
      },
      `Restored from Revision #${targetRev.revision_number}`
    );
    setPost(updated);
    showToast(`Restored Revision #${targetRev.revision_number} as new working revision.`);
    loadAllReviewData();
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-24 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-slate-500">Loading complete article review suite...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <Heading as="h2" className="text-xl font-bold">
          Article Not Found
        </Heading>
        <p className="text-xs text-slate-500">
          The requested submission does not exist or may have been permanently removed.
        </p>
        <Link to="/admin/moderation">
          <Button variant="primary" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Moderation Queue
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 py-6 px-4 sm:px-6 lg:px-8">
      {/* Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-slate-900 text-white text-xs shadow-xl flex items-center gap-2 border border-brand animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/admin/moderation">
            <Button size="sm" variant="outline" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Moderation Queue
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="sm">
              <Folder className="w-3 h-3 mr-1" />
              {post.category}
            </Badge>
            <Badge
              variant={
                post.status === 'published'
                  ? 'brand'
                  : post.status === 'pending_approval'
                  ? 'warning'
                  : post.status === 'changes_requested'
                  ? 'neutral'
                  : post.status === 'rejected'
                  ? 'danger'
                  : 'outline'
              }
              size="sm"
            >
              STATUS: {post.status.toUpperCase().replace('_', ' ')}
            </Badge>
            {review?.review_status && (
              <Badge
                variant={
                  review.review_status === 'approved'
                    ? 'success'
                    : review.review_status === 'rejected'
                    ? 'danger'
                    : review.review_status === 'changes_requested'
                    ? 'warning'
                    : 'outline'
                }
                size="sm"
              >
                REVIEW: {review.review_status.toUpperCase()}
              </Badge>
            )}
          </div>
        </div>

        {/* Quick External Preview */}
        <div className="flex items-center gap-2">
          <Link to={`/learn/${post.slug}?preview=true`}>
            <Button size="sm" variant="ghost" leftIcon={<ExternalLink className="w-3.5 h-3.5 text-brand" />}>
              Open Public Reader Preview
            </Button>
          </Link>
          {review?.review_status === 'pending' && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleStartReview}
              leftIcon={<Eye className="w-3.5 h-3.5 text-brand" />}
            >
              Mark In Review
            </Button>
          )}
        </div>
      </div>

      {/* Main Review Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Article Reading & Diff View (2 Columns) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Article Info Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-bold text-brand uppercase tracking-wider">
                Submission Title
              </span>
              <Heading as="h1" className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
                {post.title}
              </Heading>
              {post.excerpt && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-sans leading-relaxed">
                  {post.excerpt}
                </p>
              )}
            </div>

            {/* Author & Timestamps Metadata Bar */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Author</span>
                <strong className="text-slate-900 dark:text-white font-sans">
                  {post.author?.fullName || 'Student Author'}
                </strong>
                <span className="text-slate-400 block text-[11px]">{post.author?.email || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Submitted</span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {formatIstDisplay(post.created_at)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Last Updated</span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {formatIstDisplay(post.updated_at)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Revisions</span>
                <span className="font-mono text-[11px] text-brand font-bold">
                  {revisions.length} total versions
                </span>
              </div>
            </div>
          </div>

          {/* Navigation View Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('article')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                activeTab === 'article'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Article Content & Preview
            </button>
            <button
              onClick={() => setActiveTab('diff')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                activeTab === 'diff'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              Revision Diff Engine ({revisions.length})
            </button>
            <button
              onClick={() => setActiveTab('timeline')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                activeTab === 'timeline'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Audit Trail ({activityLogs.length})
            </button>
          </div>

          {/* Tab 1: Rendered Article Content */}
          {activeTab === 'article' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
              {/* Featured Cover Image if Available */}
              {post.featured_image_url && (
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm max-h-[360px]">
                  <img
                    src={post.featured_image_url}
                    alt={post.featured_image_alt || post.title}
                    className="w-full h-full object-cover"
                  />
                  {post.featured_image_caption && (
                    <div className="p-2 text-center text-xs text-slate-500 italic bg-slate-50 dark:bg-slate-900">
                      {post.featured_image_caption}
                    </div>
                  )}
                </div>
              )}

              {/* Preserves Blogger CSS Style Blocks & Custom Highlight Classes */}
              <ArticleContentWithCompiler
                contentHtml={post.content_html}
                articleTitle={post.title}
                defaultLanguage={post.category.toLowerCase().includes('java') ? 'java' : 'python'}
              />

              {/* SEO & Meta Inspection Card */}
              <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <Heading as="h4" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Search Engine & Metadata Inspection
                </Heading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">URL Slug</span>
                    <code className="text-brand font-mono text-[11px]">/learn/{post.slug}</code>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">SEO Title</span>
                    <span className="text-slate-700 dark:text-slate-300 font-sans">
                      {post.seo_title || post.title}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Meta Description</span>
                    <span className="text-slate-600 dark:text-slate-400 font-sans">
                      {post.seo_description || post.excerpt || 'Not set'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Revision Diff Engine */}
          {activeTab === 'diff' && (
            <RevisionDiffViewer
              post={post}
              revisions={revisions}
              onRestoreRevision={handleRestoreRevision}
            />
          )}

          {/* Tab 3: Audit Trail Timeline */}
          {activeTab === 'timeline' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <Heading as="h3" className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-brand" />
                Moderation & Lifecycle Activity Trail
              </Heading>

              <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-3 pl-5 space-y-6">
                {activityLogs.map((log) => (
                  <div key={log.id} className="relative group">
                    <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-brand ring-4 ring-white dark:ring-slate-900" />
                    <div className="text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white uppercase font-mono text-[11px]">
                          {log.action.replace(/_/g, ' ')}
                        </span>
                        <span className="text-slate-400 font-mono text-[10px]">
                          {formatIstDisplay(log.created_at)}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 mt-1 font-sans">
                        {log.notes || 'No extra notes'}
                      </p>
                      {log.user_email && (
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Actor: {log.user_email}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Moderation Controls & Review Tools (1 Column) */}
        <div className="space-y-6 lg:sticky lg:top-20">
          {/* Review Decision Action Card */}
          <div className="bg-white dark:bg-slate-900 border-2 border-brand/40 rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-brand" />
                Editorial Decision
              </span>
              <Badge variant="brand" size="sm">
                Admin Suite
              </Badge>
            </div>

            <p className="text-xs text-slate-500 font-sans leading-relaxed">
              Choose an action for this submission. Approving prepares the article for immediate or scheduled release.
            </p>

            <div className="grid grid-cols-1 gap-2 pt-1">
              {/* Approve Button */}
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setApprovalNotes('');
                  setPublishImmediately(false);
                  setShowApproveModal(true);
                }}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                className="justify-center"
              >
                Approve Article
              </Button>

              {/* Request Changes Button */}
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setChangesFeedback('');
                  setShowChangesModal(true);
                }}
                leftIcon={<Edit3 className="w-4 h-4 text-orange-500" />}
                className="justify-center text-orange-600 hover:text-orange-700"
              >
                Request Changes
              </Button>

              {/* Reject Button */}
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setRejectionReason('');
                  setShowRejectModal(true);
                }}
                leftIcon={<XCircle className="w-4 h-4 text-red-500" />}
                className="justify-center text-red-600 hover:text-red-700"
              >
                Reject Submission
              </Button>
            </div>
          </div>

          {/* Quality Checklist */}
          <ReviewChecklistCard
            items={checklist}
            onToggleItem={handleToggleChecklist}
          />

          {/* Section Review Comments & Student Discussion */}
          <ReviewCommentsThread
            comments={comments}
            currentUserId={user?.id}
            currentUserEmail={user?.email}
            isAdmin={true}
            onAddComment={handleAddComment}
            onToggleResolve={handleToggleResolve}
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. APPROVE MODAL */}
      {/* ========================================================================= */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
                  Approve Article Submission
                </Heading>
                <p className="text-xs text-slate-500">
                  Confirm approval for "{post.title}"
                </p>
              </div>
            </div>

            {decisionError && (
              <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 text-xs">
                {decisionError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Optional Approval Notes / Reviewer Comments:
              </label>
              <textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder="Well-structured article, excellent code explanation..."
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 resize-none font-sans"
              />
            </div>

            {/* Module 6 Publishing Control Choice */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="mt-0.5 text-brand rounded-sm"
              />
              <div>
                <span className="font-semibold text-slate-900 dark:text-white block">
                  Publish Immediately Live
                </span>
                <span className="text-[11px] text-slate-500 font-sans">
                  If unchecked, the article is approved but kept unpublished so you can schedule or publish it manually from Module 6 controls.
                </span>
              </div>
            </label>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowApproveModal(false)}
                disabled={isSubmittingDecision}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmApprove}
                disabled={isSubmittingDecision}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              >
                {isSubmittingDecision ? 'Approving...' : 'Confirm Approval'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. REQUEST CHANGES MODAL */}
      {/* ========================================================================= */}
      {showChangesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                <Edit3 className="w-6 h-6" />
              </div>
              <div>
                <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
                  Request Editorial Changes
                </Heading>
                <p className="text-xs text-slate-500">
                  Provide constructive instructions for the author to correct
                </p>
              </div>
            </div>

            {decisionError && (
              <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 text-xs">
                {decisionError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Actionable Feedback for Student (Mandatory):
              </label>
              <textarea
                value={changesFeedback}
                onChange={(e) => setChangesFeedback(e.target.value)}
                placeholder="Please explain the time complexity in the binary search algorithm, fix the broken image URL, and format code indentation..."
                rows={4}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 resize-none font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Private Admin Moderation Notes (Internal Only):
              </label>
              <textarea
                value={changesPrivateNotes}
                onChange={(e) => setChangesPrivateNotes(e.target.value)}
                placeholder="Internal notes for fellow moderators (not visible to student)..."
                rows={2}
                className="w-full px-3 py-2 text-xs rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 resize-none font-sans"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowChangesModal(false)}
                disabled={isSubmittingDecision}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmRequestChanges}
                disabled={isSubmittingDecision}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                {isSubmittingDecision ? 'Submitting...' : 'Submit Change Request'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. REJECT MODAL */}
      {/* ========================================================================= */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                <XCircle className="w-6 h-6" />
              </div>
              <div>
                <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
                  Reject Article Submission
                </Heading>
                <p className="text-xs text-slate-500">
                  Rejection requires a documented educational reason
                </p>
              </div>
            </div>

            {decisionError && (
              <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 text-xs">
                {decisionError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Rejection Reason (Visible to Author):
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Submission contains uncredited content or violates guidelines..."
                rows={4}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 resize-none font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Private Admin Notes (Internal Only):
              </label>
              <textarea
                value={rejectionPrivateNotes}
                onChange={(e) => setRejectionPrivateNotes(e.target.value)}
                placeholder="Internal archival notes..."
                rows={2}
                className="w-full px-3 py-2 text-xs rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 resize-none font-sans"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowRejectModal(false)}
                disabled={isSubmittingDecision}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmReject}
                disabled={isSubmittingDecision}
                leftIcon={<XCircle className="w-3.5 h-3.5" />}
              >
                {isSubmittingDecision ? 'Rejecting...' : 'Confirm Rejection'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
