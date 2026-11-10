// ============================================================================
// MODULE 7: Dedicated Learning Hub Search Page (/learn/search)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  Grid,
  List,
  BookOpen,
  ArrowUpDown,
  Tag,
  FolderTree,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Heading } from '@/components/common/Heading';
import { PostRecord } from '@/types/post';
import { CategoryRecord } from '@/types/category';
import { getPublicPublishedPosts } from '@/services/postService';
import { getCategories } from '@/services/categoryService';
import { ArticleCard } from '@/components/learn/ArticleCard';
import { Breadcrumbs } from '@/components/learn/Breadcrumbs';

export const LearningSearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Search query parameters
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || '';
  const initialTag = searchParams.get('tag') || '';
  const initialSort = (searchParams.get('sort') || 'published_at') as 'published_at' | 'view_count' | 'updated_at' | 'title';

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedTag, setSelectedTag] = useState(initialTag);
  const [sortBy, setSortBy] = useState<'published_at' | 'view_count' | 'updated_at' | 'title'>(initialSort);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Results
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const pageSize = 12;

  // Load Categories for dropdown filter
  useEffect(() => {
    getCategories({ parentOnly: true, includeInactive: false }).then(setCategories);
  }, []);

  // Debounce search query input (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(queryInput);
    }, 300);
    return () => clearTimeout(handler);
  }, [queryInput]);

  // Sync state to URL search parameters
  useEffect(() => {
    const params: Record<string, string> = {};
    if (debouncedQuery.trim()) params.q = debouncedQuery.trim();
    if (selectedCategory) params.category = selectedCategory;
    if (selectedTag) params.tag = selectedTag;
    if (sortBy !== 'published_at') params.sort = sortBy;
    setSearchParams(params, { replace: true });
    setPage(1);
  }, [debouncedQuery, selectedCategory, selectedTag, sortBy]);

  // Execute Search Query
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const executeSearch = async () => {
      try {
        const response = await getPublicPublishedPosts({
          search: debouncedQuery.trim() || undefined,
          category: selectedCategory || undefined,
          tag: selectedTag || undefined,
          sortBy,
          sortOrder,
          page,
          limit: pageSize,
        });

        if (isMounted) {
          setPosts(response.posts);
          setTotalCount(response.total);
        }
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    executeSearch();
    return () => {
      isMounted = false;
    };
  }, [debouncedQuery, selectedCategory, selectedTag, sortBy, sortOrder, page]);

  const clearAllFilters = () => {
    setQueryInput('');
    setDebouncedQuery('');
    setSelectedCategory('');
    setSelectedTag('');
    setSortBy('published_at');
    setSortOrder('desc');
  };

  const hasActiveFilters = Boolean(
    debouncedQuery.trim() || selectedCategory || selectedTag || sortBy !== 'published_at'
  );

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: 'Learn', href: '/learn' },
          { label: 'Search Results' },
        ]}
      />

      {/* Header */}
      <div className="space-y-3">
        <Heading as="h1" className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Search Educational Articles
        </Heading>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Search tutorials, algorithmic implementations, and concepts across all categories.
        </p>
      </div>

      {/* Search Input Bar */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Type keywords (e.g. binary search, java virtual threads, sorting, sql)..."
            className="w-full pl-12 pr-10 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          />
          {queryInput && (
            <button
              onClick={() => {
                setQueryInput('');
                setDebouncedQuery('');
              }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              title="Clear search input"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <div className="flex items-center gap-1.5">
              <FolderTree className="w-3.5 h-3.5 text-brand" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tag Filter */}
            {selectedTag && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand/10 text-brand font-semibold text-xs border border-brand/20">
                <Tag className="w-3 h-3" />
                <span>#{selectedTag}</span>
                <button onClick={() => setSelectedTag('')} className="hover:text-red-500 ml-1">
                  ✕
                </button>
              </span>
            )}

            {/* Clear All */}
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-[11px] text-slate-400 hover:text-red-500 underline ml-2"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [sb, so] = e.target.value.split('-') as [any, any];
                  setSortBy(sb);
                  setSortOrder(so);
                }}
                className="py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="published_at-desc">Newest First</option>
                <option value="published_at-asc">Oldest First</option>
                <option value="view_count-desc">Most Viewed</option>
                <option value="updated_at-desc">Recently Updated</option>
                <option value="title-asc">Alphabetical (A-Z)</option>
              </select>
            </div>

            {/* Layout Toggle */}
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
        </div>
      </div>

      {/* Results Counter Banner */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div>
          <span>Showing </span>
          <strong className="text-slate-900 dark:text-white font-mono">{totalCount}</strong>
          <span> published results</span>
          {debouncedQuery && (
            <span>
              {' '}
              for "<strong className="text-brand">{debouncedQuery}</strong>"
            </span>
          )}
          {selectedCategory && (
            <span>
              {' '}
              in <strong className="text-slate-700 dark:text-slate-300">{selectedCategory}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Results Grid / List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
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
            No matching published articles found.
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search terms, removing filters, or browsing our full category index.
          </p>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={clearAllFilters}>
              Reset All Filters
            </Button>
          )}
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs font-mono text-slate-500 px-3">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};
