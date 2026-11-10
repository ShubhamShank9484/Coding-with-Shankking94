import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Eye, User, ArrowRight, Code2 } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { PostRecord } from '@/types/post';
import { formatIstDisplay } from '@/services/postService';

interface ArticleCardProps {
  post: PostRecord;
  viewMode?: 'grid' | 'list';
}

export const ArticleCard: React.FC<ArticleCardProps> = ({ post, viewMode = 'grid' }) => {
  const publishedDate = post.published_at ? formatIstDisplay(post.published_at) : null;
  const authorName = post.author?.fullName || 'Shankking94';

  if (viewMode === 'list') {
    return (
      <div className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand/50 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col md:flex-row gap-5">
        {/* Thumbnail / Placeholder */}
        <div className="w-full md:w-56 h-36 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800/80 shrink-0 relative flex items-center justify-center border border-slate-200/50 dark:border-slate-700/50">
          {post.featured_image_url ? (
            <img
              src={post.featured_image_url}
              alt={post.featured_image_alt || post.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 gap-1.5 p-4 text-center">
              <div className="w-10 h-10 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono uppercase font-semibold text-slate-500">
                {post.category}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" size="sm">
                {post.category}
              </Badge>
              {post.subcategory && (
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {post.subcategory}
                </span>
              )}
            </div>

            <Link to={`/learn/${post.slug}`}>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors line-clamp-2 leading-snug">
                {post.title}
              </h3>
            </Link>

            {post.excerpt && (
              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {post.excerpt}
              </p>
            )}
          </div>

          {/* Footer Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                <User className="w-3.5 h-3.5 text-brand" />
                {authorName}
              </span>
              {publishedDate && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {publishedDate}
                </span>
              )}
              {post.view_count > 0 && (
                <span className="flex items-center gap-1 font-mono text-emerald-600 font-semibold">
                  <Eye className="w-3.5 h-3.5" />
                  {post.view_count} views
                </span>
              )}
            </div>

            <Link
              to={`/learn/${post.slug}`}
              className="font-bold text-brand hover:text-brand-dark flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
            >
              <span>Read Article</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Grid Mode (Default)
  return (
    <div className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand/50 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg transition-all duration-200 flex flex-col justify-between h-full">
      {/* Thumbnail or Icon Placeholder */}
      <div className="w-full h-44 overflow-hidden bg-slate-100 dark:bg-slate-800/80 relative flex items-center justify-center border-b border-slate-200/50 dark:border-slate-800/50">
        {post.featured_image_url ? (
          <img
            src={post.featured_image_url}
            alt={post.featured_image_alt || post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400 gap-2 p-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-brand/10 text-brand flex items-center justify-center shadow-xs">
              <Code2 className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-mono uppercase font-semibold text-slate-500">
              {post.category}
            </span>
          </div>
        )}

        {/* Category Overlay Badge */}
        <div className="absolute top-3 left-3">
          <Badge variant="brand" size="sm" className="shadow-md backdrop-blur-xs">
            {post.category}
          </Badge>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          {post.subcategory && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
              {post.subcategory}
            </span>
          )}

          <Link to={`/learn/${post.slug}`}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors line-clamp-2 leading-snug">
              {post.title}
            </h3>
          </Link>

          {post.excerpt && (
            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {post.excerpt}
            </p>
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {post.tags.slice(0, 3).map((tag) => (
                <Link
                  key={tag}
                  to={`/learn/tags/${encodeURIComponent(tag.toLowerCase())}`}
                  className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-brand hover:bg-brand/10 transition-colors"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Footer Meta */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span className="truncate max-w-[110px] font-medium text-slate-700 dark:text-slate-300">
              {authorName}
            </span>
            {publishedDate && (
              <>
                <span>•</span>
                <span className="truncate">{publishedDate}</span>
              </>
            )}
          </div>

          <Link
            to={`/learn/${post.slug}`}
            className="font-bold text-brand hover:text-brand-dark flex items-center gap-1 group-hover:translate-x-0.5 transition-transform shrink-0"
          >
            <span>Read</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
