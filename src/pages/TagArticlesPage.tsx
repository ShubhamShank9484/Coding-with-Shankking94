// ============================================================================
// MODULE 7: Tag Articles Discovery Page (/learn/tags/:tagSlug)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Tag, BookOpen, Grid, List } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { PostRecord } from '@/types/post';
import { getPublicPublishedPosts, getAllPublishedTags } from '@/services/postService';
import { ArticleCard } from '@/components/learn/ArticleCard';
import { Breadcrumbs } from '@/components/learn/Breadcrumbs';

export const TagArticlesPage: React.FC = () => {
  const { tagSlug } = useParams<{ tagSlug: string }>();
  const decodedTag = tagSlug ? decodeURIComponent(tagSlug) : '';

  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [relatedTags, setRelatedTags] = useState<{ tag: string; count: number }[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const loadTagArticles = async () => {
      try {
        const [response, allTags] = await Promise.all([
          getPublicPublishedPosts({
            tag: decodedTag,
            sortBy: 'published_at',
            sortOrder: 'desc',
            limit: 30,
          }),
          getAllPublishedTags(),
        ]);

        if (isMounted) {
          setPosts(response.posts);
          setTotalCount(response.total);
          setRelatedTags(allTags.filter((t) => t.tag.toLowerCase() !== decodedTag.toLowerCase()).slice(0, 8));
        }
      } catch (err) {
        console.error('Failed to load tag articles:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadTagArticles();
    return () => {
      isMounted = false;
    };
  }, [decodedTag]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: 'Learn', href: '/learn' },
          { label: 'Tags' },
          { label: `#${decodedTag}` },
        ]}
      />

      {/* Hero Banner */}
      <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-brand/10 via-brand/5 to-transparent border border-brand/20 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-brand">
              <Tag className="w-4 h-4" />
            </div>
            <Badge variant="brand" size="md">
              Tag Topic
            </Badge>
          </div>

          <Heading as="h1" className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Articles tagged with <span className="text-brand">#{decodedTag}</span>
          </Heading>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Discover all published tutorials, code walkthroughs, and solutions tagged with #{decodedTag}.
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-start md:items-end">
          <span className="text-xs text-slate-500 font-mono">Found in Repository</span>
          <span className="text-2xl font-black text-brand font-mono">
            {totalCount} {totalCount === 1 ? 'Article' : 'Articles'}
          </span>
        </div>
      </div>

      {/* Related Tags */}
      {relatedTags.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
            Related Topics &amp; Tags:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {relatedTags.map((t) => (
              <Link
                key={t.tag}
                to={`/learn/tags/${encodeURIComponent(t.tag.toLowerCase())}`}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand hover:text-brand transition-colors text-slate-600 dark:text-slate-300 shadow-2xs flex items-center gap-1.5"
              >
                <span>#{t.tag}</span>
                <span className="text-[10px] text-slate-400 font-mono font-bold">({t.count})</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* View Toggle */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
          Published Articles ({totalCount})
        </span>

        <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-slate-700 text-brand shadow-xs'
                : 'text-slate-400 hover:text-slate-600'
            }`}
            title="Grid View"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-700 text-brand shadow-xs'
                : 'text-slate-400 hover:text-slate-600'
            }`}
            title="List View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Articles Grid / List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 rounded-2xl bg-slate-100 dark:bg-slate-800/50 animate-pulse border border-slate-200 dark:border-slate-800"
            />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="p-16 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No published articles found for #{decodedTag}.
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Explore our main categories or use the search bar to find related subjects.
          </p>
          <Link to="/learn">
            <Button variant="primary" size="sm">
              Back to Learning Hub
            </Button>
          </Link>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              : 'space-y-4'
          }
        >
          {posts.map((post) => (
            <ArticleCard key={post.id} post={post} viewMode={viewMode} />
          ))}
        </div>
      )}
    </div>
  );
};
