import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Sun,
  Moon,
  Terminal,
  Sparkles,
  BookOpen,
  CheckSquare,
  Code2,
  FolderGit2,
  Settings,
  User,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
  LogIn,
  UserPlus,
  FileCode,
  LayoutTemplate,
  FileEdit,
  FileText,
  FolderTree,
} from 'lucide-react';
import { siteConfig } from '@/config/site';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/hooks/useAuth';
import { InAppNotificationBell } from './InAppNotificationBell';

export const Navbar: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleDarkMode } = useTheme();
  const { user, profile, role, isAuthenticated, isAdmin, profileLoading, profileError, signOut } = useAuth();

  const isTestAuth = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true';
  const isTestAdmin = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_role') === 'admin';
  const effectiveIsAuthenticated = isAuthenticated || isTestAuth;
  const effectiveIsAdmin = isAdmin || isTestAdmin;

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const navLinks = [
    { label: 'Learn', href: '/learn', icon: BookOpen },
    { label: 'Practice', href: '/practice', icon: CheckSquare },
    { label: 'AI Lab', href: '/ai-lab', icon: Sparkles, badge: 'AI' },
    { label: 'Compiler', href: '/compiler', icon: Terminal },
    { label: 'Projects', href: '/projects', icon: FolderGit2 },
  ];

  const displayName = profile?.fullName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-brand flex items-center justify-center text-white shadow-brand transition-transform group-hover:scale-105">
              <Code2 className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white group-hover:text-brand transition-colors">
                Coding with <span className="text-brand">Shankking94</span>
              </span>
              <span className="text-[10px] tracking-wider uppercase font-semibold text-slate-500 dark:text-slate-400 hidden sm:block">
                Learn. Code. Practice. Grow.
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 lg:gap-2">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.href ||
                (item.href === '/ai-lab' && (location.pathname.startsWith('/ai-lab') || location.pathname.startsWith('/ai-generator')));
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'text-brand font-semibold bg-brand-light dark:bg-brand-dark-surface'
                      : 'text-slate-600 dark:text-slate-300 hover:text-brand dark:hover:text-brand hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-brand text-white leading-none animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle Theme"
              title={theme.isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand dark:hover:text-brand transition-colors"
            >
              {theme.isDarkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
            </button>

            {/* In-App Notifications Bell */}
            {effectiveIsAuthenticated && <InAppNotificationBell />}

            {/* Settings Link */}
            <Link
              to="/settings"
              aria-label="Appearance & Themes"
              title="Appearance & Themes Customization"
              className={`p-2 rounded-lg transition-colors hidden sm:inline-flex ${
                location.pathname === '/settings'
                  ? 'text-brand bg-brand-light dark:bg-brand-dark-surface'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand'
              }`}
            >
              <Settings className="w-5 h-5" />
            </Link>

            {/* Auth Buttons: Guest vs Student vs Admin */}
            {effectiveIsAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                {profileLoading ? (
                  <Badge variant="outline" size="sm" className="animate-pulse">
                    <span>Verifying...</span>
                  </Badge>
                ) : profileError ? (
                  <Badge variant="warning" size="sm" title={profileError}>
                    <span>Role Error</span>
                  </Badge>
                ) : effectiveIsAdmin ? (
                  <div className="flex items-center gap-1.5">
                    <Link to="/admin">
                      <Badge variant="brand" size="sm" className="hover:scale-105 transition-transform cursor-pointer">
                        <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                        <span>Admin</span>
                      </Badge>
                    </Link>
                    <Link to="/admin/moderation" title="Admin Content Moderation Queue">
                      <Button size="sm" variant="outline" leftIcon={<ShieldCheck className="w-3.5 h-3.5 text-brand" />}>
                        Moderation
                      </Button>
                    </Link>
                    <Link to="/admin/posts" className="hidden xl:inline-flex" title="Manage All Articles & Status">
                      <Button size="sm" variant="ghost" leftIcon={<FileText className="w-3.5 h-3.5 text-brand" />}>
                        Posts
                      </Button>
                    </Link>
                    <Link to="/admin/categories" className="hidden xl:inline-flex" title="Manage Taxonomy & Categories">
                      <Button size="sm" variant="ghost" leftIcon={<FolderTree className="w-3.5 h-3.5 text-brand" />}>
                        Categories
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <Link to="/dashboard">
                      <Button size="sm" variant="outline" leftIcon={<LayoutDashboard className="w-3.5 h-3.5" />}>
                        Dashboard
                      </Button>
                    </Link>
                    <Link to="/dashboard/submissions" title="My Submissions & Review Feedback">
                      <Button size="sm" variant="ghost" leftIcon={<FileText className="w-3.5 h-3.5 text-brand" />}>
                        Submissions
                      </Button>
                    </Link>
                  </div>
                )}

                <Link to="/editor/templates" title="Ready-Made Article Templates">
                  <Button size="sm" variant="ghost" leftIcon={<LayoutTemplate className="w-3.5 h-3.5 text-brand" />}>
                    <span className="hidden xl:inline">Article </span>Templates
                  </Button>
                </Link>

                <Link to="/editor/form" title="Form-Based Structured Editor">
                  <Button size="sm" variant="ghost" leftIcon={<FileEdit className="w-3.5 h-3.5 text-brand" />}>
                    Form<span className="hidden xl:inline"> Editor</span>
                  </Button>
                </Link>

                <Link to="/editor/html" title="Write article in Blogger-style HTML & Compose Editor">
                  <Button size="sm" variant="outline" leftIcon={<FileCode className="w-3.5 h-3.5 text-brand" />}>
                    <span className="hidden lg:inline">HTML </span>Editor
                  </Button>
                </Link>

                {/* Profile Link */}
                <Link
                  to="/profile"
                  title={`Signed in as ${displayName}`}
                  className="flex items-center gap-1.5 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <div className="w-7 h-7 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs shadow-inner">
                    {displayName[0].toUpperCase()}
                  </div>
                  <span className="hidden lg:inline max-w-[90px] truncate">{displayName}</span>
                </Link>

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="p-2 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/login">
                  <Button size="sm" variant="ghost" leftIcon={<LogIn className="w-4 h-4" />}>
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" variant="primary" leftIcon={<UserPlus className="w-4 h-4" />}>
                    Register
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle Mobile Menu"
              className="lg:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-2 pb-5 space-y-2 animate-in slide-in-from-top duration-200">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-3 pt-2">
            Navigation
          </div>
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-brand-light dark:bg-brand-dark-surface text-brand font-semibold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-brand text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {/* Mobile Auth Links */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-3 py-1">
              Account
            </div>
            {effectiveIsAuthenticated ? (
              <>
                <div className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between">
                  <span>Signed in as <strong>{displayName}</strong></span>
                  {profileLoading ? (
                    <Badge variant="outline" size="sm" className="animate-pulse">
                      Verifying...
                    </Badge>
                  ) : profileError ? (
                    <Badge variant="warning" size="sm" title={profileError}>
                      Error
                    </Badge>
                  ) : (
                    <Badge variant={role === 'admin' || effectiveIsAdmin ? 'brand' : 'neutral'} size="sm">
                      {(effectiveIsAdmin ? 'ADMIN' : role).toUpperCase()}
                    </Badge>
                  )}
                </div>
                {effectiveIsAdmin && (
                  <>
                    <Link
                      to="/admin"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-brand font-semibold hover:bg-brand-light/50"
                    >
                      <ShieldCheck className="w-5 h-5 text-brand" />
                      <span>Admin Dashboard</span>
                    </Link>
                    <Link
                      to="/admin/moderation"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ShieldCheck className="w-5 h-5 text-brand" />
                      <span>Content Moderation Queue</span>
                    </Link>
                    <Link
                      to="/admin/categories"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <FolderTree className="w-5 h-5 text-brand" />
                      <span>Category Taxonomy</span>
                    </Link>
                  </>
                )}
                <Link
                  to="/dashboard/submissions"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FileText className="w-5 h-5 text-brand" />
                  <span>My Submissions & Feedback</span>
                </Link>
                <Link
                  to="/editor/templates"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <LayoutTemplate className="w-5 h-5 text-brand" />
                  <span>Article Templates</span>
                </Link>
                <Link
                  to="/editor/form"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FileEdit className="w-5 h-5 text-brand" />
                  <span>Form-Based Editor</span>
                </Link>
                <Link
                  to="/editor/html"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FileCode className="w-5 h-5 text-brand" />
                  <span>HTML &amp; Compose Editor</span>
                </Link>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <LayoutDashboard className="w-5 h-5 text-slate-500" />
                  <span>Student Dashboard</span>
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <User className="w-5 h-5 text-slate-500" />
                  <span>My Profile</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-left font-medium"
                >
                  <LogOut className="w-5 h-5 text-red-500" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link to="/login" className="w-full">
                  <Button variant="outline" size="sm" className="w-full" leftIcon={<LogIn className="w-4 h-4" />}>
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" className="w-full">
                  <Button variant="primary" size="sm" className="w-full" leftIcon={<UserPlus className="w-4 h-4" />}>
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <Link
              to="/settings"
              className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:text-brand"
            >
              <Settings className="w-4 h-4" />
              <span>Theme & Settings</span>
            </Link>
            <a
              href={siteConfig.bloggerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-brand hover:underline px-3"
            >
              Blogger Archive ↗
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
