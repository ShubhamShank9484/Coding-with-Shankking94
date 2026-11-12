// ============================================================================
// MODULE 9: Advanced Admin Moderation & Content Review Types
// Coding with Shankking94 Educational Platform
// ============================================================================

export type ReviewStatus =
  | 'pending'
  | 'in_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected';

export type ReviewDecision =
  | 'approved'
  | 'changes_requested'
  | 'rejected'
  | 'in_review';

export interface ReviewerProfile {
  id: string;
  fullName: string | null;
  email: string;
  avatarUrl?: string | null;
  role?: string;
}

export interface PostReview {
  id: string;
  post_id: string;
  reviewer_id: string;
  review_status: ReviewStatus;
  revision_id?: string | null;
  decision?: ReviewDecision | null;
  general_feedback?: string | null;
  private_admin_notes?: string | null;
  created_at: string;
  updated_at: string;
  reviewer?: ReviewerProfile;
}

export interface PostReviewComment {
  id: string;
  review_id: string;
  post_id: string;
  revision_id?: string | null;
  author_id: string;
  comment_text: string;
  section_reference: string;
  is_admin_private: boolean;
  is_resolved: boolean;
  created_at: string;
  updated_at: string;
  author?: ReviewerProfile;
}

export type ChecklistCategory = 'article' | 'code' | 'image' | 'safety';

export interface ChecklistItem {
  id: string;
  review_id: string;
  checklist_key: string;
  checklist_label: string;
  category: ChecklistCategory;
  is_passed: boolean;
  reviewer_id?: string | null;
  updated_at: string;
}

export type ArticleReportReason =
  | 'incorrect_info'
  | 'broken_code'
  | 'broken_links'
  | 'spam'
  | 'copyright'
  | 'inappropriate'
  | 'other';

export type ArticleReportStatus =
  | 'pending'
  | 'under_review'
  | 'resolved'
  | 'dismissed';

export interface ArticleReport {
  id: string;
  post_id: string;
  reporter_id: string;
  reason: ArticleReportReason;
  description?: string | null;
  report_status: ArticleReportStatus;
  moderator_id?: string | null;
  moderation_note?: string | null;
  resolved_at?: string | null;
  created_at: string;
  reporter?: {
    id: string;
    fullName: string | null;
    email: string;
  };
  post?: {
    id: string;
    title: string;
    slug: string;
    status: string;
    author_id: string;
  };
}

export type NotificationType = 'moderation' | 'publishing' | 'system' | 'report';

export interface InAppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  post_id?: string | null;
  link_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ModerationStats {
  totalSubmissions: number;
  pendingReviews: number;
  inReview: number;
  changesRequested: number;
  approvedArticles: number;
  rejectedArticles: number;
  reportedArticles: number;
}

export type ModerationTab =
  | 'pending'
  | 'in_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'reported'
  | 'history';

export type StudentSubmissionTab =
  | 'all'
  | 'pending'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'published';

export interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  oldLineNumber?: number;
  newLineNumber?: number;
}

export interface RevisionComparisonResult {
  titleDiff: {
    oldTitle: string;
    newTitle: string;
    changed: boolean;
  };
  metadataDiff: {
    key: string;
    label: string;
    oldValue: string;
    newValue: string;
    changed: boolean;
  }[];
  contentLines: DiffLine[];
  additionsCount: number;
  deletionsCount: number;
  unchangedCount: number;
}
