import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';
import type { Database } from '@/lib/database.types';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type FamilyRow = Database['public']['Tables']['families']['Row'];

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  family: FamilyRow | null;
  loading: boolean;
  aal: 'aal1' | 'aal2' | null;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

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

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
