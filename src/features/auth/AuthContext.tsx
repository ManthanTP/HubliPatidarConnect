import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { clearOverlays } from '@/lib/overlayStack';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type FamilyRow = Database['public']['Tables']['families']['Row'];

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  family: FamilyRow | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PRESERVED_STORAGE_KEYS = new Set(['hpc-theme', 'hpc-lang', 'hpc-font-scale']);

export function wipeClientCaches(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.clear();
  } catch {
    // Ignore
  }
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && !PRESERVED_STORAGE_KEYS.has(key)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [family, setFamily] = useState<FamilyRow | null>(null);
  const [loading, setLoading] = useState<boolean>(() => isSupabaseConfigured());

  const loadProfileForUser = useCallback(async (userId: string) => {
    const { data: profileData, error: profileErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (profileErr || !profileData) {
      setProfile(null);
      setFamily(null);
      return;
    }

    setProfile(profileData);

    if (profileData.family_id) {
      const { data: familyData } = await supabase
        .from('families')
        .select('*')
        .eq('id', profileData.family_id)
        .maybeSingle();
      setFamily(familyData ?? null);
    } else {
      setFamily(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const { data } = await supabase.auth.getSession();
    const currentUser = data.session?.user ?? null;
    setSession(data.session ?? null);
    if (currentUser) {
      await loadProfileForUser(currentUser.id);
    } else {
      setProfile(null);
      setFamily(null);
    }
  }, [loadProfileForUser]);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    let mounted = true;
    void supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        if (data.session?.user) {
          await loadProfileForUser(data.session.user.id);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        void loadProfileForUser(nextSession.user.id).finally(() => {
          setLoading(false);
        });
      } else {
        setProfile(null);
        setFamily(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForUser]);

  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Proceed with local cleanup even if network fails
    }
    clearOverlays();
    queryClient.clear();
    wipeClientCaches();
    setSession(null);
    setProfile(null);
    setFamily(null);
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        family,
        loading,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
