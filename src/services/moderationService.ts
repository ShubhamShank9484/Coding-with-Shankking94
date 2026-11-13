// ============================================================================
// MODULE 9: Advanced Admin Moderation & Content Review Service
// Coding with Shankking94 Educational Platform
// ============================================================================

import {
  PostReview,
  PostReviewComment,
  ChecklistItem,
  ArticleReport,
  ArticleReportReason,
  InAppNotification,
  ModerationStats,
  ChecklistCategory,
} from '@/types/moderation';
import { PostRecord, PostRevision, ArticleActivityLog } from '@/types/post';
import { supabase, isSupabaseConfigured } from './supabase';
import {
  getPosts,
  getPostById,
  updatePost,
  getLocalRevisions,
  saveLocalRevision,
  saveLocalActivityLog,
  approveAndPublish,
} from './postService';

const LOCAL_STORAGE_REVIEWS_KEY = 'shankking94_post_reviews';
const LOCAL_STORAGE_COMMENTS_KEY = 'shankking94_review_comments';
const LOCAL_STORAGE_CHECKLIST_KEY = 'shankking94_review_checklists';
const LOCAL_STORAGE_REPORTS_KEY = 'shankking94_article_reports';
const LOCAL_STORAGE_NOTIFICATIONS_KEY = 'shankking94_in_app_notifications';

/**
 * Standard Default Quality Checklist Items
 */
export const DEFAULT_CHECKLIST_TEMPLATE: {
  key: string;
  label: string;
  category: ChecklistCategory;
}[] = [
  // Article Quality
  { key: 'article_title', label: 'Clear and meaningful title', category: 'article' },
  { key: 'article_intro', label: 'Comprehensive introduction & context', category: 'article' },
  { key: 'article_taxonomy', label: 'Accurate category & subcategory classification', category: 'article' },
  { key: 'article_explanation', label: 'Structured educational explanation', category: 'article' },
  { key: 'article_headings', label: 'Well-organized headings (H2, H3 hierarchy)', category: 'article' },
  { key: 'article_conclusion', label: 'Proper conclusion & key takeaways', category: 'article' },
  // Code Quality
  { key: 'code_language', label: 'Programming language explicitly declared', category: 'code' },
  { key: 'code_formatting', label: 'Code syntax valid & formatting correct', category: 'code' },
  { key: 'code_indentation', label: 'Indentation & line breaks preserved', category: 'code' },
  { key: 'code_explanation', label: 'Line-by-line or step-by-step code explanation', category: 'code' },
  { key: 'code_complexity', label: 'Time & Space complexity specified where applicable', category: 'code' },
  // Image Quality
  { key: 'image_cover', label: 'Valid featured cover image URL or appropriate placeholder', category: 'image' },
  { key: 'image_alt_text', label: 'Descriptive alt text for accessibility', category: 'image' },
  { key: 'image_responsive', label: 'Image formatting responsive across devices', category: 'image' },
  // Content Safety
  { key: 'safety_no_scripts', label: 'Zero executable scripts or malicious tags', category: 'safety' },
  { key: 'safety_no_spam', label: 'No commercial spam or unauthorized affiliate links', category: 'safety' },
];

const shouldUseSupabase = (): boolean => {
  if (!isSupabaseConfigured()) return false;
  if (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true') {
    return false;
  }
  return true;
};

const withTimeout = <T>(promise: PromiseLike<T>, ms: number = 2500): Promise<T> => {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Moderation query timed out')), ms)),
  ]);
};

// ============================================================================
// Local Storage Accessors
// ============================================================================

export const getLocalReviews = (): PostReview[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_REVIEWS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLocalReviews = (reviews: PostReview[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_REVIEWS_KEY, JSON.stringify(reviews));
  } catch {}
};

export const getLocalComments = (): PostReviewComment[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_COMMENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLocalComments = (comments: PostReviewComment[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_COMMENTS_KEY, JSON.stringify(comments));
  } catch {}
};

export const getLocalChecklist = (): ChecklistItem[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_CHECKLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLocalChecklist = (items: ChecklistItem[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_CHECKLIST_KEY, JSON.stringify(items));
  } catch {}
};

