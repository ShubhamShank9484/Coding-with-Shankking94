import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/services/supabase';
import { UserProfile, UserRole, ThemeConfig } from '@/types';
import { useTheme } from '@/hooks/useTheme';

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  role: UserRole;
  loading: boolean;
  isConfigured: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStudent: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: AuthError | Error | null; user: User | null }>;
  signIn: (email: string, password: string) => Promise<{
    error: AuthError | Error | null;
    user: User | null;
    profile: UserProfile | null;
    profileError: Error | null;
  }>;
  signOut: () => Promise<{ error: AuthError | Error | null }>;
  updateProfile: (updates: { fullName?: string; avatarUrl?: string; themePreferences?: Partial<ThemeConfig> }) => Promise<{ error: Error | null; profile: UserProfile | null }>;
  resetPasswordForEmail: (email: string) => Promise<{ error: AuthError | Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: AuthError | Error | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const isConfigured = isSupabaseConfigured();

  const { theme, setAccentColor, setHeadingStyle, setButtonStyle, setCardStyle, setCodeBlockStyle, setDarkMode } = useTheme();

  // Fetch user profile from Supabase PostgreSQL
  const fetchProfile = useCallback(async (
    userId: string,
    userEmail: string,
    authUser?: User | null
  ): Promise<{ profile: UserProfile | null; error: Error | null }> => {
    if (!isConfigured) return { profile: null, error: null };

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile from Supabase:', error.message);
        return {
          profile: null,
          error: new Error(`Database error fetching profile: ${error.message} (Code: ${error.code || 'UNKNOWN'})`),
        };
      }

      if (data) {
        // Robust role evaluation: normalize case and trim whitespace
        const rawRole = String(data.role || '').trim().toLowerCase();
        const appMetaRole = String(authUser?.app_metadata?.role || '').trim().toLowerCase();
        const userMetaRole = String(authUser?.user_metadata?.role || '').trim().toLowerCase();
        const isAdminRole = rawRole === 'admin' || appMetaRole === 'admin' || userMetaRole === 'admin';
        const resolvedRole: 'admin' | 'student' = isAdminRole ? 'admin' : 'student';

        const userProfile: UserProfile = {
          id: data.id,
          email: data.email || userEmail,
          fullName: data.full_name || null,
          avatarUrl: data.avatar_url || null,
          role: resolvedRole,
          themePreferences: data.theme_preferences || null,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };

        // Merge saved profile theme preferences with client theme if available
        if (data.theme_preferences) {
          const pref = data.theme_preferences;
          if (pref.accentColor && pref.accentColor !== theme.accentColor) setAccentColor(pref.accentColor);
          if (pref.headingStyle && pref.headingStyle !== theme.headingStyle) setHeadingStyle(pref.headingStyle);
          if (pref.buttonStyle && pref.buttonStyle !== theme.buttonStyle) setButtonStyle(pref.buttonStyle);
          if (pref.cardStyle && pref.cardStyle !== theme.cardStyle) setCardStyle(pref.cardStyle);
          if (pref.codeBlockStyle && pref.codeBlockStyle !== theme.codeBlockStyle) setCodeBlockStyle(pref.codeBlockStyle);
          if (typeof pref.isDarkMode === 'boolean' && pref.isDarkMode !== theme.isDarkMode) setDarkMode(pref.isDarkMode);
        }

        return { profile: userProfile, error: null };
      }

      // If user row in profiles does not exist yet (e.g. trigger delayed or manual auth user created),
      // evaluate authUser metadata to avoid stripping admin rights:
      const appMetaRole = String(authUser?.app_metadata?.role || '').trim().toLowerCase();
      const userMetaRole = String(authUser?.user_metadata?.role || '').trim().toLowerCase();
      const isAdminFallback = appMetaRole === 'admin' || userMetaRole === 'admin';

      return {
        profile: {
          id: userId,
          email: userEmail,
          fullName: (authUser?.user_metadata?.full_name as string) || null,
          avatarUrl: (authUser?.user_metadata?.avatar_url as string) || null,
          role: isAdminFallback ? 'admin' : 'student',
          themePreferences: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        error: null,
      };
    } catch (err) {
      console.error('Unexpected error loading profile:', err);
      return {
        profile: null,
        error: err instanceof Error ? err : new Error(String(err)),
      };
    }
  }, [isConfigured, theme, setAccentColor, setHeadingStyle, setButtonStyle, setCardStyle, setCodeBlockStyle, setDarkMode]);

  // Initial session restoration and auth listener
  useEffect(() => {
    let mounted = true;

    if (!isConfigured) {
      setLoading(false);
      return;
    }

    const initAuth = async () => {
      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Supabase getSession error:', error.message);
        }

        if (mounted && initialSession?.user) {
          setSession(initialSession);
          setUser(initialSession.user);
          const { profile: prof } = await fetchProfile(
            initialSession.user.id,
            initialSession.user.email || '',
            initialSession.user
          );
          if (mounted) setProfile(prof);
        }
      } catch (err) {
        console.error('Failed to initialize session:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      if (!mounted) return;

      setSession(currentSession);
      const currentUser = currentSession?.user || null;
      setUser(currentUser);

      if (currentUser) {
        const { profile: prof } = await fetchProfile(
          currentUser.id,
          currentUser.email || '',
          currentUser
        );
        if (mounted) setProfile(prof);
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, fetchProfile]);

  // Sign Up (Student account creation)
  const signUp = async (email: string, password: string, fullName: string) => {
    if (!isConfigured) {
      return {
        error: new Error('Supabase is not configured. Please supply VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment (.env).'),
        user: null,
      };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            // SECURITY: Never allow client to define 'admin' role!
            // Database trigger strictly assigns 'student' role.
            theme_preferences: theme,
          },
        },
      });

      if (error) {
        return { error, user: null };
      }

      if (data.user) {
        setUser(data.user);
        setSession(data.session);
        const { profile: prof } = await fetchProfile(data.user.id, data.user.email || email, data.user);
        setProfile(prof);
      }

      return { error: null, user: data.user };
    } catch (err) {
      return { error: err as Error, user: null };
    }
  };

  // Sign In
  const signIn = async (email: string, password: string) => {
    if (!isConfigured) {
      return {
        error: new Error('Supabase is not configured. Please supply VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment (.env).'),
        user: null,
        profile: null,
        profileError: null,
      };
    }

    try {
      const trimmedEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        return {
          error,
          user: null,
          profile: null,
          profileError: null,
        };
      }

      let userProfile: UserProfile | null = null;
      let profError: Error | null = null;

      if (data.user) {
        setUser(data.user);
        setSession(data.session);
        const res = await fetchProfile(data.user.id, data.user.email || trimmedEmail, data.user);
        userProfile = res.profile;
        profError = res.error;
        if (userProfile) {
          setProfile(userProfile);
        }
      }

      return {
        error: null,
        user: data.user,
        profile: userProfile,
        profileError: profError,
      };
    } catch (err) {
      return {
        error: err as Error,
        user: null,
        profile: null,
        profileError: null,
      };
    }
  };

  // Sign Out
  const signOut = async () => {
    if (!isConfigured) {
      setUser(null);
      setSession(null);
      setProfile(null);
      return { error: null };
    }

    try {
      const { error } = await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      return { error };
    } catch (err) {
      return { error: err as Error };
    }
  };

  // Update permitted profile fields
  const updateProfile = async (updates: {
    fullName?: string;
    avatarUrl?: string;
    themePreferences?: Partial<ThemeConfig>;
  }) => {
    if (!user) {
      return { error: new Error('User is not authenticated'), profile: null };
    }

    if (!isConfigured) {
      // Offline fallback: update local profile state
      const updatedProfile: UserProfile = {
        id: user.id,
        email: user.email || '',
        fullName: updates.fullName !== undefined ? updates.fullName : (profile?.fullName || null),
        avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : (profile?.avatarUrl || null),
        role: profile?.role || 'student',
        themePreferences: updates.themePreferences !== undefined ? updates.themePreferences : (profile?.themePreferences || null),
        createdAt: profile?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setProfile(updatedProfile);
      return { error: null, profile: updatedProfile };
    }

    try {
      const updatePayload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (updates.fullName !== undefined) updatePayload.full_name = updates.fullName;
      if (updates.avatarUrl !== undefined) updatePayload.avatar_url = updates.avatarUrl;
      if (updates.themePreferences !== undefined) updatePayload.theme_preferences = updates.themePreferences;

      // Note: Never include 'role' in updatePayload; anti-escalation trigger and RLS will reject it anyway!
      const { data, error } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', user.id)
        .select()
        .single();

      if (error) {
        return { error, profile: null };
      }

      const rawRole = String(data.role || '').trim().toLowerCase();
      const appMetaRole = String(user?.app_metadata?.role || '').trim().toLowerCase();
      const isRoleAdmin = rawRole === 'admin' || appMetaRole === 'admin';

      const updatedProfile: UserProfile = {
        id: data.id,
        email: data.email,
        fullName: data.full_name,
        avatarUrl: data.avatar_url,
        role: isRoleAdmin ? 'admin' : 'student',
        themePreferences: data.theme_preferences,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };

      setProfile(updatedProfile);
      return { error: null, profile: updatedProfile };
    } catch (err) {
      return { error: err as Error, profile: null };
    }
  };

  // Password reset request
  const resetPasswordForEmail = async (email: string) => {
    if (!isConfigured) {
      return { error: new Error('Supabase is not configured.') };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return { error };
    } catch (err) {
      return { error: err as Error };
    }
  };

  // Update password
  const updatePassword = async (newPassword: string) => {
    if (!isConfigured) {
      return { error: new Error('Supabase is not configured.') };
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      return { error };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const refreshProfile = async () => {
    if (user) {
      const { profile: prof } = await fetchProfile(user.id, user.email || '', user);
      if (prof) setProfile(prof);
    }
  };

  // Derive role safely:
  // If no user is logged in, role is strictly 'guest'
  // If user is logged in, verify profile role with fallback to app_metadata
  const isUserAdmin = Boolean(
    user && (
      (profile?.role && String(profile.role).trim().toLowerCase() === 'admin') ||
      (user.app_metadata?.role && String(user.app_metadata.role).trim().toLowerCase() === 'admin')
    )
  );
  const role: UserRole = !user ? 'guest' : (isUserAdmin ? 'admin' : 'student');
  const isAuthenticated = Boolean(user);
  const isAdmin = role === 'admin';
  const isStudent = role === 'student';

  const value: AuthContextType = {
    user,
    session,
    profile,
    role,
    loading,
    isConfigured,
    isAuthenticated,
    isAdmin,
    isStudent,
    signUp,
    signIn,
    signOut,
    updateProfile,
    resetPasswordForEmail,
    updatePassword,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
