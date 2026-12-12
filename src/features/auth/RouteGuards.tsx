import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { SplashScreen } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import type { Database } from '@/lib/database.types';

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
