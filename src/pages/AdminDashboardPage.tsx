import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, FileText, CheckCircle2, AlertTriangle, Key, Terminal, FileCode, Clock, FolderTree } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { CodeBlock } from '@/components/common/CodeBlock';
import { useAuth } from '@/hooks/useAuth';
import { getPosts } from '@/services/postService';
import { getCategoryStats } from '@/services/categoryService';
import { CategoryStats } from '@/types/category';

export const AdminDashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [totalArticles, setTotalArticles] = useState<number>(0);
  const [pendingApprovals, setPendingApprovals] = useState<number>(0);
  const [categoryStats, setCategoryStats] = useState<CategoryStats | null>(null);

  useEffect(() => {
    getPosts({ limit: 1000 }).then((res) => {
      setTotalArticles(res.posts.filter((p) => !p.deleted_at && p.status !== 'trashed').length);
      setPendingApprovals(res.posts.filter((p) => p.status === 'pending_approval').length);
    });
    getCategoryStats().then(setCategoryStats);
  }, []);

  const adminSqlSample = `-- Step 1: Promote an authenticated student to administrator:
UPDATE public.profiles
SET role = 'admin'
WHERE email = '${user?.email || 'admin@example.com'}';

-- Step 2: Verify role assignment:
SELECT id, email, role, created_at FROM public.profiles WHERE role = 'admin';`;

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-6">
      {/* Header */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-transparent border border-brand/30 space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant="brand" size="md">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Administrator Control Suite</span>
          </Badge>
          <span className="text-xs text-slate-500 font-mono">
            Auth ID: {user?.id}
          </span>
        </div>

        <Heading as="h1" className="text-3xl sm:text-4xl text-slate-900 dark:text-white">
          Admin Dashboard
        </Heading>

        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          Welcome, <strong className="text-slate-900 dark:text-white">{profile?.fullName || user?.email}</strong>. You have full administrative access to manage educational content, student submissions, taxonomy, and system defaults.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link to="/admin/posts">
            <Button size="sm" variant="primary" leftIcon={<FileText className="w-4 h-4" />}>
              Manage Articles ({totalArticles})
            </Button>
          </Link>
          <Link to="/admin/moderation">
            <Button size="sm" variant="outline" leftIcon={<Clock className="w-4 h-4 text-amber-500" />}>
              Moderation Queue ({pendingApprovals})
            </Button>
          </Link>
          <Link to="/admin/categories">
            <Button size="sm" variant="outline" leftIcon={<FolderTree className="w-4 h-4 text-brand" />}>
              Manage Categories ({categoryStats ? categoryStats.totalCategories : '8'})
            </Button>
          </Link>
          <Link to="/editor/html">
            <Button size="sm" variant="ghost" leftIcon={<FileCode className="w-4 h-4 text-brand" />}>
              HTML Editor
            </Button>
          </Link>
        </div>
      </div>

      {/* Admin KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/moderation">
          <Card variant="interactive" className="p-5 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Pending Approvals
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{pendingApprovals}</div>
            <div className="text-[11px] text-amber-600 font-semibold">Moderation Queue Active</div>
          </Card>
        </Link>

        <Link to="/admin/posts">
          <Card variant="interactive" className="p-5 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Articles
              </span>
              <div className="w-8 h-8 rounded-lg bg-orange-100 text-brand flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{totalArticles}</div>
            <div className="text-[11px] text-slate-400">Content repository active</div>
          </Card>
        </Link>

        <Link to="/admin/categories">
          <Card variant="interactive" className="p-5 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Categories &amp; Topics
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <FolderTree className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {categoryStats ? categoryStats.totalCategories : 8}
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold">
              {categoryStats ? `${categoryStats.totalSubcategories} subcategories` : 'Active Taxonomy'}
            </div>
          </Card>
        </Link>

        <Card variant="default" className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Security Status
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-600">Active</div>
          <div className="text-[11px] text-slate-400">PostgreSQL RLS Protected</div>
        </Card>
      </div>

      {/* Security Guidance: Promoting Admins */}
      <Card variant="default" className="p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-brand flex items-center justify-center">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Administrator Setup & Role Management
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Role escalation is strictly blocked at the database level. Admin access can only be granted via trusted SQL.
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          To promote any student account to an administrator, execute the following SQL command inside your <strong>Supabase SQL Editor</strong>:
        </p>

        <CodeBlock
          code={adminSqlSample}
          language="sql"
          filename="assign_admin_role.sql"
          showLineNumbers={true}
        />
      </Card>

      {/* Admin Modules Roadmap Notice */}
      <Card variant="subtle" className="p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-brand" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Roadmap Note: Module 21 (Comprehensive Admin Dashboard)
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Full management interfaces for HTML/Form post publishing, student moderation queues, category taxonomies, and AI usage logs will be expanded in accordance with the 22-module roadmap.
        </p>
      </Card>
    </div>
  );
};
