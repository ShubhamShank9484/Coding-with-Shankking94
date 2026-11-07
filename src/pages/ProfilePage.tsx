import React, { useState } from 'react';
import { User, Mail, Shield, Calendar, LogOut, Check, AlertCircle, Edit3, Save, X, ExternalLink, Key, RefreshCw } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const { user, profile, role, profileLoading, profileError, refreshProfile, signOut, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.fullName || user?.user_metadata?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || user?.user_metadata?.avatar_url || '');
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);

    const { error } = await updateProfile({
      fullName: fullName.trim(),
      avatarUrl: avatarUrl.trim(),
    });

    setIsSaving(false);

    if (error) {
      setStatusMessage({ type: 'error', text: error.message || 'Failed to update profile.' });
    } else {
      setStatusMessage({ type: 'success', text: 'Profile successfully updated!' });
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setFullName(profile?.fullName || user?.user_metadata?.full_name || '');
    setAvatarUrl(profile?.avatarUrl || user?.user_metadata?.avatar_url || '');
    setIsEditing(false);
    setStatusMessage(null);
  };

  const formattedDate = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Recently';

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="brand" size="md">
              <User className="w-3.5 h-3.5" />
              <span>User Account</span>
            </Badge>
            {profileLoading ? (
              <Badge variant="outline" size="sm" className="animate-pulse">
                Verifying Database Role...
              </Badge>
            ) : profileError ? (
              <Badge variant="warning" size="sm">
                Role Error
              </Badge>
            ) : (
              <Badge variant={role === 'admin' ? 'brand' : 'neutral'} size="sm">
                Role: {role.toUpperCase()}
              </Badge>
            )}
          </div>
          <Heading as="h1" className="text-3xl text-slate-900 dark:text-white">
            My Profile
          </Heading>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage your account credentials and personal preferences.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              leftIcon={<Edit3 className="w-4 h-4" />}
            >
              Edit Profile
            </Button>
          )}
          <Button
            variant="danger"
            size="sm"
            onClick={handleLogout}
            leftIcon={<LogOut className="w-4 h-4" />}
          >
            Sign Out
          </Button>
        </div>
      </div>

      {/* Database Profile Fetch Error Notice */}
      {profileError && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <AlertCircle className="w-4 h-4 text-red-600" />
              Failed to load profile directly from PostgreSQL database
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refreshProfile()}
              leftIcon={<RefreshCw className="w-3 h-3" />}
            >
              Retry
            </Button>
          </div>
          <p className="leading-relaxed">{profileError}</p>
          <p className="text-[11px] text-slate-500 font-mono">
            Auth User UUID: <code className="bg-red-100 dark:bg-red-900/60 px-1 py-0.5 rounded text-red-900 dark:text-red-100">{user?.id}</code>
          </p>
        </div>
      )}

      {statusMessage && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
          }`}
        >
          {statusMessage.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Profile Info Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Role */}
        <Card variant="default" className="p-6 text-center space-y-4">
          <div className="relative mx-auto w-24 h-24 rounded-full overflow-hidden border-4 border-brand bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-brand font-bold text-3xl shadow-brand">
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName || 'User Avatar'}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <span>{(profile?.fullName || user?.email || 'U')[0].toUpperCase()}</span>
            )}
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {profile?.fullName || 'User Profile'}
            </h2>
            <p className="text-xs text-slate-500 font-mono truncate">
              {user?.email}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2">
            <Shield className="w-4 h-4 text-brand" />
            <span className="text-xs font-semibold capitalize text-slate-700 dark:text-slate-300">
              {profileLoading ? 'Verifying...' : `${role} Account`}
            </span>
          </div>

          {role === 'admin' && (
            <div className="p-2.5 rounded-lg bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/40 text-[11px] text-orange-900 dark:text-orange-200">
              ⭐ Administrator permissions enabled for website content management.
            </div>
          )}
        </Card>

        {/* Right Column: Account Details & Edit Form */}
        <Card variant="default" className="md:col-span-2 p-6 sm:p-8 space-y-6">
          {!isEditing ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Account Details
                </h2>
                <Badge variant="brand" size="sm">Active</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-brand" />
                    Authenticated Supabase User UUID
                  </span>
                  <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 break-all select-all">
                    {user?.id}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-brand" />
                    Full Name
                  </span>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {profile?.fullName || 'Not provided'}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-brand" />
                    Email Address
                  </span>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {user?.email}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-brand" />
                    Assigned Role
                  </span>
                  <div className="flex items-center gap-2">
                    {profileLoading ? (
                      <Badge variant="outline" size="sm" className="animate-pulse">
                        Verifying...
                      </Badge>
                    ) : profileError ? (
                      <Badge variant="warning" size="sm">
                        Database Error
                      </Badge>
                    ) : (
                      <Badge variant={role === 'admin' ? 'brand' : 'neutral'} size="sm">
                        {role.toUpperCase()}
                      </Badge>
                    )}
                    <span className="text-[11px] text-slate-400">
                      (Direct from public.profiles)
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-brand" />
                    Joined On
                  </span>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {formattedDate}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/settings')}
                  leftIcon={<ExternalLink className="w-4 h-4" />}
                >
                  Theme Preferences
                </Button>
                {role === 'admin' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('/admin')}
                  >
                    Open Admin Dashboard
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Profile Information
                </h2>
                <span className="text-xs text-slate-500">Update your details</span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Profile Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://example.com/avatar.png"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Account Role
                  </label>
                  <div className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 flex items-center justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 capitalize">{role}</span>
                    <span className="text-[11px] text-slate-400">Locked (Admin role is assigned via SQL)</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSaving}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Changes
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={handleCancel}
                  leftIcon={<X className="w-4 h-4" />}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
