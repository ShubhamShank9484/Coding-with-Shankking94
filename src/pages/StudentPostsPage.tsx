// ============================================================================
// MODULE 6: Student Content Management Dashboard (/dashboard/my-posts)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Edit3,
  Eye,
  Trash2,
  AlertCircle,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Heading } from '@/components/common/Heading';
import { PostRecord, PostStatus } from '@/types/post';
import {
  getPosts,
  deletePostPermanently,
  formatIstDisplay,
} from '@/services/postService';
import { useAuth } from '@/hooks/useAuth';

type StudentTab = 'all' | 'draft' | 'private' | 'pending_approval' | 'rejected' | 'published';

export const StudentPostsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<StudentTab>('all');
  const [notification, setNotification] = useState<string | null>(null);

  const effectiveAuthorId = user?.id || (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true' ? 'test_student_uuid' : 'author');

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const loadPosts = async () => {
    setIsLoading(true);
    try {
      const response = await getPosts({
        authorId: effectiveAuthorId,
        limit: 100,
      });
      setPosts(response.posts);
    } catch (err: any) {
      console.error('Failed to load student posts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [effectiveAuthorId]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: posts.length,
      published: 0,
      pending_approval: 0,
      draft: 0,
      private: 0,
      rejected: 0,
    };
    posts.forEach((p) => {
      if (counts[p.status] !== undefined) counts[p.status]++;
    });
    return counts;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (activeTab === 'all') return posts;
    return posts.filter((p) => p.status === activeTab);
  }, [posts, activeTab]);

  const handleEdit = (post: PostRecord) => {
    if (post.editor_type === 'form') {
      navigate(`/editor/form?id=${post.id}`);
    } else {
      navigate(`/editor/html?id=${post.id}`);
    }
  };

  const handleDelete = async (post: PostRecord) => {
    if (!window.confirm(`Are you sure you want to delete "${post.title}"?`)) return;
    try {
      await deletePostPermanently(post.id, user?.email);
      showToast(`Deleted "${post.title}".`);
      loadPosts();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const getStatusBadge = (status: PostStatus) => {
    switch (status) {
      case 'published':
        return <Badge variant="success" size="sm">Published</Badge>;
      case 'scheduled':
        return <Badge variant="brand" size="sm">Scheduled</Badge>;
      case 'pending_approval':
        return <Badge variant="warning" size="sm">Under Admin Review</Badge>;
      case 'rejected':
        return <Badge variant="danger" size="sm">Action Required</Badge>;
      case 'private':
        return <Badge variant="info" size="sm">Private</Badge>;
      default:
        return <Badge variant="outline" size="sm">Draft</Badge>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 py-6 px-4 sm:px-6 lg:px-8">
      {/* Toast */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-brand/10 via-brand/5 to-transparent border border-brand/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="md">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Student Author Studio</span>
            </Badge>
            <span className="text-xs text-slate-500 font-mono">
              Articles Created: {posts.length}
            </span>
          </div>

          <Heading as="h1" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
            My Articles &amp; Submissions
          </Heading>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
            Write coding articles, save working drafts, review administrator feedback, and submit your content for publication.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to="/editor/form">
            <Button variant="outline" size="sm" leftIcon={<Edit3 className="w-4 h-4 text-brand" />}>
              Form Editor
            </Button>
          </Link>

          <Link to="/editor/html">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              className="shadow-brand font-bold"
            >
              Write New Article
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800 text-xs">
        {[
          { key: 'all', label: 'All Articles', count: statusCounts.all },
          { key: 'published', label: 'Published', count: statusCounts.published },
          { key: 'pending_approval', label: 'Under Review', count: statusCounts.pending_approval },
          { key: 'rejected', label: 'Needs Revision', count: statusCounts.rejected },
          { key: 'draft', label: 'Drafts', count: statusCounts.draft },
          { key: 'private', label: 'Private', count: statusCounts.private },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as StudentTab)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl font-bold transition-all border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-brand text-brand bg-brand-light/30 dark:bg-brand-dark-surface'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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

      {/* Articles List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            Loading your articles...
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="p-12 text-center space-y-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <FileText className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                No articles found here.
              </h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Ready to contribute? Write an article using our structured templates or Blogger-style HTML editor.
              </p>
            </div>
            <Link to="/editor/templates">
              <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                Browse Article Templates
              </Button>
            </Link>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <Card
              key={post.id}
              variant="default"
              className={`p-5 sm:p-6 bg-white dark:bg-slate-900 shadow-xs space-y-4 ${
                post.status === 'rejected'
                  ? 'border-red-300 dark:border-red-900/60 bg-red-50/10'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(post.status)}
                    <span className="text-[11px] font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      /{post.slug}
                    </span>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                      {post.editor_type}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {post.title}
                  </h2>

                  {post.excerpt && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {post.excerpt}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {post.category}
                    </span>
                    <span>Updated: {formatIstDisplay(post.updated_at)}</span>
                    {post.status === 'published' && (
                      <span className="text-emerald-600 font-semibold font-mono">
                        {post.view_count || 0} views
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {post.status === 'published' ? (
                    <Link to={`/learn/${post.slug}`} target="_blank">
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        View Live
                      </Button>
                    </Link>
                  ) : post.status === 'rejected' ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleEdit(post)}
                      leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                      className="shadow-brand font-bold"
                    >
                      Edit &amp; Resubmit
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(post)}
                      leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                    >
                      Edit Article
                    </Button>
                  )}

                  {post.status !== 'published' && post.status !== 'pending_approval' && (
                    <button
                      onClick={() => handleDelete(post)}
                      title="Delete draft"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Special Admin Rejection Feedback Banner */}
              {post.status === 'rejected' && post.rejection_reason && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300 space-y-1.5 animate-in fade-in duration-150">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Administrator Feedback &amp; Revision Instructions:</span>
                  </div>
                  <p className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-red-200/60 dark:border-red-800/60 leading-relaxed font-sans">
                    {post.rejection_reason}
                  </p>
                  <p className="text-[11px] text-red-700 dark:text-red-400">
                    Click <strong>"Edit &amp; Resubmit"</strong> above, address the feedback points, and submit your updated article for re-review.
                  </p>
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
