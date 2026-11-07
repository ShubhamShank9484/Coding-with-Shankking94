import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Code2, Mail, Lock, Eye, EyeOff, AlertCircle, ArrowRight, ShieldAlert, Database } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Heading } from '@/components/common/Heading';
import { useAuth } from '@/hooks/useAuth';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { signIn, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setAuthError('Please fill in both email and password.');
      setProfileError(null);
      return;
    }

    setIsSubmitting(true);
    setAuthError(null);
    setProfileError(null);

    const { error, user, profile, profileError: profErr } = await signIn(cleanEmail, password);
    setIsSubmitting(false);

    if (error) {
      // Pure Supabase Auth credential / confirmation issue
      let msg = error.message;
      if (msg.toLowerCase().includes('invalid login credentials')) {
        msg = 'Invalid login credentials. Please check your email address and password. If this is a newly registered account, verify that email confirmation is completed in your Supabase Auth project.';
      }
      setAuthError(msg);
      return;
    }

    if (profErr) {
      // Supabase Auth succeeded, but querying public.profiles failed (e.g. RLS policy issue)
      setProfileError(`Authentication succeeded, but failed to load user profile: ${profErr.message}. If this persists, verify Row Level Security (RLS) policies on public.profiles.`);
    }

    if (user) {
      // Smart destination routing:
      // If user is admin and arrived without a referral URL, route directly to /admin
      const explicitFrom = (location.state as { from?: { pathname: string } })?.from?.pathname;
      // Strictly use verified database profile role
      const isAdmin = profile?.role === 'admin';
      const targetDestination = explicitFrom || (isAdmin ? '/admin' : '/dashboard');

      navigate(targetDestination, { replace: true });
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12 px-4">
      {/* Brand Header */}
      <div className="text-center space-y-2 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center mx-auto shadow-brand">
          <Code2 className="w-7 h-7 stroke-[2.2]" />
        </div>
        <Heading as="h1" className="text-3xl text-slate-900 dark:text-white">
          Sign In
        </Heading>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Access your personal learning dashboard and saved questions.
        </p>
      </div>

      {/* Supabase Unconfigured Notice */}
      {!isConfigured && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Supabase Configuration Notice</span>
          </div>
          <p className="leading-relaxed">
            Remote Supabase keys (<code className="bg-amber-100 dark:bg-amber-900/60 px-1 py-0.5 rounded">VITE_SUPABASE_URL</code>) are not yet configured in <code className="bg-amber-100 dark:bg-amber-900/60 px-1 py-0.5 rounded">.env</code>. Review <Link to="/settings" className="underline font-semibold">Setup Guide</Link> to connect your free database.
          </p>
        </div>
      )}

      {/* Login Card */}
      <Card variant="default" className="p-6 sm:p-8 space-y-6">
        {/* Authentication Error Banner */}
        {authError && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{authError}</span>
          </div>
        )}

        {/* Database Profile Fetch Error Banner */}
        {profileError && (
          <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2.5">
            <Database className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span className="leading-relaxed">{profileError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Address */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-brand hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In
            </Button>
          </div>
        </form>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">
          <span>Don&apos;t have an account yet? </span>
          <Link to="/register" className="font-bold text-brand hover:underline">
            Register as a Student
          </Link>
        </div>
      </Card>
    </div>
  );
};