export const getLocalReports = (): ArticleReport[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_REPORTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLocalReports = (reports: ArticleReport[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_REPORTS_KEY, JSON.stringify(reports));
  } catch {}
};

export const getLocalNotifications = (): InAppNotification[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_NOTIFICATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLocalNotifications = (notifications: InAppNotification[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_NOTIFICATIONS_KEY, JSON.stringify(notifications));
  } catch {}
};

// ============================================================================
// 1. In-App Notifications Subsystem
// ============================================================================

export const createNotification = async (
  userId: string,
  title: string,
  message: string,
  type: InAppNotification['type'] = 'moderation',
  postId?: string,
  linkUrl?: string
): Promise<InAppNotification> => {
  const notif: InAppNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    user_id: userId,
    title,
    message,
    type,
    post_id: postId || null,
    link_url: linkUrl || null,
    is_read: false,
    created_at: new Date().toISOString(),
  };

  const local = getLocalNotifications();
  local.unshift(notif);
  saveLocalNotifications(local);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(supabase.from('in_app_notifications').insert(notif));
    } catch {
      // local fallback
    }
  }

  return notif;
};

export const getUserNotifications = async (userId: string): Promise<InAppNotification[]> => {
  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase
          .from('in_app_notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(50)
      );
      const { data, error } = response as any;
      if (!error && data) return data;
    } catch {}
  }

  return getLocalNotifications().filter((n) => n.user_id === userId);
};

export const markNotificationRead = async (notificationId: string): Promise<void> => {
  const local = getLocalNotifications().map((n) =>
    n.id === notificationId ? { ...n, is_read: true } : n
  );
  saveLocalNotifications(local);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(
        supabase
          .from('in_app_notifications')
          .update({ is_read: true })
          .eq('id', notificationId)
      );
    } catch {}
  }
};

export const markAllNotificationsRead = async (userId: string): Promise<void> => {
  const local = getLocalNotifications().map((n) =>
    n.user_id === userId ? { ...n, is_read: true } : n
  );
  saveLocalNotifications(local);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(
        supabase
          .from('in_app_notifications')
          .update({ is_read: true })
          .eq('user_id', userId)
      );
    } catch {}
  }
};

// ============================================================================
// 2. Moderation Statistics
// ============================================================================

export const getModerationStats = async (): Promise<ModerationStats> => {
  const postsResponse = await getPosts({ limit: 1000 });
  const posts = postsResponse.posts.filter((p) => !p.deleted_at && p.status !== 'trashed');

  const pendingReviews = posts.filter(
    (p) => p.status === 'pending_approval' && (!p.review_status || p.review_status === 'pending')
  ).length;

  const inReview = posts.filter(
    (p) => p.review_status === 'in_review'
  ).length;

  const changesRequested = posts.filter(
    (p) => p.status === 'changes_requested' || p.review_status === 'changes_requested'
  ).length;

  const approvedArticles = posts.filter(
    (p) => (p.review_status === 'approved' || p.approved_at) && p.status !== 'rejected'
  ).length;

  const rejectedArticles = posts.filter(
    (p) => p.status === 'rejected' || p.review_status === 'rejected'
  ).length;

  const reports = await getArticleReports();
  const reportedArticles = reports.filter(
    (r) => r.report_status === 'pending' || r.report_status === 'under_review'
  ).length;

  return {
    totalSubmissions: posts.length,
    pendingReviews,
    inReview,
    changesRequested,
    approvedArticles,
    rejectedArticles,
    reportedArticles,
  };
};

// ============================================================================
// 3. Review Records & Lifecycle Management
// ============================================================================

