// ============================================================================
// MODULE 6: Public Article Display Page (/learn/:slug)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Calendar,
  Eye,
  Folder,
  ArrowLeft,
  Share2,
  Edit3,
  ShieldCheck,
  AlertTriangle,
  Flag,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { PostRecord } from '@/types/post';
import { getPostBySlug, getPosts, formatIstDisplay } from '@/services/postService';
import { useAuth } from '@/hooks/useAuth';
import { Breadcrumbs } from '@/components/learn/Breadcrumbs';
import { ArticleContentWithCompiler } from '@/components/article/ArticleContentWithCompiler';
import { ReportArticleModal } from '@/components/article/ReportArticleModal';

export const PublicArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { user, isAdmin } = useAuth();

  const isPreviewRequested = searchParams.get('preview') === 'true';

  const [post, setPost] = useState<PostRecord | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<PostRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    setNotFound(false);

    const allowPreview = isPreviewRequested || isAdmin;

    getPostBySlug(slug, allowPreview)
      .then((data) => {
        if (!data) {
          setNotFound(true);
        } else {
          setPost(data);
          // Load related posts from the same category
          getPosts({ category: data.category, limit: 4 }).then((res) => {
            setRelatedPosts(res.posts.filter((p) => p.id !== data.id && p.status === 'published'));
          });
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setIsLoading(false));
  }, [slug, isPreviewRequested, isAdmin]);

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  const isAuthorOrAdmin = Boolean(
    isAdmin || (user && post && user.id === post.author_id)
  );

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-slate-500">Loading educational article...</p>
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <Heading as="h1" className="text-2xl font-bold text-slate-900 dark:text-white">
          Article Not Found or Unpublished
        </Heading>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          The requested article either does not exist, is currently awaiting administrator review, or has not reached its scheduled publication time.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link to="/">
            <Button variant="primary" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back to Home
            </Button>
          </Link>
          {user && (
            <Link to="/dashboard/my-posts">
              <Button variant="outline" size="sm">
                Check My Submissions
              </Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Author / Admin Preview Alert */}
      {post.status !== 'published' && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              <strong>Draft / Moderation Preview Mode:</strong> This article has status{' '}
              <strong className="uppercase">"{post.status}"</strong> and is not publicly visible to regular guests.
            </span>
          </div>
          {isAuthorOrAdmin && (
            <Link to={post.editor_type === 'form' ? `/editor/form?id=${post.id}` : `/editor/html?id=${post.id}`}>
              <Button size="sm" variant="outline" leftIcon={<Edit3 className="w-3.5 h-3.5 text-brand" />}>
                Edit in Editor
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Navigation & Category Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
        <Breadcrumbs
          items={[
            { label: 'Learn', href: '/learn' },
            {
              label: post.category,
              href: `/learn/categories/${post.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`,
            },
            ...(post.subcategory
              ? [
                  {
                    label: post.subcategory,
                    href: `/learn/categories/${post.category
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/(^-|-$)/g, '')}/${post.subcategory
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/(^-|-$)/g, '')}`,
                  },
                ]
              : []),
          ]}
        />

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {isAuthorOrAdmin && (
            <Link
              to={post.editor_type === 'form' ? `/editor/form?id=${post.id}` : `/editor/html?id=${post.id}`}
            >
              <Button variant="outline" size="sm" leftIcon={<Edit3 className="w-3.5 h-3.5 text-brand" />}>
                Edit Article
              </Button>
            </Link>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={handleShare}
            leftIcon={<Share2 className="w-3.5 h-3.5" />}
          >
            {copiedLink ? 'Link Copied!' : 'Share'}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowReportModal(true)}
            leftIcon={<Flag className="w-3.5 h-3.5 text-rose-500" />}
            className="text-slate-500 hover:text-rose-600"
          >
            Report
          </Button>
        </div>
      </div>

      {/* Article Header */}
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/learn/categories/${post.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`}
            className="hover:opacity-90 transition-opacity"
          >
            <Badge variant="brand" size="md">
              <Folder className="w-3 h-3 mr-1" />
              {post.category}
            </Badge>
          </Link>
          {post.subcategory && (
            <Badge variant="neutral" size="sm">
              {post.subcategory}
            </Badge>
          )}
        </div>

        <Heading as="h1" className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white leading-tight">
          {post.title}
        </Heading>

        {post.excerpt && (
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed font-sans">
            {post.excerpt}
          </p>
        )}

        {/* Metadata Strip */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">
              {(post.author?.fullName || 'A')[0].toUpperCase()}
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {post.author?.fullName || 'Educator'}
              </span>
            </div>
          </div>

          <span className="text-slate-300 dark:text-slate-700">•</span>

          <div className="flex items-center gap-1 font-mono">
            <Calendar className="w-3.5 h-3.5 text-brand" />
            <span>{formatIstDisplay(post.published_at || post.created_at)}</span>
          </div>

          <span className="text-slate-300 dark:text-slate-700">•</span>

          <div className="flex items-center gap-1 font-mono">
            <Eye className="w-3.5 h-3.5 text-slate-400" />
            <span>{post.view_count || 1} views</span>
          </div>
        </div>

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {post.tags.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Featured Cover Image if Available */}
      {post.featured_image_url && (
        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
          <img
            src={post.featured_image_url}
            alt={post.featured_image_alt || post.title}
            className="w-full max-h-[460px] object-cover"
          />
          {post.featured_image_caption && (
            <div className="p-2.5 text-center text-xs text-slate-500 italic bg-slate-50 dark:bg-slate-900">
              {post.featured_image_caption}
            </div>
          )}
        </div>
      )}

      {/* Main Content Render (Preserves CSS Style Blocks & Custom Highlight Classes, Enhances Code with Compiler) */}
      <ArticleContentWithCompiler
        contentHtml={post.content_html}
        articleTitle={post.title}
        defaultLanguage={post.category.toLowerCase().includes('java') ? 'java' : 'python'}
      />

      {/* Related Posts Section */}
      {relatedPosts.length > 0 && (
        <div className="pt-10 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <Heading as="h3" className="text-xl font-bold text-slate-900 dark:text-white">
            More in {post.category}
          </Heading>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {relatedPosts.map((rel) => (
              <Link
                key={rel.id}
                to={`/learn/${rel.slug}`}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand/40 bg-white dark:bg-slate-900 hover:shadow-xs transition-all group"
              >
                <div className="text-[11px] font-semibold text-brand mb-1">
                  {rel.category}
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors line-clamp-2">
                  {rel.title}
                </h4>
                {rel.excerpt && (
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                    {rel.excerpt}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
      {/* Report Modal */}
      <ReportArticleModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        postId={post.id}
        articleTitle={post.title}
      />
    </article>
  );
};
