// ============================================================================
// MODULE 6: Admin Content Management Dashboard (/admin/posts)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  ArrowUpDown,
  Plus,
  Edit3,
  Eye,
  Trash2,
  RotateCcw,
  Globe,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Lock,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { PostRecord, PostStatus } from '@/types/post';
import {
  getPosts,
  approveAndPublish,
  approveAndSchedule,
  unpublishPost,
  trashPost,
  restorePost,
  deletePostPermanently,
  formatIstDisplay,
  convertIstToUtc,
  convertUtcToIstInputString,
  checkAndPublishDueScheduledPosts,
} from '@/services/postService';
import { useAuth } from '@/hooks/useAuth';

type TabStatus = 'all' | PostStatus;

export const AdminPostsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<TabStatus>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updated_at' | 'created_at' | 'published_at' | 'view_count'>('updated_at');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [notification, setNotification] = useState<string | null>(null);

  // Modals
  const [scheduleModalPost, setScheduleModalPost] = useState<PostRecord | null>(null);
  const [scheduleIstTime, setScheduleIstTime] = useState<string>('');
  const [deleteConfirmPost, setDeleteConfirmPost] = useState<PostRecord | null>(null);

  const PAGE_SIZE = 15;

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // Fetch posts from service
  const fetchPosts = async () => {
    setIsLoading(true);
    try {
      await checkAndPublishDueScheduledPosts();
      const response = await getPosts({
        status: activeTab === 'all' ? undefined : (activeTab as PostStatus),
        category: selectedCategory === 'all' ? undefined : selectedCategory,
        search: searchQuery || undefined,
        sortBy,
        sortOrder,
        page: currentPage,
        limit: PAGE_SIZE,
      });

      setPosts(response.posts);
      setTotalCount(response.total);
    } catch (err: any) {
      console.error('Failed to load posts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [activeTab, selectedCategory, sortBy, sortOrder, currentPage, searchQuery]);

  // Status counts calculation across all posts
  const [allPostsList, setAllPostsList] = useState<PostRecord[]>([]);
  useEffect(() => {
    getPosts({ limit: 1000 }).then((res) => setAllPostsList(res.posts));
  }, [notification]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: allPostsList.filter((p) => !p.deleted_at && p.status !== 'trashed').length,
      published: 0,
      scheduled: 0,
      pending_approval: 0,
      draft: 0,
      private: 0,
      rejected: 0,
      trashed: allPostsList.filter((p) => p.deleted_at || p.status === 'trashed').length,
    };

    allPostsList.forEach((p) => {
      if (!p.deleted_at && p.status !== 'trashed' && counts[p.status] !== undefined) {
        counts[p.status]++;
      }
    });

    return counts;
  }, [allPostsList]);

  // Actions
  const handlePublishNow = async (post: PostRecord) => {
    if (!user) return;
    try {
      await approveAndPublish(post.id, user.id, user.email || 'admin@example.com');
      showToast(`Published "${post.title}" immediately.`);
      fetchPosts();
    } catch (err: any) {
      alert(`Publish failed: ${err.message}`);
    }
  };

  const handleOpenScheduleModal = (post: PostRecord) => {
    setScheduleModalPost(post);
    setScheduleIstTime(convertUtcToIstInputString(post.scheduled_at || undefined));
  };

  const handleConfirmSchedule = async () => {
    if (!scheduleModalPost || !user) return;
    const utcTime = convertIstToUtc(scheduleIstTime);
    if (!utcTime) {
      alert('Please select a valid date and time in IST.');
      return;
    }
    if (new Date(utcTime).getTime() <= Date.now()) {
      alert('Scheduled time must be in the future. For immediate publication, click "Publish Now".');
      return;
    }

    try {
      await approveAndSchedule(
        scheduleModalPost.id,
        user.id,
        user.email || 'admin@example.com',
        utcTime
      );
      showToast(`Scheduled "${scheduleModalPost.title}" for ${formatIstDisplay(utcTime)}.`);
      setScheduleModalPost(null);
      fetchPosts();
    } catch (err: any) {
      alert(`Scheduling failed: ${err.message}`);
    }
  };

  const handleUnpublish = async (post: PostRecord) => {
    try {
      await unpublishPost(post.id, user?.email);
      showToast(`Unpublished "${post.title}" back to draft.`);
      fetchPosts();
    } catch (err: any) {
      alert(`Unpublish failed: ${err.message}`);
    }
  };

  const handleTrash = async (post: PostRecord) => {
    try {
      await trashPost(post.id, user?.email);
      showToast(`Moved "${post.title}" to trash.`);
      fetchPosts();
    } catch (err: any) {
      alert(`Trash failed: ${err.message}`);
    }
  };

  const handleRestore = async (post: PostRecord) => {
    try {
      await restorePost(post.id, user?.email);
      showToast(`Restored "${post.title}" from trash to draft.`);
      fetchPosts();
    } catch (err: any) {
      alert(`Restore failed: ${err.message}`);
    }
  };

  const handlePermanentDelete = async (post: PostRecord) => {
    try {
      await deletePostPermanently(post.id, user?.email);
      showToast(`Permanently deleted "${post.title}".`);
      setDeleteConfirmPost(null);
      fetchPosts();
    } catch (err: any) {
      alert(`Deletion failed: ${err.message}`);
    }
  };

  // Bulk Actions
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedPostIds(posts.map((p) => p.id));
    } else {
      setSelectedPostIds([]);
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedPostIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkTrash = async () => {
    if (!window.confirm(`Move ${selectedPostIds.length} articles to trash?`)) return;
    for (const id of selectedPostIds) {
      await trashPost(id, user?.email);
    }
    showToast(`Moved ${selectedPostIds.length} articles to trash.`);
    setSelectedPostIds([]);
    fetchPosts();
  };

  const handleBulkPublish = async () => {
    if (!user) return;
    if (!window.confirm(`Publish ${selectedPostIds.length} selected articles immediately?`)) return;
    for (const id of selectedPostIds) {
      await approveAndPublish(id, user.id, user.email || 'admin@example.com');
    }
    showToast(`Published ${selectedPostIds.length} articles live.`);
    setSelectedPostIds([]);
    fetchPosts();
  };

  // Edit Routing (routes to either Form or HTML Editor based on editor_type)
  const handleEditPost = (post: PostRecord) => {
    if (post.editor_type === 'form') {
      navigate(`/editor/form?id=${post.id}`);
    } else {
      navigate(`/editor/html?id=${post.id}`);
    }
  };

  const getStatusBadge = (status: PostStatus) => {
    switch (status) {
      case 'published':
        return <Badge variant="success" size="sm">Published</Badge>;
      case 'scheduled':
        return <Badge variant="brand" size="sm">Scheduled</Badge>;
      case 'pending_approval':
        return <Badge variant="warning" size="sm">Pending Review</Badge>;
      case 'rejected':
        return <Badge variant="danger" size="sm">Rejected</Badge>;
      case 'private':
        return <Badge variant="info" size="sm">Private</Badge>;
      case 'trashed':
        return <Badge variant="neutral" size="sm">Trashed</Badge>;
      default:
        return <Badge variant="outline" size="sm">Draft</Badge>;
    }
  };

  const tabs: { key: TabStatus; label: string; count?: number }[] = [
    { key: 'all', label: 'All Posts', count: statusCounts.all },
    { key: 'published', label: 'Published', count: statusCounts.published },
    { key: 'scheduled', label: 'Scheduled', count: statusCounts.scheduled },
    { key: 'pending_approval', label: 'Pending Review', count: statusCounts.pending_approval },
    { key: 'draft', label: 'Drafts', count: statusCounts.draft },
    { key: 'private', label: 'Private', count: statusCounts.private },
    { key: 'rejected', label: 'Rejected', count: statusCounts.rejected },
    { key: 'trashed', label: 'Trash', count: statusCounts.trashed },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 py-6 px-4 sm:px-6 lg:px-8">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-brand/10 via-brand/5 to-transparent border border-brand/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="md">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Content Management</span>
            </Badge>
            <span className="text-xs text-slate-500 font-mono">
              Total Managed: {totalCount}
            </span>
          </div>
          <Heading as="h1" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Articles &amp; Publishing Workflow
          </Heading>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Manage drafts, schedule publication, review student submissions, manage slugs, and monitor article performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to="/admin/approvals">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Clock className="w-4 h-4 text-amber-500" />}
              className="border-amber-300 dark:border-amber-800"
            >
              Moderation Queue ({statusCounts.pending_approval})
            </Button>
          </Link>

          <Link to="/editor/templates">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Sparkles className="w-4 h-4 text-brand" />}
            >
              Templates
            </Button>
          </Link>

          <Link to="/editor/html">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              className="shadow-brand font-bold"
            >
              New Article
            </Button>
          </Link>
        </div>
      </div>

      {/* Status Filter Tabs (Blogger Style) */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800 text-xs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setCurrentPage(1);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl font-bold transition-all border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-brand text-brand bg-brand-light/30 dark:bg-brand-dark-surface'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/40'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    isActive
                      ? 'bg-brand text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by title, slug, excerpt, or tags..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="all">All Categories</option>
            <option value="Data Structures & Algorithms">DSA</option>
            <option value="Java Core & Advanced">Java</option>
            <option value="Python Development">Python</option>
            <option value="Web Development & Frameworks">Web Dev</option>
            <option value="Computer Science Theory">CS Theory</option>
            <option value="System Design & Architecture">System Design</option>
            <option value="Database Engineering">Database</option>
            <option value="Interview Preparation">Interview</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e: any) => setSortBy(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="updated_at">Last Updated</option>
            <option value="created_at">Date Created</option>
            <option value="published_at">Date Published</option>
            <option value="view_count">Most Viewed</option>
          </select>

          {/* Sort Order Toggle */}
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            title="Toggle sort direction"
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bulk Action Bar (when rows are selected) */}
      {selectedPostIds.length > 0 && (
        <div className="p-3 rounded-xl bg-brand/10 border border-brand/30 flex items-center justify-between text-xs animate-in fade-in duration-150">
          <span className="font-semibold text-brand">
            {selectedPostIds.length} articles selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleBulkPublish}
              leftIcon={<Globe className="w-3.5 h-3.5" />}
            >
              Bulk Publish
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleBulkTrash}
              leftIcon={<Trash2 className="w-3.5 h-3.5 text-red-500" />}
            >
              Move to Trash
            </Button>
          </div>
        </div>
      )}

      {/* Articles Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={posts.length > 0 && selectedPostIds.length === posts.length}
                    onChange={handleSelectAll}
                    className="accent-brand rounded"
                  />
                </th>
                <th className="p-3.5">Title &amp; Slug</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Author</th>
                <th className="p-3.5">Timing (IST)</th>
                <th className="p-3.5 text-center">Views</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    Loading articles...
                  </td>
                </tr>
              ) : posts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center space-y-2">
                    <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      No articles found in this view.
                    </p>
                    <p className="text-slate-400">
                      {searchQuery
                        ? 'Try clearing your search query or filters.'
                        : 'Create your first post using the HTML or Form Editor.'}
                    </p>
                  </td>
                </tr>
              ) : (
                posts.map((post) => {
                  const isSelected = selectedPostIds.includes(post.id);
                  const isTrashed = post.status === 'trashed' || Boolean(post.deleted_at);

                  return (
                    <tr
                      key={post.id}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-brand/5 dark:bg-brand-dark-surface/50' : ''
                      }`}
                    >
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOne(post.id)}
                          className="accent-brand rounded"
                        />
                      </td>

                      {/* Title & Slug */}
                      <td className="p-3.5 max-w-xs">
                        <div className="space-y-0.5">
                          <button
                            onClick={() => handleEditPost(post)}
                            className="font-bold text-slate-900 dark:text-white hover:text-brand text-left line-clamp-1 transition-colors"
                          >
                            {post.title}
                          </button>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono truncate">
                            <span>/{post.slug}</span>
                            <span className="text-[10px] uppercase font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-1 rounded">
                              {post.editor_type}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3.5 whitespace-nowrap">
                        {getStatusBadge(post.status)}
                      </td>

                      {/* Category & Tags */}
                      <td className="p-3.5">
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {post.category}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {post.tags.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded"
                              >
                                #{t}
                              </span>
                            ))}
                            {post.tags.length > 2 && (
                              <span className="text-[10px] text-slate-400">
                                +{post.tags.length - 2}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Author */}
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="text-slate-900 dark:text-white font-medium">
                          {post.author?.fullName || 'Author'}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[120px]">
                          {post.author?.email}
                        </div>
                      </td>

                      {/* Timing */}
                      <td className="p-3.5 whitespace-nowrap font-mono text-[11px] text-slate-500">
                        {post.status === 'published' ? (
                          <div title="Published Date (IST)">
                            <span className="text-emerald-600 font-semibold">Pub: </span>
                            {formatIstDisplay(post.published_at)}
                          </div>
                        ) : post.status === 'scheduled' ? (
                          <div title="Scheduled for (IST)">
                            <span className="text-brand font-semibold">Sch: </span>
                            {formatIstDisplay(post.scheduled_at)}
                          </div>
                        ) : (
                          <div>
                            <span className="text-slate-400">Upd: </span>
                            {formatIstDisplay(post.updated_at)}
                          </div>
                        )}
                      </td>

                      {/* Views */}
                      <td className="p-3.5 text-center font-mono font-semibold">
                        {post.view_count || 0}
                      </td>

                      {/* Row Actions */}
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {/* Edit */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditPost(post)}
                            title="Edit Article"
                            className="p-1.5 h-8 w-8"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                          </Button>

                          {/* Public / Preview Link */}
                          <Link
                            to={`/learn/${post.slug}${post.status !== 'published' ? '?preview=true' : ''}`}
                            target="_blank"
                            title="Preview / View Public Article"
                            className="p-1.5 h-8 w-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-brand"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>

                          {/* Publish Now (if not published) */}
                          {post.status !== 'published' && !isTrashed && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handlePublishNow(post)}
                              title="Publish Now Immediately"
                              className="p-1.5 h-8 w-8 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                            >
                              <Globe className="w-3.5 h-3.5" />
                            </Button>
                          )}

                          {/* Schedule Modal Trigger */}
                          {!isTrashed && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenScheduleModal(post)}
                              title="Set or Adjust Schedule (IST)"
                              className="p-1.5 h-8 w-8 text-brand hover:bg-brand/10"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                            </Button>
                          )}

                          {/* Unpublish (if published) */}
                          {post.status === 'published' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUnpublish(post)}
                              title="Unpublish (revert to draft)"
                              className="p-1.5 h-8 w-8 text-amber-600 hover:bg-amber-50"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </Button>
                          )}

                          {/* Trash or Restore */}
                          {isTrashed ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRestore(post)}
                                title="Restore from Trash"
                                className="p-1.5 h-8 w-8 text-emerald-600"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteConfirmPost(post)}
                                title="Permanently Delete"
                                className="p-1.5 h-8 w-8 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleTrash(post)}
                              title="Move to Trash"
                              className="p-1.5 h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalCount > PAGE_SIZE && (
          <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {(currentPage - 1) * PAGE_SIZE + 1} to{' '}
              {Math.min(currentPage * PAGE_SIZE, totalCount)} of {totalCount} posts
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage * PAGE_SIZE >= totalCount}
                onClick={() => setCurrentPage((p) => p + 1)}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Schedule Post Modal */}
      {scheduleModalPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand" />
                Schedule Publication (Asia/Kolkata IST)
              </span>
              <button
                onClick={() => setScheduleModalPost(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Target article: <strong className="text-slate-900 dark:text-white">{scheduleModalPost.title}</strong>
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Choose Scheduled Date &amp; Time in IST (UTC+05:30):
              </label>
              <input
                type="datetime-local"
                value={scheduleIstTime}
                onChange={(e) => setScheduleIstTime(e.target.value)}
                className="w-full p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <p className="text-[11px] text-slate-500">
                Will publish on: <strong>{formatIstDisplay(convertIstToUtc(scheduleIstTime))}</strong>
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setScheduleModalPost(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleConfirmSchedule}>
                Confirm Schedule
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
              <AlertCircle className="w-5 h-5" />
              <span>Permanently Delete Article?</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Are you sure you want to permanently delete <strong>"{deleteConfirmPost.title}"</strong> and all its revision history? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDeleteConfirmPost(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => handlePermanentDelete(deleteConfirmPost)}
              >
                Delete Permanently
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
