import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { BrandWaves } from '@/components/BrandWaves';
import { SplashScreen } from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { StaffMfaSection } from '@/features/staff/StaffMfaSection';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';
import { NotFoundPage } from '@/routes/NotFoundPage';

type AppRole = Database['public']['Enums']['app_role'];

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  if (user && profile) {
    if (profile.status === 'pending') return <Navigate to="/pending" replace />;
    if (profile.status === 'rejected') return <Navigate to="/rejected" replace />;
    if (profile.status === 'suspended') return <Navigate to="/suspended" replace />;
    if (profile.must_change_password) return <Navigate to="/change-password" replace />;
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}

export function RequireApprovedMember({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <SplashScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!profile || profile.status === 'pending') {
    return <Navigate to="/pending" replace />;
  }
  if (profile.status === 'rejected') {
    return <Navigate to="/rejected" replace />;
  }
  if (profile.status === 'suspended') {
    return <Navigate to="/suspended" replace />;
  }
  if (profile.must_change_password) {
    return <Navigate to="/change-password" replace />;
  }

  return <>{children}</>;
}

export function RequireStatusRoute({
  allowedStatus,
  requirePasswordChange = false,
  children,
}: {
  allowedStatus: Database['public']['Enums']['member_status'];
  requirePasswordChange?: boolean;
  children: ReactNode;
}) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requirePasswordChange) {
    if (!profile?.must_change_password) {
      return <Navigate to="/app" replace />;
    }
    return <>{children}</>;
  }

  if (!profile) {
    return allowedStatus === 'pending' ? <>{children}</> : <Navigate to="/pending" replace />;
  }

  if (profile.status !== allowedStatus) {
    if (profile.status === 'approved') {
      return profile.must_change_password ? (
        <Navigate to="/change-password" replace />
      ) : (
        <Navigate to="/app" replace />
      );
    }
    if (profile.status === 'pending') return <Navigate to="/pending" replace />;
    if (profile.status === 'rejected') return <Navigate to="/rejected" replace />;
    return <Navigate to="/suspended" replace />;
  }

  return <>{children}</>;
}

export function RequireRole({
  roles,
  requireFamilyHead = false,
  children,
}: {
  roles?: AppRole[];
  requireFamilyHead?: boolean;
  children: ReactNode;
}) {
  const { profile } = useAuth();

  if (!profile || profile.status !== 'approved') {
    return <Navigate to="/app" replace />;
  }

  const hasRole = !roles || roles.includes(profile.role);
  const hasHead = requireFamilyHead && profile.is_family_head;

  if (!hasRole && !hasHead) {
    return <Navigate to="/app" replace />;
  }

  if (requireFamilyHead && !roles && !profile.is_family_head && profile.role !== 'admin') {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}

export function RequireStaffRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading, aal } = useAuth();
  const { t } = useTranslation();

  const isStaff =
    Boolean(user) &&
    profile?.status === 'approved' &&
    !profile.must_change_password &&
    (profile.role === 'manager' || profile.role === 'admin');

  const { data: mfaRequired, isLoading: mfaLoading } = useQuery({
    queryKey: ['staff', 'require-mfa'],
    enabled: isStaff,
    queryFn: async () => {
      const { data } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'require_staff_mfa')
        .maybeSingle();
      return data?.value === true || data?.value === 'true';
    },
  });

  if (loading || (isStaff && mfaLoading)) {
    return <SplashScreen />;
  }

  // Exact same 404 page as any unknown URL — no redirect, no forbidden message
  if (!isStaff) {
    return <NotFoundPage />;
  }

  if (mfaRequired && aal !== 'aal2') {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-ink">
        <BrandWaves />
        <div className="relative z-10 w-full max-w-md space-y-4">
          <p className="text-center text-sm font-semibold text-ink">{t('staff.mfaRequiredGate')}</p>
          <StaffMfaSection />
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