export const getOrCreatePostReview = async (
  postId: string,
  reviewerId: string,
  reviewerEmail?: string
): Promise<PostReview> => {
  const now = new Date().toISOString();

  // Check if existing review exists
  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase
          .from('post_reviews')
          .select('*, reviewer:profiles(id, full_name, email, avatar_url, role)')
          .eq('post_id', postId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      );
      const { data, error } = response as any;
      if (!error && data) {
        return {
          ...data,
          reviewer: data.reviewer
            ? {
                id: data.reviewer.id,
                fullName: data.reviewer.full_name,
                email: data.reviewer.email,
                avatarUrl: data.reviewer.avatar_url,
                role: data.reviewer.role,
              }
            : undefined,
        };
      }
    } catch {}
  }

  const localReviews = getLocalReviews();
  const existingLocal = localReviews.find((r) => r.post_id === postId);
  if (existingLocal) {
    return existingLocal;
  }

  // Create initial review record
  const newReview: PostReview = {
    id: `review-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    reviewer_id: reviewerId,
    review_status: 'pending',
    decision: null,
    general_feedback: null,
    private_admin_notes: null,
    created_at: now,
    updated_at: now,
    reviewer: {
      id: reviewerId,
      fullName: 'Reviewer',
      email: reviewerEmail || 'admin@example.com',
    },
  };

  localReviews.push(newReview);
  saveLocalReviews(localReviews);

  if (shouldUseSupabase()) {
    try {
      const { reviewer, ...dbPayload } = newReview;
      await withTimeout(supabase.from('post_reviews').insert(dbPayload));
    } catch {}
  }

  // Initialize checklist for new review
  await initReviewChecklist(newReview.id);

  return newReview;
};

export const startReview = async (
  postId: string,
  reviewerId: string,
  reviewerEmail: string
): Promise<PostReview> => {
  const review = await getOrCreatePostReview(postId, reviewerId, reviewerEmail);
  const now = new Date().toISOString();

  const updatedReview: PostReview = {
    ...review,
    reviewer_id: reviewerId,
    review_status: 'in_review',
    updated_at: now,
  };

  const local = getLocalReviews();
  const idx = local.findIndex((r) => r.id === review.id);
  if (idx !== -1) {
    local[idx] = updatedReview;
  } else {
    local.push(updatedReview);
  }
  saveLocalReviews(local);

  await updatePost(postId, { review_status: 'in_review' });

  if (shouldUseSupabase()) {
    try {
      const { reviewer, ...dbPayload } = updatedReview;
      await withTimeout(
        supabase.from('post_reviews').update(dbPayload).eq('id', review.id)
      );
    } catch {}
  }

  // Audit activity log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    user_id: reviewerId,
    action: 'review_started',
    notes: `Review initiated by administrator (${reviewerEmail}).`,
    created_at: now,
    user_email: reviewerEmail,
  };
  saveLocalActivityLog(log);

  return updatedReview;
};

// ============================================================================
// 4. Decision Actions: Approve, Request Changes, Reject, Resubmit
// ============================================================================

/**
 * Approves an article submission.
 * Preserves un-published state unless publishNow is true (integrates with Module 6).
 */
export const approveArticleSubmission = async (
  postId: string,
  reviewerId: string,
  reviewerEmail: string,
  approvalNotes?: string,
  publishNow: boolean = false
): Promise<{ post: PostRecord; review: PostReview }> => {
  const now = new Date().toISOString();
  const post = await getPostById(postId);
  if (!post) throw new Error('Post not found');

  const review = await getOrCreatePostReview(postId, reviewerId, reviewerEmail);

  const updatedReview: PostReview = {
    ...review,
    review_status: 'approved',
    decision: 'approved',
    general_feedback: approvalNotes || 'Article approved by editorial moderation.',
    updated_at: now,
  };

  // Update review locally and remotely
  const localReviews = getLocalReviews();
  const rIdx = localReviews.findIndex((r) => r.id === review.id);
  if (rIdx !== -1) localReviews[rIdx] = updatedReview;
  saveLocalReviews(localReviews);

  if (shouldUseSupabase()) {
    try {
      const { reviewer, ...dbPayload } = updatedReview;
      await withTimeout(
        supabase.from('post_reviews').update(dbPayload).eq('id', review.id)
      );
    } catch {}
  }

  let updatedPost: PostRecord;
  if (publishNow) {
    updatedPost = await approveAndPublish(postId, reviewerId, reviewerEmail);
    await updatePost(postId, { review_status: 'approved', latest_review_id: review.id });
  } else {
    // Approved but stays unpublished until Admin schedules or publishes via Module 6
    updatedPost = await updatePost(
      postId,
      {
        review_status: 'approved',
        approved_by: reviewerId,
        approved_at: now,
        rejection_reason: null,
        latest_review_id: review.id,
      },
      'Article approved by editorial moderation',
      reviewerEmail
    );
  }

  // Audit activity log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    user_id: reviewerId,
    action: 'approved',
    notes: approvalNotes || `Submission approved by admin (${reviewerEmail}). Ready for publication.`,
    created_at: now,
    user_email: reviewerEmail,
  };
  saveLocalActivityLog(log);

  // Notify student author
  if (post.author_id) {
    await createNotification(
      post.author_id,
      '🎉 Article Approved!',
      `Congratulations! Your article "${post.title}" has been approved by the editorial team.`,
      'moderation',
      postId,
      `/dashboard/submissions/${postId}`
    );
  }

  return { post: updatedPost, review: updatedReview };
};

/**
 * Requests changes on an article submission.
 * Requires meaningful feedback.
 */
export const requestChangesOnSubmission = async (
  postId: string,
  reviewerId: string,
  reviewerEmail: string,
  feedback: string,
  privateNotes?: string
): Promise<{ post: PostRecord; review: PostReview }> => {
  if (!feedback || feedback.trim().length < 5) {
    throw new Error('Meaningful review feedback is required when requesting changes.');
  }

  const now = new Date().toISOString();
  const post = await getPostById(postId);
  if (!post) throw new Error('Post not found');

  const review = await getOrCreatePostReview(postId, reviewerId, reviewerEmail);

  const updatedReview: PostReview = {
    ...review,
    review_status: 'changes_requested',
    decision: 'changes_requested',
    general_feedback: feedback.trim(),
    private_admin_notes: privateNotes ? privateNotes.trim() : review.private_admin_notes,
    updated_at: now,
  };

  const localReviews = getLocalReviews();
  const rIdx = localReviews.findIndex((r) => r.id === review.id);
  if (rIdx !== -1) localReviews[rIdx] = updatedReview;
  saveLocalReviews(localReviews);

  if (shouldUseSupabase()) {
    try {
      const { reviewer, ...dbPayload } = updatedReview;
      await withTimeout(
        supabase.from('post_reviews').update(dbPayload).eq('id', review.id)
      );
    } catch {}
  }

  // Update post status so student can edit
  const updatedPost = await updatePost(
    postId,
    {
      status: 'changes_requested',
      review_status: 'changes_requested',
      rejection_reason: feedback.trim(),
      latest_review_id: review.id,
    },
    `Changes requested: ${feedback.trim().substring(0, 80)}...`,
    reviewerEmail
  );

  // Activity Log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    user_id: reviewerId,
    action: 'changes_requested',
    notes: `Editorial changes requested: ${feedback.trim()}`,
    created_at: now,
    user_email: reviewerEmail,
  };
  saveLocalActivityLog(log);

  // Notify student
  if (post.author_id) {
    await createNotification(
      post.author_id,
      'Changes Requested on Your Article',
      `The editorial team requested adjustments for "${post.title}": ${feedback.trim().substring(0, 100)}...`,
      'moderation',
      postId,
      `/dashboard/submissions/${postId}`
    );
  }

  return { post: updatedPost, review: updatedReview };
};

/**
 * Rejects an article submission with a required mandatory reason.
 * Does not delete the post; keeps full history.
 */
export const rejectArticleSubmission = async (
  postId: string,
  reviewerId: string,
  reviewerEmail: string,
  reason: string,
  privateNotes?: string
): Promise<{ post: PostRecord; review: PostReview }> => {
  if (!reason || reason.trim().length < 5) {
    throw new Error('A detailed rejection reason is required.');
  }

  const now = new Date().toISOString();
  const post = await getPostById(postId);
  if (!post) throw new Error('Post not found');

  const review = await getOrCreatePostReview(postId, reviewerId, reviewerEmail);

  const updatedReview: PostReview = {
    ...review,
    review_status: 'rejected',
    decision: 'rejected',
    general_feedback: reason.trim(),
    private_admin_notes: privateNotes ? privateNotes.trim() : review.private_admin_notes,
    updated_at: now,
  };

  const localReviews = getLocalReviews();
  const rIdx = localReviews.findIndex((r) => r.id === review.id);
  if (rIdx !== -1) localReviews[rIdx] = updatedReview;
  saveLocalReviews(localReviews);

  if (shouldUseSupabase()) {
    try {
      const { reviewer, ...dbPayload } = updatedReview;
      await withTimeout(
        supabase.from('post_reviews').update(dbPayload).eq('id', review.id)
      );
    } catch {}
  }

  const updatedPost = await updatePost(
    postId,
    {
      status: 'rejected',
      review_status: 'rejected',
      rejection_reason: reason.trim(),
      latest_review_id: review.id,
    },
    `Rejected with reason: ${reason.trim()}`,
    reviewerEmail
  );

  // Activity Log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    user_id: reviewerId,
    action: 'rejected',
    notes: `Submission rejected: ${reason.trim()}`,
    created_at: now,
    user_email: reviewerEmail,
  };
  saveLocalActivityLog(log);

  // Notify student
  if (post.author_id) {
    await createNotification(
      post.author_id,
      'Article Submission Rejected',
      `Your article "${post.title}" was not approved: ${reason.trim()}`,
      'moderation',
      postId,
      `/dashboard/submissions/${postId}`
    );
  }

  return { post: updatedPost, review: updatedReview };
};

/**
 * Student resubmission after making requested changes.
 * Creates a new revision record, moves post to pending_approval / pending, clears rejection notes.
 */
export const resubmitStudentArticle = async (
  postId: string,
  studentId: string,
  studentEmail: string,
  resubmissionNotes?: string
): Promise<PostRecord> => {
  const post = await getPostById(postId);
  if (!post) throw new Error('Post not found');

  if (post.author_id !== studentId) {
    throw new Error('Permission Denied: You can only resubmit your own articles.');
  }

  const now = new Date().toISOString();

  // Create new revision record
  const prevRevisions = getLocalRevisions(postId);
  const nextRevNum = (prevRevisions[0]?.revision_number || 1) + 1;
  const newRevision: PostRevision = {
    id: `rev-${Date.now()}-${nextRevNum}`,
    post_id: postId,
    author_id: studentId,
    revision_number: nextRevNum,
    title: post.title,
    content_html: post.content_html,
    summary: resubmissionNotes || `Revision #${nextRevNum} submitted after addressing feedback.`,
    created_at: now,
  };
  saveLocalRevision(newRevision);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(supabase.from('post_revisions').insert(newRevision));
    } catch {}
  }

  // Update post status to pending_approval and review_status to pending
  const updatedPost = await updatePost(
    postId,
    {
      status: 'pending_approval',
      review_status: 'pending',
      rejection_reason: null,
    },
    resubmissionNotes || 'Student updated and resubmitted article for review',
    studentEmail
  );

  // Audit activity log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    user_id: studentId,
    action: 'submitted_for_approval',
    notes: resubmissionNotes || `Student resubmitted updated Revision #${nextRevNum} for editorial review.`,
    created_at: now,
    user_email: studentEmail,
  };
  saveLocalActivityLog(log);

  return updatedPost;
};

