import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  AuthContext,
  wipeClientCaches,
  type FamilyRow,
  type ProfileRow,
} from '@/features/auth/authHooks';
import { clearOverlays } from '@/lib/overlayStack';
import { registerDevicePushToken, resetPushRegistrationState } from '@/lib/pushNotifications';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [family, setFamily] = useState<FamilyRow | null>(null);
  const [aal, setAal] = useState<'aal1' | 'aal2' | null>(null);
  const [loading, setLoading] = useState<boolean>(() => isSupabaseConfigured());

  const loadProfileForUser = useCallback(async (userId: string) => {
    const [{ data: profileData, error: profileErr }, aalRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel().catch(() => ({ data: null })),
    ]);

    setAal((aalRes.data?.currentLevel as 'aal1' | 'aal2' | null | undefined) ?? null);

    if (profileErr || !profileData) {
      setProfile(null);
      setFamily(null);
      return;
    }

    setProfile(profileData);
    if (profileData.status === 'approved') {
      void registerDevicePushToken(profileData.id);
    }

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
      setAal(null);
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
        setAal(null);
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
    resetPushRegistrationState();
    setSession(null);
    setProfile(null);
    setFamily(null);
    setAal(null);
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        family,
        loading,
        aal,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
