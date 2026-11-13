// ============================================================================
// MODULE 6: Post & Publishing Workflow Types
// Coding with Shankking94 Educational Platform
// ============================================================================

export type PostStatus =
  | 'draft'
  | 'private'
  | 'pending_approval'
  | 'changes_requested'
  | 'rejected'
  | 'scheduled'
  | 'published'
  | 'trashed';

export type PostEditorType = 'html' | 'form';

export interface PostAuthor {
  id: string;
  fullName: string | null;
  email: string;
  avatarUrl?: string | null;
}

export interface PostRecord {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  content_html: string;
  excerpt?: string | null;
  category: string;
  subcategory?: string | null;
  category_id?: string | null;
  subcategory_id?: string | null;
  tags: string[];
  featured_image_url?: string | null;
  featured_image_alt?: string | null;
  featured_image_caption?: string | null;
  status: PostStatus;
  editor_type: PostEditorType;
  form_data?: Record<string, any> | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_canonical_url?: string | null;
  og_image_url?: string | null;
  published_at?: string | null;
  scheduled_at?: string | null;
  rejection_reason?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  review_status?: 'pending' | 'in_review' | 'changes_requested' | 'approved' | 'rejected' | null;
  latest_review_id?: string | null;
  view_count: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  author?: PostAuthor;
}

export interface PostRevision {
  id: string;
  post_id: string;
  author_id: string;
  revision_number: number;
  title: string;
  content_html: string;
  summary?: string | null;
  created_at: string;
}

export interface ArticleActivityLog {
  id: string;
  post_id?: string | null;
  user_id?: string | null;
  action:
    | 'created'
    | 'updated'
    | 'draft_saved'
    | 'private_saved'
    | 'submitted_for_approval'
    | 'approved'
    | 'rejected'
    | 'scheduled'
    | 'published'
    | 'unpublished'
    | 'trashed'
    | 'restored'
    | 'auto_published'
    | 'revision_restored'
    | 'review_started'
    | 'changes_requested'
    | 'review_comment_added'
    | 'report_submitted'
    | 'report_resolved'
    | 'report_dismissed'
    | 'deleted_permanently';
  notes?: string | null;
  created_at: string;
  user_email?: string;
}

export interface PublishingSettings {
  status: PostStatus;
  slug: string;
  category: string;
  subcategory?: string;
  tags: string[];
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  featuredImageCaption?: string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  ogImageUrl?: string;
  // Timezone-aware date fields (Asia/Kolkata IST)
  publishTiming: 'now' | 'custom' | 'scheduled';
  scheduledAtIST?: string; // "YYYY-MM-DDTHH:mm" format in IST
  customPublishedAtIST?: string; // "YYYY-MM-DDTHH:mm" format in IST
}

export interface PostFilterOptions {
  status?: PostStatus | 'all';
  category?: string;
  categorySlug?: string;
  subcategory?: string;
  subcategorySlug?: string;
  categoryId?: string;
  subcategoryId?: string;
  authorId?: string;
  tag?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: 'created_at' | 'updated_at' | 'published_at' | 'scheduled_at' | 'view_count' | 'title';
  sortOrder?: 'asc' | 'desc';
  onlyPublished?: boolean;
}

export interface PostListResponse {
  posts: PostRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