// ============================================================================
// 5. Section-Based & General Review Comments
// ============================================================================

export const getReviewComments = async (
  postId: string,
  includePrivate: boolean = false
): Promise<PostReviewComment[]> => {
  if (shouldUseSupabase()) {
    try {
      let query = supabase
        .from('post_review_comments')
        .select('*, author:profiles(id, full_name, email, avatar_url, role)')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (!includePrivate) {
        query = query.eq('is_admin_private', false);
      }

      const response = await withTimeout(query);
      const { data, error } = response as any;
      if (!error && data) {
        return data.map((c: any) => ({
          ...c,
          author: c.author
            ? {
                id: c.author.id,
                fullName: c.author.full_name,
                email: c.author.email,
                avatarUrl: c.author.avatar_url,
                role: c.author.role,
              }
            : undefined,
        }));
      }
    } catch {}
  }

  const allComments = getLocalComments().filter((c) => c.post_id === postId);
  if (includePrivate) return allComments;
  return allComments.filter((c) => !c.is_admin_private);
};

export const addReviewComment = async (
  postId: string,
  reviewId: string,
  authorId: string,
  authorEmail: string,
  commentText: string,
  sectionReference: string = 'General',
  isAdminPrivate: boolean = false,
  authorRole?: string
): Promise<PostReviewComment> => {
  if (!commentText || !commentText.trim()) {
    throw new Error('Comment text cannot be empty.');
  }

  const now = new Date().toISOString();
  const comment: PostReviewComment = {
    id: `comm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    review_id: reviewId,
    post_id: postId,
    author_id: authorId,
    comment_text: commentText.trim(),
    section_reference: sectionReference.trim() || 'General',
    is_admin_private: isAdminPrivate,
    is_resolved: false,
    created_at: now,
    updated_at: now,
    author: {
      id: authorId,
      fullName: authorEmail.split('@')[0],
      email: authorEmail,
      role: authorRole,
    },
  };

  const local = getLocalComments();
  local.push(comment);
  saveLocalComments(local);

  if (shouldUseSupabase()) {
    try {
      const { author, ...dbPayload } = comment;
      await withTimeout(supabase.from('post_review_comments').insert(dbPayload));
    } catch {}
  }

  // Audit activity log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    user_id: authorId,
    action: 'review_comment_added',
    notes: `Comment added on section [${sectionReference}]: "${commentText.trim().substring(0, 60)}..."`,
    created_at: now,
    user_email: authorEmail,
  };
  saveLocalActivityLog(log);

  return comment;
};

export const toggleCommentResolved = async (
  commentId: string,
  isResolved: boolean
): Promise<void> => {
  const local = getLocalComments().map((c) =>
    c.id === commentId ? { ...c, is_resolved: isResolved, updated_at: new Date().toISOString() } : c
  );
  saveLocalComments(local);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(
        supabase
          .from('post_review_comments')
          .update({ is_resolved: isResolved })
          .eq('id', commentId)
      );
    } catch {}
  }
};

// ============================================================================
// 6. Content Quality Checklist
// ============================================================================

export const initReviewChecklist = async (reviewId: string): Promise<ChecklistItem[]> => {
  const now = new Date().toISOString();
  const existingLocal = getLocalChecklist().filter((item) => item.review_id === reviewId);
  if (existingLocal.length > 0) return existingLocal;

  const defaultItems: ChecklistItem[] = DEFAULT_CHECKLIST_TEMPLATE.map((tpl) => ({
    id: `chk-${Date.now()}-${tpl.key}`,
    review_id: reviewId,
    checklist_key: tpl.key,
    checklist_label: tpl.label,
    category: tpl.category,
    is_passed: false,
    reviewer_id: null,
    updated_at: now,
  }));

  const local = getLocalChecklist();
  local.push(...defaultItems);
  saveLocalChecklist(local);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(supabase.from('post_review_checklist').insert(defaultItems));
    } catch {}
  }

  return defaultItems;
};

export const getReviewChecklist = async (reviewId: string): Promise<ChecklistItem[]> => {
  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase
          .from('post_review_checklist')
          .select('*')
          .eq('review_id', reviewId)
      );
      const { data, error } = response as any;
      if (!error && data && data.length > 0) return data;
    } catch {}
  }

  const items = getLocalChecklist().filter((c) => c.review_id === reviewId);
  if (items.length > 0) return items;

  return initReviewChecklist(reviewId);
};

export const toggleChecklistItem = async (
  reviewId: string,
  checklistKey: string,
  isPassed: boolean,
  reviewerId?: string
): Promise<void> => {
  const now = new Date().toISOString();
  const local = getLocalChecklist().map((item) => {
    if (item.review_id === reviewId && item.checklist_key === checklistKey) {
      return {
        ...item,
        is_passed: isPassed,
        reviewer_id: reviewerId || item.reviewer_id,
        updated_at: now,
      };
    }
    return item;
  });
  saveLocalChecklist(local);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(
        supabase
          .from('post_review_checklist')
          .update({ is_passed: isPassed, reviewer_id: reviewerId, updated_at: now })
          .match({ review_id: reviewId, checklist_key: checklistKey })
      );
    } catch {}
  }
};

// ============================================================================
// 7. Public Article Reporting Subsystem
// ============================================================================

export const getArticleReports = async (): Promise<ArticleReport[]> => {
  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase
          .from('article_reports')
          .select('*, reporter:profiles(id, full_name, email), post:posts(id, title, slug, status, author_id)')
          .order('created_at', { ascending: false })
      );
      const { data, error } = response as any;
      if (!error && data) {
        return data.map((r: any) => ({
          ...r,
          reporter: r.reporter
            ? {
                id: r.reporter.id,
                fullName: r.reporter.full_name,
                email: r.reporter.email,
              }
            : undefined,
          post: r.post
            ? {
                id: r.post.id,
                title: r.post.title,
                slug: r.post.slug,
                status: r.post.status,
                author_id: r.post.author_id,
              }
            : undefined,
        }));
      }
    } catch {}
  }

  return getLocalReports();
};

export const reportArticle = async (
  postId: string,
  reporterId: string,
  reason: ArticleReportReason,
  description?: string,
  reporterEmail?: string
): Promise<ArticleReport> => {
  const post = await getPostById(postId);
  if (!post) throw new Error('Target article does not exist.');

  // Prevent duplicate report from same user on active report
  const existingReports = await getArticleReports();
  const hasActive = existingReports.some(
    (r) =>
      r.post_id === postId &&
      r.reporter_id === reporterId &&
      (r.report_status === 'pending' || r.report_status === 'under_review')
  );

  if (hasActive) {
    throw new Error('You have already submitted an active report for this article. Our editorial moderators are reviewing it.');
  }

  const now = new Date().toISOString();
  const report: ArticleReport = {
    id: `rep-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    reporter_id: reporterId,
    reason,
    description: description ? description.trim() : null,
    report_status: 'pending',
    moderator_id: null,
    moderation_note: null,
    resolved_at: null,
    created_at: now,
    reporter: {
      id: reporterId,
      fullName: reporterEmail ? reporterEmail.split('@')[0] : 'Visitor',
      email: reporterEmail || 'visitor@example.com',
    },
    post: {
      id: post.id,
      title: post.title,
      slug: post.slug,
      status: post.status,
      author_id: post.author_id,
    },
  };

  const local = getLocalReports();
  local.unshift(report);
  saveLocalReports(local);

  if (shouldUseSupabase()) {
    try {
      const { reporter, post: p, ...dbPayload } = report;
      await withTimeout(supabase.from('article_reports').insert(dbPayload));
    } catch {}
  }

  // Audit activity log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: postId,
    user_id: reporterId,
    action: 'report_submitted',
    notes: `Public article reported for "${reason}": ${description || 'No extra notes'}`,
    created_at: now,
    user_email: reporterEmail,
  };
  saveLocalActivityLog(log);

  return report;
};

