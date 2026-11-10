// ============================================================================
// MODULE 7: Dynamic Learning Hub Home Page (/learn)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  TrendingUp,
  Clock,
  BookOpen,
  ArrowRight,
  RefreshCw,
  FolderTree,
  Flame,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { CategoryTreeItem, CategoryRecord } from '@/types/category';
import { PostRecord } from '@/types/post';
import { getCategoryTree, getCategories } from '@/services/categoryService';
import {
  getLatestPosts,
  getPopularPosts,
  getRecentlyUpdatedPosts,
} from '@/services/postService';
import { CategoryCard } from '@/components/learn/CategoryCard';
import { ArticleCard } from '@/components/learn/ArticleCard';
import { CategoryIcon } from '@/components/learn/CategoryIcon';

export const LearningHubPage: React.FC = () => {
  const navigate = useNavigate();

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Data states
  const [categoryTree, setCategoryTree] = useState<CategoryTreeItem[]>([]);
  const [mainCategories, setMainCategories] = useState<CategoryRecord[]>([]);
  const [latestPosts, setLatestPosts] = useState<PostRecord[]>([]);
  const [popularPosts, setPopularPosts] = useState<PostRecord[]>([]);
  const [recentlyUpdated, setRecentlyUpdated] = useState<PostRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadHubData = async () => {
      setIsLoading(true);
      try {
        const [tree, cats, latest, popular, updated] = await Promise.all([
          getCategoryTree({ includeInactive: false }),
          getCategories({ parentOnly: true, includeInactive: false }),
          getLatestPosts(6),
          getPopularPosts(6),
          getRecentlyUpdatedPosts(4),
        ]);

        if (isMounted) {
          setCategoryTree(tree);
          setMainCategories(cats);
          setLatestPosts(latest);
          setPopularPosts(popular);
          setRecentlyUpdated(updated);
        }
      } catch (err) {
        console.error('Failed to load learning hub data:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadHubData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/learn/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const scrollToCategories = () => {
    document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-16 pb-16">
      {/* ==================================================================== */}
      {/* SECTION A: LEARNING HUB HERO */}
      {/* ==================================================================== */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand/10 via-brand/5 to-transparent border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24">
        {/* Subtle geometric background accents */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full overflow-hidden pointer-events-none opacity-40">
          <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-brand/20 blur-3xl" />
          <div className="absolute bottom-0 left-10 w-72 h-72 rounded-full bg-amber-500/10 blur-2xl" />
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand/10 border border-brand/20 text-brand text-xs font-bold shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive Learning Repository</span>
          </div>

          <Heading as="h1" className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Explore <span className="text-brand">Programming</span> Knowledge
          </Heading>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Learn programming, master algorithms, explore technologies and improve your coding skills with structured tutorials and practical examples.
          </p>

          {/* Large Hero Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto pt-3 flex flex-col sm:flex-row items-stretch gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search algorithms, Java, Python, SQL, web development..."
                className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-brand shadow-sm"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="font-bold shadow-brand shrink-0"
              leftIcon={<Search className="w-4 h-4" />}
            >
              Search Hub
            </Button>
          </form>

          {/* Quick Category / Topic Suggestions */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Popular Topics:</span>
            {['Binary Search', 'Java 21', 'Arrays', 'Python', 'SQL', 'React'].map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => navigate(`/learn/search?q=${encodeURIComponent(topic)}`)}
                className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-brand hover:text-brand transition-colors text-slate-600 dark:text-slate-300 shadow-2xs font-medium"
              >
                {topic}
              </button>
            ))}
          </div>

          {/* Hero Quick Navigation Action */}
          <div className="pt-4 flex items-center justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={scrollToCategories}
              leftIcon={<FolderTree className="w-4 h-4 text-brand" />}
            >
              Browse All Categories
            </Button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* ==================================================================== */}
        {/* SECTION B: FEATURED CATEGORIES */}
        {/* ==================================================================== */}
        <section id="categories-section" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="brand" size="sm">
                  Taxonomy
                </Badge>
                <span className="text-xs text-slate-400 font-mono">
                  {mainCategories.length} Subjects Available
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Featured Categories
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Explore structured curricula designed for conceptual clarity, interviews, and real-world coding.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div
                  key={i}
                  className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800/50 animate-pulse border border-slate-200 dark:border-slate-800"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {categoryTree.map((cat) => (
                <CategoryCard key={cat.id} category={cat} />
              ))}
            </div>
          )}
        </section>

        {/* ==================================================================== */}
        {/* SECTION C: LATEST ARTICLES */}
        {/* ==================================================================== */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand" />
                <span className="text-xs font-bold uppercase tracking-wider text-brand">
                  Fresh Publications
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Latest Articles
              </h2>
            </div>

            <Link
              to="/learn/search?sort=published_at"
              className="text-xs font-bold text-brand hover:text-brand-dark flex items-center gap-1 group"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-80 rounded-2xl bg-slate-100 dark:bg-slate-800/50 animate-pulse border border-slate-200 dark:border-slate-800"
                />
              ))}
            </div>
          ) : latestPosts.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 space-y-2">
              <BookOpen className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-semibold">No published articles available yet.</p>
              <p className="text-xs text-slate-500">Articles published by administrators or authors will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {latestPosts.map((post) => (
                <ArticleCard key={post.id} post={post} viewMode="grid" />
              ))}
            </div>
          )}
        </section>

        {/* ==================================================================== */}
        {/* SECTION D: POPULAR ARTICLES (GENUINE METRICS) */}
        {/* ==================================================================== */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-brand" />
                <span className="text-xs font-bold uppercase tracking-wider text-brand">
                  Trending Now
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Popular Articles
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ranked by genuine community views across the learning platform.
              </p>
            </div>

            <Link
              to="/learn/search?sort=view_count"
              className="text-xs font-bold text-brand hover:text-brand-dark flex items-center gap-1 group"
            >
              <span>Browse Popular</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {popularPosts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularPosts.map((post) => (
                <ArticleCard key={post.id} post={post} viewMode="grid" />
              ))}
            </div>
          )}
        </section>

        {/* ==================================================================== */}
        {/* SECTION E: EXPLORE BY TOPIC */}
        {/* ==================================================================== */}
        <section className="space-y-6 p-8 sm:p-10 rounded-3xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <Badge variant="brand" size="md">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Full Subject Map</span>
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Explore by Programming Domain
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Quickly navigate into dedicated subcategories, algorithm libraries, and language specifications.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 pt-4">
            {mainCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`/learn/categories/${cat.slug}`}
                className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 hover:border-brand hover:shadow-md transition-all group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center group-hover:scale-110 transition-transform">
                    <CategoryIcon name={cat.icon} className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 font-bold">
                    {cat.article_count || 0}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-brand transition-colors line-clamp-1">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION F: RECENTLY UPDATED ARTICLES */}
        {/* ==================================================================== */}
        {recentlyUpdated.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                    Continuously Maintained
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Recently Updated Articles
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Refined and enhanced with new diagrams, modern Java/Python 3 snippets, and test cases.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {recentlyUpdated.map((post) => (
                <ArticleCard key={post.id} post={post} viewMode="list" />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
