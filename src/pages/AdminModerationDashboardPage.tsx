// ============================================================================
// MODULE 9: Admin Moderation Dashboard (/admin/moderation)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Flag,
  Search,
  Eye,
  Edit3,
  Folder,
  User,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Heading } from '@/components/common/Heading';
import { PostRecord } from '@/types/post';
import {
  ModerationTab,
  ModerationStats,
  ArticleReport,
} from '@/types/moderation';
import {
  getModerationStats,
  getArticleReports,
  updateReportStatus,
} from '@/services/moderationService';
import { getPosts, formatIstDisplay } from '@/services/postService';
import { useAuth } from '@/hooks/useAuth';

export const AdminModerationDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab State
  const initialTab = (searchParams.get('tab') as ModerationTab) || 'pending';
  const [activeTab, setActiveTab] = useState<ModerationTab>(initialTab);

  // Data states
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [reports, setReports] = useState<ArticleReport[]>([]);
  const [stats, setStats] = useState<ModerationStats>({
    totalSubmissions: 0,
    pendingReviews: 0,
    inReview: 0,
    changesRequested: 0,
    approvedArticles: 0,
    rejectedArticles: 0,
    reportedArticles: 0,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [statsData, postsResponse, reportsData] = await Promise.all([
        getModerationStats(),
        getPosts({ limit: 1000 }),
        getArticleReports(),
      ]);
      setStats(statsData);
      setPosts(postsResponse.posts.filter((p) => !p.deleted_at && p.status !== 'trashed'));
      setReports(reportsData);
    } catch (err: any) {
      console.error('Failed to load moderation data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTabChange = (tab: ModerationTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setCurrentPage(1);
  };

  // Distinct Categories for Filter
  const distinctCategories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  // Filtered & Sorted Posts based on active Tab
  const filteredPosts = useMemo(() => {
    let result = posts.filter((p) => {
      // Tab matching
      if (activeTab === 'pending') {
        return p.status === 'pending_approval' && (!p.review_status || p.review_status === 'pending');
      }
      if (activeTab === 'in_review') {
        return p.review_status === 'in_review';
      }
      if (activeTab === 'changes_requested') {
        return p.status === 'changes_requested' || p.review_status === 'changes_requested';
      }
      if (activeTab === 'approved') {
        return p.review_status === 'approved' || (p.approved_at && p.status !== 'rejected');
      }
      if (activeTab === 'rejected') {
        return p.status === 'rejected' || p.review_status === 'rejected';
      }
      if (activeTab === 'history') {
        return true;
      }
      return true;
    });

    // Category filter
    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.category === categoryFilter);
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.author?.fullName && p.author.fullName.toLowerCase().includes(q)) ||
          (p.author?.email && p.author.email.toLowerCase().includes(q))
      );
    }

    // Sort by date
    result.sort((a, b) => {
      const dateA = new Date(a.updated_at || a.created_at).getTime();
      const dateB = new Date(b.updated_at || b.created_at).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [posts, activeTab, categoryFilter, searchQuery, sortOrder]);

  // Paginated Results
  const totalPages = Math.ceil(filteredPosts.length / pageSize) || 1;
  const paginatedPosts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPosts.slice(start, start + pageSize);
  }, [filteredPosts, currentPage, pageSize]);

  // Report resolution handler
  const handleResolveReport = async (reportId: string, status: 'resolved' | 'dismissed') => {
    const notes = prompt(`Enter resolution notes for this report (${status}):`) || '';
    try {
      await updateReportStatus(
        reportId,
        status,
        user?.id || 'admin_id',
        notes,
        user?.email
      );
      showToast(`Report marked as ${status}.`);
      loadData();
    } catch (err: any) {
      alert(`Failed to update report: ${err.message}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 py-6 px-4 sm:px-6 lg:px-8">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-slate-900 text-white text-xs shadow-xl flex items-center gap-2 border border-brand animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-brand/10 via-amber-500/5 to-transparent border border-brand/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="md">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              Editorial Moderation Control
            </Badge>
            <span className="text-xs text-slate-500 font-mono">
              Role: ADMINISTRATOR
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={loadData}
              disabled={isLoading}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Link to="/admin">
              <Button size="sm" variant="ghost">
                Back to Admin
              </Button>
            </Link>
          </div>
        </div>

        <Heading as="h1" className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          Admin Moderation & Content Review
        </Heading>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
          Review, evaluate, and moderate student-submitted articles before public publication. Compare revision snapshots, leave section-specific feedback, mark quality checklists, and review user reports.
        </p>
      </div>

      {/* Dynamic Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Total Submissions */}
        <Card
          variant="interactive"
          onClick={() => handleTabChange('history')}
          className={`p-3.5 space-y-1 transition-all ${
            activeTab === 'history' ? 'border-brand ring-1 ring-brand' : ''
          }`}
        >
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Total
          </span>
          <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
            {stats.totalSubmissions}
          </div>
          <div className="text-[10px] text-slate-400">All submissions</div>
        </Card>

        {/* Pending Review */}
        <Card
          variant="interactive"
          onClick={() => handleTabChange('pending')}
          className={`p-3.5 space-y-1 transition-all ${
            activeTab === 'pending' ? 'border-amber-500 ring-1 ring-amber-500' : ''
          }`}
        >
          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Pending
          </span>
          <div className="text-xl font-black text-amber-600 font-mono">
            {stats.pendingReviews}
          </div>
          <div className="text-[10px] text-amber-600/80">Awaiting review</div>
        </Card>

        {/* In Review */}
        <Card
          variant="interactive"
          onClick={() => handleTabChange('in_review')}
          className={`p-3.5 space-y-1 transition-all ${
            activeTab === 'in_review' ? 'border-blue-500 ring-1 ring-blue-500' : ''
          }`}
        >
          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider flex items-center gap-1">
            <Eye className="w-3 h-3" />
            In Review
          </span>
          <div className="text-xl font-black text-blue-600 font-mono">
            {stats.inReview}
          </div>
          <div className="text-[10px] text-blue-600/80">Active evaluation</div>
        </Card>

        {/* Changes Requested */}
        <Card
          variant="interactive"
          onClick={() => handleTabChange('changes_requested')}
          className={`p-3.5 space-y-1 transition-all ${
            activeTab === 'changes_requested' ? 'border-orange-500 ring-1 ring-orange-500' : ''
          }`}
        >
          <span className="text-[10px] font-bold text-orange-600 uppercase tracking-wider flex items-center gap-1">
            <Edit3 className="w-3 h-3" />
            Changes
          </span>
          <div className="text-xl font-black text-orange-600 font-mono">
            {stats.changesRequested}
          </div>
          <div className="text-[10px] text-orange-600/80">Action required</div>
        </Card>

        {/* Approved */}
        <Card
          variant="interactive"
          onClick={() => handleTabChange('approved')}
          className={`p-3.5 space-y-1 transition-all ${
            activeTab === 'approved' ? 'border-emerald-500 ring-1 ring-emerald-500' : ''
          }`}
        >
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Approved
          </span>
          <div className="text-xl font-black text-emerald-600 font-mono">
            {stats.approvedArticles}
          </div>
          <div className="text-[10px] text-emerald-600/80">Ready to publish</div>
        </Card>

        {/* Rejected */}
        <Card
          variant="interactive"
          onClick={() => handleTabChange('rejected')}
          className={`p-3.5 space-y-1 transition-all ${
            activeTab === 'rejected' ? 'border-red-500 ring-1 ring-red-500' : ''
          }`}
        >
          <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Rejected
          </span>
          <div className="text-xl font-black text-red-600 font-mono">
            {stats.rejectedArticles}
          </div>
          <div className="text-[10px] text-red-600/80">With reasons</div>
        </Card>

        {/* Reported Articles */}
        <Card
          variant="interactive"
          onClick={() => handleTabChange('reported')}
          className={`p-3.5 space-y-1 transition-all ${
            activeTab === 'reported' ? 'border-rose-500 ring-1 ring-rose-500' : ''
          }`}
        >
          <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider flex items-center gap-1">
            <Flag className="w-3 h-3" />
            Reports
          </span>
          <div className="text-xl font-black text-rose-600 font-mono">
            {stats.reportedArticles}
          </div>
          <div className="text-[10px] text-rose-600/80">Community flags</div>
        </Card>
      </div>

      {/* Moderation Workflow Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex overflow-x-auto gap-2 text-xs font-semibold">
        {[
          { key: 'pending', label: 'Pending Review', count: stats.pendingReviews },
          { key: 'in_review', label: 'In Review', count: stats.inReview },
          { key: 'changes_requested', label: 'Changes Requested', count: stats.changesRequested },
          { key: 'approved', label: 'Approved', count: stats.approvedArticles },
          { key: 'rejected', label: 'Rejected', count: stats.rejectedArticles },
          { key: 'reported', label: 'Reported Articles', count: stats.reportedArticles },
          { key: 'history', label: 'Review History', count: stats.totalSubmissions },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => handleTabChange(tab.key as ModerationTab)}
            className={`pb-3 px-3.5 flex items-center gap-1.5 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? 'border-brand text-brand font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                activeTab === tab.key
                  ? 'bg-brand/10 text-brand'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab Content: Reported Articles View */}
      {activeTab === 'reported' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
              Public Article Reports ({reports.length})
            </Heading>
            <p className="text-xs text-slate-500">
              User-submitted reports on published educational content
            </p>
          </div>

          {reports.length === 0 ? (
            <div className="py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
              <p className="font-bold text-sm text-slate-700 dark:text-slate-300">Zero active reports</p>
              <p className="text-xs text-slate-500">All published articles are clean and reported items resolved.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 hover:border-rose-300 dark:hover:border-rose-900 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="warning" size="sm">
                        <Flag className="w-3 h-3 mr-1 text-rose-600" />
                        {rep.reason.toUpperCase().replace('_', ' ')}
                      </Badge>
                      <Badge
                        variant={
                          rep.report_status === 'resolved'
                            ? 'neutral'
                            : rep.report_status === 'dismissed'
                            ? 'outline'
                            : 'warning'
                        }
                        size="sm"
                      >
                        Status: {rep.report_status.toUpperCase()}
                      </Badge>
                    </div>
                    <span className="text-slate-400 font-mono text-[11px]">
                      Reported: {formatIstDisplay(rep.created_at)}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Article:</span>
                      <Link
                        to={rep.post?.slug ? `/learn/${rep.post.slug}` : `/admin/moderation/${rep.post_id}`}
                        className="text-brand hover:underline flex items-center gap-1"
                      >
                        {rep.post?.title || `Post #${rep.post_id}`}
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </h4>
                    {rep.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 font-sans border border-slate-100 dark:border-slate-800">
                        "{rep.description}"
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="text-slate-500">
                      Reporter: <strong>{rep.reporter?.fullName || rep.reporter?.email || 'Anonymous'}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <Link to={`/admin/moderation/${rep.post_id}`}>
                        <Button size="sm" variant="outline" leftIcon={<Eye className="w-3 h-3 text-brand" />}>
                          Open Review
                        </Button>
                      </Link>
                      {rep.report_status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleResolveReport(rep.id, 'resolved')}
                          >
                            Resolve Report
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleResolveReport(rep.id, 'dismissed')}
                          >
                            Dismiss
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Standard Submissions Queue */
        <div className="space-y-4">
          {/* Search, Filter & Bulk Toolbar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by article title, slug, or student..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-brand"
              />
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                <option value="all">All Categories</option>
                {distinctCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Toggle */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              leftIcon={<ArrowUpDown className="w-3.5 h-3.5" />}
            >
              {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </Button>
          </div>

          {/* Submissions Table / Cards */}
          {paginatedPosts.length === 0 ? (
            <div className="py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <CheckCircle2 className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
              <p className="font-bold text-sm text-slate-700 dark:text-slate-300">
                No submissions in "{activeTab.replace('_', ' ')}"
              </p>
              <p className="text-xs text-slate-500">
                Try selecting another tab or clear your search filters.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedPosts.map((post) => (
                <div
                  key={post.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand/40 transition-all space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1 min-w-[260px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="brand" size="sm">
                          <Folder className="w-3 h-3 mr-1" />
                          {post.category}
                        </Badge>
                        {post.subcategory && (
                          <Badge variant="neutral" size="sm">
                            {post.subcategory}
                          </Badge>
                        )}
                        <Badge
                          variant={
                            post.status === 'published'
                              ? 'brand'
                              : post.status === 'pending_approval'
                              ? 'warning'
                              : post.status === 'changes_requested'
                              ? 'neutral'
                              : post.status === 'rejected'
                              ? 'danger'
                              : 'outline'
                          }
                          size="sm"
                        >
                          {post.status.toUpperCase().replace('_', ' ')}
                        </Badge>
                        <Badge variant="outline" size="sm">
                          {post.editor_type === 'form' ? 'FORM TEMPLATE' : 'HTML EDITOR'}
                        </Badge>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white hover:text-brand transition-colors">
                        <Link to={`/admin/moderation/${post.id}`}>
                          {post.title}
                        </Link>
                      </h3>

                      {post.excerpt && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 font-sans">
                          {post.excerpt}
                        </p>
                      )}
                    </div>

                    {/* Quick Action Buttons */}
                    <div className="flex items-center gap-2 self-start">
                      <Link to={`/admin/moderation/${post.id}`}>
                        <Button size="sm" variant="primary" leftIcon={<Eye className="w-3.5 h-3.5" />}>
                          Open Review
                        </Button>
                      </Link>
                      <Link to={`/learn/${post.slug}?preview=true`}>
                        <Button size="sm" variant="outline" leftIcon={<ExternalLink className="w-3.5 h-3.5 text-brand" />}>
                          Preview
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 font-sans">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        Student: <strong className="text-slate-900 dark:text-white">{post.author?.fullName || 'Student Author'}</strong> ({post.author?.email || 'student@example.com'})
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-mono text-[11px]">
                        Submitted: {formatIstDisplay(post.created_at)}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <span className="font-mono text-[11px]">
                        Last Updated: {formatIstDisplay(post.updated_at)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 text-xs">
              <span className="text-slate-500">
                Showing {(currentPage - 1) * pageSize + 1} to{' '}
                {Math.min(currentPage * pageSize, filteredPosts.length)} of {filteredPosts.length} submissions
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Previous
                </Button>
                <span className="px-3 py-1 font-mono font-bold text-slate-700 dark:text-slate-300">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
