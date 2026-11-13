// ============================================================================
// MODULE 9: Student Submission Dashboard (/dashboard/submissions)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Edit3,
  Send,
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { PostRecord } from '@/types/post';
import {
  StudentSubmissionTab,
  PostReview,
  PostReviewComment,
  ChecklistItem,
} from '@/types/moderation';
import {
  getPosts,
  getPostById,
  formatIstDisplay,
} from '@/services/postService';
import {
  getOrCreatePostReview,
  getReviewComments,
  getReviewChecklist,
  addReviewComment,
  resubmitStudentArticle,
} from '@/services/moderationService';
import { useAuth } from '@/hooks/useAuth';
import { ReviewCommentsThread } from '@/components/moderation/ReviewCommentsThread';
import { ReviewChecklistCard } from '@/components/moderation/ReviewChecklistCard';
import { ArticleContentWithCompiler } from '@/components/article/ArticleContentWithCompiler';

export const StudentSubmissionsDashboardPage: React.FC = () => {
  const { postId } = useParams<{ postId?: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const storedProfileId = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_profile')
    ? (() => {
        try {
          return JSON.parse(localStorage.getItem('shankking94_test_profile') || '{}').id;
        } catch {
          return null;
        }
      })()
    : null;

  const effectiveStudentId =
    user?.id ||
    storedProfileId ||
    (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true'
      ? 'student_test_uuid'
      : 'guest_student');

  const initialTab = (searchParams.get('tab') as StudentSubmissionTab) || 'all';
  const [activeTab, setActiveTab] = useState<StudentSubmissionTab>(initialTab);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as StudentSubmissionTab;
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<string | null>(null);

  // Selected Submission Detail View
  const [selectedPost, setSelectedPost] = useState<PostRecord | null>(null);
  const [selectedReview, setSelectedReview] = useState<PostReview | null>(null);
  const [selectedComments, setSelectedComments] = useState<PostReviewComment[]>([]);
  const [selectedChecklist, setSelectedChecklist] = useState<ChecklistItem[]>([]);

  // Resubmit Modal
  const [showResubmitModal, setShowResubmitModal] = useState<boolean>(false);
  const [resubmissionNotes, setResubmissionNotes] = useState<string>('');
  const [isResubmitting, setIsResubmitting] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const loadSubmissions = async () => {
    setIsLoading(true);
    try {
      const response = await getPosts({
        authorId: effectiveStudentId,
        limit: 100,
      });
      setPosts(response.posts.filter((p) => !p.deleted_at && p.status !== 'trashed'));
    } catch (err: any) {
      console.error('Failed to load student submissions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, [effectiveStudentId]);

  // Load detail if postId is in URL or selected
  const loadPostDetail = async (targetId: string) => {
    try {
      const p = await getPostById(targetId);
      if (!p || p.author_id !== effectiveStudentId) {
        setSelectedPost(null);
        return;
      }
      setSelectedPost(p);

      const [rData, commsData] = await Promise.all([
        getOrCreatePostReview(targetId, user?.id || 'admin_id'),
        getReviewComments(targetId, false), // Student strictly excludes private notes
      ]);
      const chkData = await getReviewChecklist(rData.id);

      setSelectedReview(rData);
      setSelectedComments(commsData);
      setSelectedChecklist(chkData);
    } catch (err: any) {
      console.error('Failed to load submission details:', err);
    }
  };

  useEffect(() => {
    if (postId) {
      loadPostDetail(postId);
    } else {
      setSelectedPost(null);
    }
  }, [postId]);

  // Status statistics for Student
  const stats = useMemo(() => {
    const counts = {
      all: posts.length,
      pending: 0,
      changes_requested: 0,
      approved: 0,
      rejected: 0,
      published: 0,
    };
    posts.forEach((p) => {
      if (p.status === 'published') counts.published++;
      else if (p.status === 'changes_requested' || p.review_status === 'changes_requested') counts.changes_requested++;
      else if (p.status === 'rejected' || p.review_status === 'rejected') counts.rejected++;
      else if (p.review_status === 'approved' || p.approved_at) counts.approved++;
      else if (p.status === 'pending_approval') counts.pending++;
    });
    return counts;
  }, [posts]);

  // Filtered posts based on active tab
  const filteredPosts = useMemo(() => {
    if (activeTab === 'all') return posts;
    if (activeTab === 'pending') {
      return posts.filter(
        (p) => p.status === 'pending_approval' && (!p.review_status || p.review_status === 'pending')
      );
    }
    if (activeTab === 'changes_requested') {
      return posts.filter(
        (p) => p.status === 'changes_requested' || p.review_status === 'changes_requested'
      );
    }
    if (activeTab === 'approved') {
      return posts.filter(
        (p) => (p.review_status === 'approved' || p.approved_at) && p.status !== 'published'
      );
    }
    if (activeTab === 'rejected') {
      return posts.filter((p) => p.status === 'rejected' || p.review_status === 'rejected');
    }
    if (activeTab === 'published') {
      return posts.filter((p) => p.status === 'published');
    }
    return posts;
  }, [posts, activeTab]);

  // Resubmit Handler
  const handleConfirmResubmit = async () => {
    if (!selectedPost) return;
    setIsResubmitting(true);
    try {
      await resubmitStudentArticle(
        selectedPost.id,
        effectiveStudentId,
        user?.email || 'scholar@student.com',
        resubmissionNotes
      );
      showToast('Article successfully resubmitted for admin approval!');
      setShowResubmitModal(false);
      setResubmissionNotes('');
      loadSubmissions();
      loadPostDetail(selectedPost.id);
    } catch (err: any) {
      alert(`Resubmission failed: ${err.message}`);
    } finally {
      setIsResubmitting(false);
    }
  };

  // Student Reply to Comment Handler
  const handleStudentReply = async (text: string, section: string) => {
    if (!selectedPost || !selectedReview) return;
    const newComm = await addReviewComment(
      selectedPost.id,
      selectedReview.id,
      effectiveStudentId,
      user?.email || 'scholar@student.com',
      text,
      section,
      false, // Student can never post private admin notes
      'student'
    );
    setSelectedComments((prev) => [...prev, newComm]);
    showToast('Your response has been sent to the review team.');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 py-6 px-4 sm:px-6 lg:px-8">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-slate-900 text-white text-xs shadow-xl flex items-center gap-2 border border-brand animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-brand/10 via-amber-500/5 to-transparent border border-brand/20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="md">
              <FileText className="w-3.5 h-3.5 mr-1" />
              Student Submissions Hub
            </Badge>
            <span className="text-xs text-slate-500 font-mono">
              Role: STUDENT
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/editor/templates">
              <Button size="sm" variant="primary" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                Write New Article
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              onClick={loadSubmissions}
              disabled={isLoading}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>
        </div>

        <Heading as="h1" className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          My Article Submissions & Editorial Feedback
        </Heading>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
          Track your educational articles submitted to Coding with Shankking94. Read reviewer feedback, respond to suggestions, make corrections, and resubmit updated revisions for publication.
        </p>
      </div>

      {/* Detailed Submission View if Post is Selected */}
      {selectedPost ? (
        <div className="space-y-6 animate-in fade-in">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setSelectedPost(null);
                navigate('/dashboard/submissions');
              }}
              className="text-xs font-semibold text-brand flex items-center gap-1.5 hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Submissions List
            </button>

            <div className="flex items-center gap-2">
              <Badge
                variant={
                  selectedPost.status === 'published'
                    ? 'brand'
                    : selectedPost.review_status === 'approved' || selectedPost.approved_at
                    ? 'success'
                    : selectedPost.status === 'pending_approval'
                    ? 'warning'
                    : selectedPost.status === 'changes_requested'
                    ? 'neutral'
                    : selectedPost.status === 'rejected'
                    ? 'danger'
                    : 'outline'
                }
                size="md"
              >
                {selectedPost.status === 'published'
                  ? 'STATUS: PUBLISHED'
                  : selectedPost.review_status === 'approved' || selectedPost.approved_at
                  ? 'REVIEW: APPROVED (QUEUED FOR RELEASE)'
                  : `STATUS: ${selectedPost.status.toUpperCase().replace('_', ' ')}`}
              </Badge>
            </div>
          </div>

          {/* Rejection / Changes Requested Alert Banner */}
          {(selectedPost.status === 'changes_requested' || selectedPost.status === 'rejected') && (
            <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800 space-y-3">
              <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>
                  {selectedPost.status === 'changes_requested'
                    ? 'Editorial Changes Requested by Moderator'
                    : 'Submission Rejected with Reason'}
                </span>
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed font-sans pl-7">
                {selectedPost.rejection_reason ||
                  selectedReview?.general_feedback ||
                  'Please address the review comments below before resubmitting.'}
              </p>
              <div className="pt-2 pl-7 flex flex-wrap items-center gap-3">
                <Link
                  to={
                    selectedPost.editor_type === 'form'
                      ? `/editor/form?id=${selectedPost.id}`
                      : `/editor/html?id=${selectedPost.id}`
                  }
                >
                  <Button size="sm" variant="primary" leftIcon={<Edit3 className="w-3.5 h-3.5" />}>
                    Edit in {selectedPost.editor_type === 'form' ? 'Form Editor' : 'HTML Editor'}
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowResubmitModal(true)}
                  leftIcon={<Send className="w-3.5 h-3.5 text-brand" />}
                >
                  Resubmit for Approval
                </Button>
              </div>
            </div>
          )}

          {/* Approved & Published Notice */}
          {selectedPost.status === 'published' && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>This article is approved and published live in the Learning Hub!</span>
              </div>
              <Link to={`/learn/${selectedPost.slug}`}>
                <Button size="sm" variant="outline" leftIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                  View Live Article
                </Button>
              </Link>
            </div>
          )}

          {/* Approved & Unpublished Notice */}
          {(selectedPost.review_status === 'approved' || selectedPost.approved_at) &&
            selectedPost.status !== 'published' && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>Editorial Review Passed:</strong> This article is approved and queued for publication by the administrator. It remains non-public until released or scheduled.
                  </span>
                </div>
              </div>
          )}

          {/* Grid Layout: Submitted Content Preview + Review Comments Thread */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left: Article Preview */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand" size="sm">
                    {selectedPost.category}
                  </Badge>
                  {selectedPost.subcategory && (
                    <Badge variant="neutral" size="sm">
                      {selectedPost.subcategory}
                    </Badge>
                  )}
                  <span className="text-xs text-slate-400 font-mono">
                    Submitted: {formatIstDisplay(selectedPost.created_at)}
                  </span>
                </div>

                <Heading as="h2" className="text-2xl font-bold text-slate-900 dark:text-white">
                  {selectedPost.title}
                </Heading>

                {selectedPost.excerpt && (
                  <p className="text-xs text-slate-500 font-sans leading-relaxed">
                    {selectedPost.excerpt}
                  </p>
                )}

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <ArticleContentWithCompiler
                    contentHtml={selectedPost.content_html}
                    articleTitle={selectedPost.title}
                    defaultLanguage={
                      selectedPost.category.toLowerCase().includes('java') ? 'java' : 'python'
                    }
                  />
                </div>
              </div>
            </div>

            {/* Right: Feedback & Discussion */}
            <div className="space-y-6">
              {/* Quality Checklist Inspection */}
              <ReviewChecklistCard
                items={selectedChecklist}
                readOnly={true}
              />

              {/* Comments & Discussion */}
              <ReviewCommentsThread
                comments={selectedComments}
                currentUserId={user?.id}
                currentUserEmail={user?.email}
                isAdmin={false}
                onAddComment={handleStudentReply}
              />
            </div>
          </div>
        </div>
      ) : (
        /* Submissions List View */
        <div className="space-y-4">
          {/* Status Tabs Strip */}
          <div className="border-b border-slate-200 dark:border-slate-800 flex overflow-x-auto gap-2 text-xs font-semibold">
            {[
              { key: 'all', label: 'All Submissions', count: stats.all },
              { key: 'pending', label: 'Pending Review', count: stats.pending },
              { key: 'changes_requested', label: 'Changes Requested', count: stats.changes_requested },
              { key: 'approved', label: 'Approved', count: stats.approved },
              { key: 'rejected', label: 'Rejected', count: stats.rejected },
              { key: 'published', label: 'Published', count: stats.published },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as StudentSubmissionTab)}
                className={`pb-3 px-3.5 flex items-center gap-1.5 border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab.key
                    ? 'border-brand text-brand font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    activeTab === tab.key
                      ? 'bg-brand/10 text-brand'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Cards List */}
          {filteredPosts.length === 0 ? (
            <div className="py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <FileText className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="font-bold text-sm text-slate-700 dark:text-slate-300">
                No submissions in "{activeTab.replace('_', ' ')}"
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Ready to contribute knowledge? Choose a ready-made template and write an article today.
              </p>
              <Link to="/editor/templates">
                <Button size="sm" variant="primary" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                  Start an Article
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand/40 transition-all space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1 min-w-[260px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="brand" size="sm">
                          {post.category}
                        </Badge>
                        {post.subcategory && (
                          <Badge variant="neutral" size="sm">
                            {post.subcategory}
                          </Badge>
                        )}
                        <Badge
                          variant={
                            post.status === 'published'
                              ? 'brand'
                              : post.review_status === 'approved' || post.approved_at
                              ? 'success'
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
                          {post.status === 'published'
                            ? 'PUBLISHED'
                            : post.review_status === 'approved' || post.approved_at
                            ? 'APPROVED'
                            : post.status.toUpperCase().replace('_', ' ')}
                        </Badge>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white hover:text-brand transition-colors">
                        <Link to={`/dashboard/submissions/${post.id}`}>
                          {post.title}
                        </Link>
                      </h3>

                      {post.rejection_reason && (
                        <div className="text-xs p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-900/60 font-sans">
                          <strong>Moderator Note:</strong> {post.rejection_reason}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-start">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setSelectedPost(post);
                          navigate(`/dashboard/submissions/${post.id}`);
                        }}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        View Review
                      </Button>

                      {(post.status === 'changes_requested' || post.status === 'rejected') && (
                        <Link
                          to={
                            post.editor_type === 'form'
                              ? `/editor/form?id=${post.id}`
                              : `/editor/html?id=${post.id}`
                          }
                        >
                          <Button size="sm" variant="outline" leftIcon={<Edit3 className="w-3.5 h-3.5 text-brand" />}>
                            Edit
                          </Button>
                        </Link>
                      )}

                      {post.status === 'published' && (
                        <Link to={`/learn/${post.slug}`}>
                          <Button size="sm" variant="ghost" leftIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                            Live
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 font-sans">
                    <span className="font-mono text-[11px]">
                      Submitted: {formatIstDisplay(post.created_at)}
                    </span>
                    <span className="font-mono text-[11px]">
                      Last Activity: {formatIstDisplay(post.updated_at)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Resubmission Modal */}
      {showResubmitModal && selectedPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
                  Resubmit Article for Approval
                </Heading>
                <p className="text-xs text-slate-500">
                  Notify editors that you have addressed feedback
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Summary of Corrections / Resubmission Notes (Optional):
              </label>
              <textarea
                value={resubmissionNotes}
                onChange={(e) => setResubmissionNotes(e.target.value)}
                placeholder="Explained the time complexity in section 3, corrected code indentation, and updated diagram alt text..."
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 resize-none font-sans"
              />
            </div>

            <p className="text-[11px] text-slate-500">
              Resubmitting creates a new revision snapshot and moves your article into the pending moderation queue.
            </p>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowResubmitModal(false)}
                disabled={isResubmitting}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmResubmit}
                disabled={isResubmitting}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                {isResubmitting ? 'Submitting...' : 'Confirm Resubmission'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