export const updateReportStatus = async (
  reportId: string,
  status: ArticleReport['report_status'],
  moderatorId: string,
  moderationNote?: string,
  moderatorEmail?: string
): Promise<ArticleReport> => {
  const now = new Date().toISOString();
  const reports = await getArticleReports();
  const report = reports.find((r) => r.id === reportId);
  if (!report) throw new Error('Report not found');

  const updated: ArticleReport = {
    ...report,
    report_status: status,
    moderator_id: moderatorId,
    moderation_note: moderationNote || report.moderation_note,
    resolved_at: status === 'resolved' || status === 'dismissed' ? now : report.resolved_at,
  };

  const local = getLocalReports();
  const idx = local.findIndex((r) => r.id === reportId);
  if (idx !== -1) local[idx] = updated;
  saveLocalReports(local);

  if (shouldUseSupabase()) {
    try {
      await withTimeout(
        supabase
          .from('article_reports')
          .update({
            report_status: status,
            moderator_id: moderatorId,
            moderation_note: moderationNote,
            resolved_at: updated.resolved_at,
          })
          .eq('id', reportId)
      );
    } catch {}
  }

  // Activity Log
  const log: ArticleActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    post_id: report.post_id,
    user_id: moderatorId,
    action: status === 'resolved' ? 'report_resolved' : 'report_dismissed',
    notes: `Report #${reportId} status updated to "${status}". Note: ${moderationNote || 'None'}`,
    created_at: now,
    user_email: moderatorEmail,
  };
  saveLocalActivityLog(log);

  return updated;
};
