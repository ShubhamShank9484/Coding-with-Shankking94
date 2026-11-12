import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Sparkles,
  Bookmark,
  User,
  Clock,
  ShieldCheck,
  ArrowRight,
  Terminal,
  FileCode,
  LayoutTemplate,
  FileEdit,
  FileText,
} from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { useAuth } from '@/hooks/useAuth';
import { getPosts } from '@/services/postService';

export const DashboardPage: React.FC = () => {
  const { user, profile, role, profileLoading, profileError, refreshProfile, isAdmin } = useAuth();
  const [articleCount, setArticleCount] = useState<number>(0);
  const [pendingCount, setPendingCount] = useState<number>(0);

  const effectiveAuthorId = user?.id || (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true' ? 'test_student_uuid' : undefined);

  useEffect(() => {
    if (effectiveAuthorId) {
      getPosts({ authorId: effectiveAuthorId, limit: 100 }).then((res) => {
        setArticleCount(res.posts.length);
        setPendingCount(res.posts.filter((p) => p.status === 'pending_approval').length);
      });
    }
  }, [effectiveAuthorId]);

  const displayName = profile?.fullName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-6">
      {/* Database Profile Fetch Error Notice */}
      {profileError && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <Clock className="w-4 h-4 text-red-600" />
              Failed to load profile directly from PostgreSQL database
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refreshProfile()}
            >
              Retry
            </Button>
          </div>
          <p className="leading-relaxed">{profileError}</p>
          <p className="text-[11px] text-slate-500 font-mono">
            Auth User UUID: {user?.id}
          </p>
        </div>
      )}

      {/* Admin Notice on Student Dashboard */}
      {isAdmin && (
        <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-brand/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-brand font-semibold">
            <ShieldCheck className="w-5 h-5 text-brand shrink-0" />
            <span>You are logged in with verified <strong>Administrator</strong> privileges.</span>
          </div>
          <Link to="/admin">
            <Button size="sm" variant="primary" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Open Admin Dashboard
            </Button>
          </Link>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-brand/10 via-brand/5 to-transparent border border-brand/20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="md">
              {isAdmin ? 'Administrator Portal' : 'Student Dashboard'}
            </Badge>
            {profileLoading ? (
              <Badge variant="outline" size="sm" className="animate-pulse">
                Role: Verifying...
              </Badge>
            ) : profileError ? (
              <Badge variant="warning" size="sm">
                Role: Error
              </Badge>
            ) : (
              <Badge variant={isAdmin ? 'brand' : 'outline'} size="sm">
                Role: {role.toUpperCase()}
              </Badge>
            )}
          </div>
          <span className="text-xs text-slate-500 font-mono">
            UUID: {user?.id.slice(0, 8)}...
          </span>
        </div>

        <Heading as="h1" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
          Welcome back, <span className="text-brand">{displayName}</span>!
        </Heading>

        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          Track your coding journey, test your skills in the practice arena, and review AI-generated challenges all in one place.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link to="/dashboard/submissions">
            <Button size="sm" variant="primary" leftIcon={<FileText className="w-4 h-4" />}>
              Submissions &amp; Review {pendingCount > 0 ? `(${articleCount} • ${pendingCount} in review)` : `(${articleCount})`}
            </Button>
          </Link>
          <Link to="/dashboard/my-posts">
            <Button size="sm" variant="outline" leftIcon={<FileText className="w-4 h-4 text-brand" />}>
              My Articles
            </Button>
          </Link>
          <Link to="/practice">
            <Button size="sm" variant="secondary" leftIcon={<CheckSquare className="w-4 h-4" />}>
              Practice MCQs
            </Button>
          </Link>
          <Link to="/ai-generator">
            <Button size="sm" variant="secondary" leftIcon={<Sparkles className="w-4 h-4 text-brand" />}>
              AI Generator
            </Button>
          </Link>
          <Link to="/compiler">
            <Button size="sm" variant="outline" leftIcon={<Terminal className="w-4 h-4" />}>
              Online Compiler
            </Button>
          </Link>
          <Link to="/editor/templates">
            <Button size="sm" variant="outline" leftIcon={<LayoutTemplate className="w-4 h-4 text-brand" />}>
              Article Templates
            </Button>
          </Link>
          <Link to="/editor/form">
            <Button size="sm" variant="outline" leftIcon={<FileEdit className="w-4 h-4 text-brand" />}>
              Form Editor
            </Button>
          </Link>
          <Link to="/editor/html">
            <Button size="sm" variant="outline" leftIcon={<FileCode className="w-4 h-4 text-brand" />}>
              HTML Editor
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Attempted Tests
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-brand flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">0</div>
          <div className="text-[11px] text-slate-400">Integrated in Module 13 (MCQ Arena)</div>
        </Card>

        <Card variant="default" className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              AI Questions
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">0</div>
          <div className="text-[11px] text-slate-400">Integrated in Module 11 (AI Agent)</div>
        </Card>

        <Card variant="default" className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Saved Questions
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
              <Bookmark className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">0</div>
          <div className="text-[11px] text-slate-400">Integrated in Module 14 (Bookmarks)</div>
        </Card>

        <Card variant="default" className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Mistakes Notebook
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">0</div>
          <div className="text-[11px] text-slate-400">Integrated in Module 15 (Analytics)</div>
        </Card>
      </div>

      {/* Quick Access Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card variant="interactive" className="p-6 space-y-3 group">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-brand flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <Badge variant="brand" size="sm">Learning Hub</Badge>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors">
            Explore Programming Knowledge
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Browse structured tutorials on Java, Python, DSA, OS, DBMS, and Networks with syntax-highlighted solutions.
          </p>
          <div className="pt-2">
            <Link to="/learn" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
              <span>Go to Learning Hub</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </Card>

        <Card variant="interactive" className="p-6 space-y-3 group">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-brand flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <Badge variant="brand" size="sm">Profile</Badge>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors">
            Manage Account & Preferences
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Update your profile display name, avatar, and customize accent colors or heading typography styles.
          </p>
          <div className="pt-2">
            <Link to="/profile" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
              <span>View Account Details</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Security Assurance */}
      <Card variant="subtle" className="p-5 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
        <span>
          Your account is secured with Supabase Auth and Row Level Security. All private notes and progress are protected.
        </span>
      </Card>
    </div>
  );
};
