// ============================================================================
// MODULE 7: Dedicated Category & Subcategory Public Page
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Search,
  Grid,
  List,
  BookOpen,
  ArrowUpDown,
  Tag,
  AlertCircle,
  FolderTree,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { CategoryRecord } from '@/types/category';
import { PostRecord } from '@/types/post';
import {
  getCategoryBySlug,
  getCategories,
} from '@/services/categoryService';
import { getPublicPublishedPosts } from '@/services/postService';
import { CategoryIcon } from '@/components/learn/CategoryIcon';
import { ArticleCard } from '@/components/learn/ArticleCard';
import { Breadcrumbs, BreadcrumbItem } from '@/components/learn/Breadcrumbs';

export const CategoryDetailPage: React.FC = () => {
  const { categorySlug, subcategorySlug } = useParams<{
    categorySlug: string;
    subcategorySlug?: string;
  }>();

  // Data states
  const [category, setCategory] = useState<CategoryRecord | null>(null);
  const [subcategories, setSubcategories] = useState<CategoryRecord[]>([]);
  const [activeSubcategory, setActiveSubcategory] = useState<CategoryRecord | null>(null);
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [totalPosts, setTotalPosts] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);

  // Filter & Layout States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'published_at' | 'view_count' | 'updated_at' | 'title'>('published_at');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 12;

  // Load Category & Subcategories
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setNotFound(false);

    const loadCategory = async () => {
      if (!categorySlug) return;
      try {
        const found = await getCategoryBySlug(categorySlug);
        if (!found || !found.is_active) {
          if (isMounted) setNotFound(true);
          return;
        }

        if (isMounted) {
          setCategory(found);
        }

        // Fetch children subcategories
        const subs = await getCategories({ parentId: found.id, includeInactive: false });
        if (isMounted) {
          setSubcategories(subs);
          if (subcategorySlug) {
            const activeSub = subs.find((s) => s.slug.toLowerCase() === subcategorySlug.toLowerCase());
            setActiveSubcategory(activeSub || null);
          } else {
            setActiveSubcategory(null);
          }
        }
      } catch (err) {
        console.error('Failed to load category:', err);
        if (isMounted) setNotFound(true);
      }
    };

    loadCategory();
    return () => {
      isMounted = false;
    };
  }, [categorySlug, subcategorySlug]);

  // Load Articles within category
  useEffect(() => {
    let isMounted = true;
    if (!category) return;

    const loadArticles = async () => {
      setIsLoading(true);
      try {
        const response = await getPublicPublishedPosts({
          categorySlug: category.slug,
          subcategorySlug: activeSubcategory?.slug,
          tag: selectedTag || undefined,
          search: searchQuery.trim() || undefined,
          sortBy,
          sortOrder,
          page: currentPage,
          limit: pageSize,
        });

        if (isMounted) {
          setPosts(response.posts);
          setTotalPosts(response.total);
        }
      } catch (err) {
        console.error('Failed to load category articles:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    const timer = setTimeout(loadArticles, 250);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [category, activeSubcategory, selectedTag, searchQuery, sortBy, sortOrder, currentPage]);

  // Distinct tags within currently loaded category articles
  const availableTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.tags?.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [posts]);

  // Breadcrumbs items
  const breadcrumbItems: BreadcrumbItem[] = useMemo(() => {
    const items: BreadcrumbItem[] = [{ label: 'Learn', href: '/learn' }];
    if (category) {
      if (activeSubcategory) {
        items.push({ label: category.name, href: `/learn/categories/${category.slug}` });
        items.push({ label: activeSubcategory.name });
      } else {
        items.push({ label: category.name });
      }
    }
    return items;
  }, [category, activeSubcategory]);

  // Clean Not Found View
  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
          <AlertCircle className="w-7 h-7" />
        </div>
        <Heading as="h1" className="text-2xl font-bold text-slate-900 dark:text-white">
          Category Not Found
        </Heading>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          The requested programming subject or subcategory does not exist or has been deactivated by administrators.
        </p>
        <Link to="/learn">
          <Button variant="primary" size="sm" leftIcon={<FolderTree className="w-4 h-4" />}>
            Back to Learning Hub
          </Button>
        </Link>
      </div>
    );
  }

  const totalPages = Math.ceil(totalPosts / pageSize) || 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumbs */}
      <Breadcrumbs items={breadcrumbItems} />

      {/* Category Header Hero */}
      {category && (
        <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-brand/10 via-brand/5 to-transparent border border-brand/20 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center shadow-brand">
                <CategoryIcon name={category.icon} className="w-5 h-5 stroke-[2.2]" />
              </div>
              <Badge variant="brand" size="md">
                {activeSubcategory ? 'Subcategory' : 'Subject'}
              </Badge>
              <span className="text-xs font-mono text-slate-500">
                {totalPosts} {totalPosts === 1 ? 'Article' : 'Articles'}
              </span>
            </div>

            <Heading as="h1" className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              {activeSubcategory ? activeSubcategory.name : category.name}
            </Heading>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeSubcategory?.description || category.description}
            </p>
          </div>

          <div className="shrink-0 flex flex-col items-start md:items-end gap-2">
            <span className="text-xs text-slate-500">Published Repository</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-brand font-mono">{totalPosts}</span>
              <span className="text-xs text-slate-400">active tutorials</span>
            </div>
          </div>
        </div>
      )}

      {/* Subcategories Filter Chips */}
      {subcategories.length > 0 && category && (
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
            Subcategories:
          </span>
          <div className="flex flex-wrap items-center gap-2 pb-1 overflow-x-auto">
            <Link to={`/learn/categories/${category.slug}`}>
              <button
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                  !activeSubcategory
                    ? 'bg-brand text-white border-brand shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand'
                }`}
              >
                All {category.name}
              </button>
            </Link>

            {subcategories.map((sub) => {
              const isActive = activeSubcategory?.id === sub.id;
              return (
                <Link key={sub.id} to={`/learn/categories/${category.slug}/${sub.slug}`}>
                  <button
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-brand text-white border-brand shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand'
                    }`}
                  >
                    <span>{sub.name}</span>
                    {sub.article_count !== undefined && sub.article_count > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {sub.article_count}
                      </span>
                    )}
                  </button>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Filter Toolbar & View Mode Toggle */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 shadow-xs">
        {/* Search within category */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search within ${activeSubcategory ? activeSubcategory.name : category?.name || 'category'}...`}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        {/* Sort & View Mode Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Sorting */}
          <div className="flex items-center gap-1.5 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split('-') as [any, any];
                setSortBy(sb);
                setSortOrder(so);
              }}
              className="py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand font-medium"
            >
              <option value="published_at-desc">Newest First</option>
              <option value="published_at-asc">Oldest First</option>
              <option value="view_count-desc">Most Viewed</option>
              <option value="updated_at-desc">Recently Updated</option>
              <option value="title-asc">Alphabetical (A-Z)</option>
            </select>
          </div>

          {/* Grid / List Layout Toggle */}
          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-brand shadow-xs'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Grid Layout"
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
              title="List Layout"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tag Filter Pills */}
      {availableTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <div className="flex items-center gap-1 text-slate-400 font-semibold mr-1">
            <Tag className="w-3.5 h-3.5" />
            <span>Filter by Tag:</span>
          </div>
          {selectedTag && (
            <button
              onClick={() => setSelectedTag(null)}
              className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-brand text-white flex items-center gap-1"
            >
              <span>#{selectedTag}</span>
              <span>✕</span>
            </button>
          )}
          {availableTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                tag === selectedTag
                  ? 'bg-brand text-white font-bold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand hover:bg-brand/10'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Articles Listing */}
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
            No published articles found in this section.
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || selectedTag
              ? 'Try clearing your active search query or tag filters to see all articles.'
              : 'Our authors are currently drafting tutorials for this curriculum. Check back soon!'}
          </p>
          {(searchQuery || selectedTag) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedTag(null);
              }}
            >
              Clear Active Filters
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
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs font-mono text-slate-500 px-3">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};
