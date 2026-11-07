import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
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
  profileLoading: boolean;
  profileError: string | null;
  isRoleResolved: boolean;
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
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const isConfigured = isSupabaseConfigured();

  const { theme, setAccentColor, setHeadingStyle, setButtonStyle, setCardStyle, setCodeBlockStyle, setDarkMode } = useTheme();

  // Stable ref for theme methods so fetchProfile doesn't re-trigger effects
  const themeMethodsRef = useRef({
    setAccentColor,
    setHeadingStyle,
    setButtonStyle,
    setCardStyle,
    setCodeBlockStyle,
    setDarkMode,
  });
  themeMethodsRef.current = {
    setAccentColor,
    setHeadingStyle,
    setButtonStyle,
    setCardStyle,
    setCodeBlockStyle,
    setDarkMode,
  };

  // Monotonic sequence ID to prevent asynchronous race conditions from overwriting profile state
  const fetchSeqRef = useRef<number>(0);

  // Fetch user profile from Supabase PostgreSQL directly using authenticated user UUID
  const fetchProfile = useCallback(async (
    userId: string,
    userEmail: string
  ): Promise<{ profile: UserProfile | null; error: Error | null }> => {
    if (!isConfigured) return { profile: null, error: null };

    console.log(`[AUTH-DIAGNOSTIC] Fetching profile from public.profiles for userId: ${userId} (${userEmail})`);
    console.log(`[AUTH-DIAGNOSTIC] Expected admin UUID prefix: "f49368ee" | Actual: "${userId.slice(0, 8)}" | Match: ${userId.toLowerCase().startsWith('f49368ee')}`);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, avatar_url, role, theme_preferences, created_at, updated_at')
        .eq('id', userId)
        .maybeSingle();

      console.log(`[AUTH-DIAGNOSTIC] Supabase response for ${userId}:`, {
        dataFound: Boolean(data),
        rawRole: data?.role,
        hasError: Boolean(error),
        errorMessage: error?.message,
        errorCode: error?.code,
      });

      if (error) {
        const errorMsg = `Database error fetching profile: ${error.message} (Code: ${error.code || 'UNKNOWN'})`;
        console.error(`[AUTH-DIAGNOSTIC] ${errorMsg}`);
        return {
          profile: null,
          error: new Error(errorMsg),
        };
      }

      if (!data) {
        // Zero rows returned from PostgreSQL.
        // SECURITY / DIAGNOSTIC: Do NOT silently create a dummy student profile!
        const notFoundMsg = `No profile row found in public.profiles for user ${userId}. If you verified this user has role='admin' in SQL Editor, ensure RLS SELECT policy permits reading: "auth.uid() = id".`;
        console.warn(`[AUTH-DIAGNOSTIC] ${notFoundMsg}`);
        return {
          profile: null,
          error: new Error(notFoundMsg),
        };
      }

      // Authoritative role evaluation strictly from public.profiles table
      const rawRole = String(data.role || '').trim().toLowerCase();
      const resolvedRole: 'admin' | 'student' = rawRole === 'admin' ? 'admin' : 'student';

      console.log(`[AUTH-DIAGNOSTIC] Authoritative profile role resolved from public.profiles: "${resolvedRole}" (raw DB: "${data.role}") for UUID: ${userId}`);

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

      // Safely apply saved theme preferences
      if (data.theme_preferences) {
        const pref = data.theme_preferences;
        const methods = themeMethodsRef.current;
        if (pref.accentColor) methods.setAccentColor(pref.accentColor);
        if (pref.headingStyle) methods.setHeadingStyle(pref.headingStyle);
        if (pref.buttonStyle) methods.setButtonStyle(pref.buttonStyle);
        if (pref.cardStyle) methods.setCardStyle(pref.cardStyle);
        if (pref.codeBlockStyle) methods.setCodeBlockStyle(pref.codeBlockStyle);
        if (typeof pref.isDarkMode === 'boolean') methods.setDarkMode(pref.isDarkMode);
      }

      return { profile: userProfile, error: null };
    } catch (err) {
      const errObj = err instanceof Error ? err : new Error(String(err));
      console.error(`[AUTH-DIAGNOSTIC] Unexpected exception loading profile:`, errObj);
      return {
        profile: null,
        error: errObj,
      };
    }
  }, [isConfigured]);

  // Helper to load user profile with sequence tracking against race conditions
  const loadUserProfile = useCallback(async (targetUser: User | null) => {
    const currentSeq = ++fetchSeqRef.current;

    if (!targetUser) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);

    const { profile: resProfile, error: resError } = await fetchProfile(
      targetUser.id,
      targetUser.email || ''
    );

    // If another request started while this was in-flight, discard this stale response
    if (currentSeq !== fetchSeqRef.current) {
      console.log(`[AUTH-DIAGNOSTIC] Discarded stale profile response for user: ${targetUser.id}`);
      return;
    }

    if (resError) {
      setProfile(null);
      setProfileError(resError.message);
    } else if (resProfile) {
      setProfile(resProfile);
      setProfileError(null);
    }

    setProfileLoading(false);
  }, [fetchProfile]);

  // Initial session restoration and auth listener
  useEffect(() => {
    let isMounted = true;

    if (!isConfigured) {
      setLoading(false);
      return;
    }

    const initAuth = async () => {
      try {
        console.log('[AUTH-DIAGNOSTIC] Restoring session from Supabase...');
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('[AUTH-DIAGNOSTIC] Supabase getSession error:', error.message);
        }

        if (isMounted) {
          const initialUser = initialSession?.user || null;
          setSession(initialSession);
          setUser(initialUser);

          if (initialUser) {
            await loadUserProfile(initialUser);
          }
        }
      } catch (err) {
        console.error('[AUTH-DIAGNOSTIC] Failed to initialize session:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initAuth();

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      console.log(`[AUTH-DIAGNOSTIC] onAuthStateChange event: "${event}"`);
      if (!isMounted) return;

      const currentUser = currentSession?.user || null;
      setSession(currentSession);
      setUser(currentUser);

      if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') {
        if (currentUser) {
          await loadUserProfile(currentUser);
        }
      } else if (event === 'SIGNED_OUT') {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, loadUserProfile]);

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
        await loadUserProfile(data.user);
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
      console.log(`[AUTH-DIAGNOSTIC] Attempting signInWithPassword for: ${trimmedEmail}`);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        console.warn(`[AUTH-DIAGNOSTIC] signInWithPassword rejected:`, error.message);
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
        console.log(`[AUTH-DIAGNOSTIC] signInWithPassword successful for user UUID: ${data.user.id}`);
        setUser(data.user);
        setSession(data.session);
        const res = await fetchProfile(data.user.id, data.user.email || trimmedEmail);
        userProfile = res.profile;
        profError = res.error;
        if (userProfile) {
          setProfile(userProfile);
          setProfileError(null);
        } else if (profError) {
          setProfile(null);
          setProfileError(profError.message);
        }
      }

      return {
        error: null,
        user: data.user,
        profile: userProfile,
        profileError: profError,
      };
    } catch (err) {
      const errObj = err instanceof Error ? err : new Error(String(err));
      return {
        error: errObj,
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
      setProfileError(null);
      setProfileLoading(false);
      return { error: null };
    }

    try {
      const { error } = await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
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

      // Authoritative role comes strictly from database profile
      const rawRole = String(data.role || '').trim().toLowerCase();
      const isRoleAdmin = rawRole === 'admin';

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
      setProfileError(null);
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

  const refreshProfile = useCallback(async () => {
    if (user) {
      console.log(`[AUTH-DIAGNOSTIC] Manual refreshProfile invoked for user UUID: ${user.id}`);
      await loadUserProfile(user);
    }
  }, [user, loadUserProfile]);

  // Authoritative role calculation:
  // 1. If user is null -> strictly 'guest'
  // 2. If user is authenticated -> role is determined strictly by verified database profile.role
  // 3. If profile is loading or error -> role is not silently presumed to be student
  const isAuthenticated = Boolean(user);
  const isRoleResolved = Boolean(user && profile && !profileLoading && !profileError);
  const isAdmin = Boolean(user && profile?.role === 'admin');
  const isStudent = Boolean(user && profile?.role === 'student');

  const role: UserRole = !user
    ? 'guest'
    : (isAdmin ? 'admin' : (isStudent ? 'student' : 'student'));

  const value: AuthContextType = {
    user,
    session,
    profile,
    role,
    loading,
    profileLoading,
    profileError,
    isRoleResolved,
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
