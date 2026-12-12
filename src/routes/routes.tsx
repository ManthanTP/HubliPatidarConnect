import type { RouteRecord } from 'vite-react-ssg';
import { App } from '@/App';
import { AppShell } from '@/components/AppShell';
import { AdminPage } from '@/features/admin/AdminPage';
import { FamilyApprovalsPage } from '@/features/admin/FamilyApprovalsPage';
import { AppHomePage } from '@/features/app/AppHomePage';
import { LoginPage } from '@/features/auth/LoginPage';
import {
  PublicOnlyRoute,
  RequireApprovedMember,
  RequireRole,
  RequireStatusRoute,
} from '@/features/auth/RouteGuards';
import { SignupPage } from '@/features/auth/SignupPage';
import {
  ChangePasswordPage,
  PendingPage,
  RejectedPage,
  SuspendedPage,
} from '@/features/auth/StatusPages';
import { HealthPage } from '@/features/health/HealthPage';
import { PublicAboutPage, PublicHomePage } from '@/features/public/PublicPages';
import { NotFoundPage } from '@/routes/NotFoundPage';

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <App />,
    children: [
      // Prerendered public routes (en, gu, hi)
      { index: true, element: <PublicHomePage lang="en" /> },
      { path: 'about', element: <PublicAboutPage lang="en" /> },
      { path: 'gu', element: <PublicHomePage lang="gu" /> },
      { path: 'gu/about', element: <PublicAboutPage lang="gu" /> },
      { path: 'hi', element: <PublicHomePage lang="hi" /> },
      { path: 'hi/about', element: <PublicAboutPage lang="hi" /> },

      // Auth & status routes (noindex)
      {
        path: 'login',
        element: (
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        ),
      },
      {
        path: 'signup',
        element: (
          <PublicOnlyRoute>
            <SignupPage />
          </PublicOnlyRoute>
        ),
      },
      {
        path: 'pending',
        element: (
          <RequireStatusRoute allowedStatus="pending">
            <PendingPage />
          </RequireStatusRoute>
        ),
      },
      {
        path: 'rejected',
        element: (
          <RequireStatusRoute allowedStatus="rejected">
            <RejectedPage />
          </RequireStatusRoute>
        ),
      },
      {
        path: 'suspended',
        element: (
          <RequireStatusRoute allowedStatus="suspended">
            <SuspendedPage />
          </RequireStatusRoute>
        ),
      },
      {
        path: 'change-password',
        element: (
          <RequireStatusRoute allowedStatus="approved" requirePasswordChange>
            <ChangePasswordPage />
          </RequireStatusRoute>
        ),
      },

      // Private member app routes (noindex)
      {
        path: 'app',
        element: (
          <RequireApprovedMember>
            <AppShell>
              <AppHomePage />
            </AppShell>
          </RequireApprovedMember>
        ),
      },
      {
        path: 'app/members',
        element: (
          <RequireApprovedMember>
            <AppShell>
              <AppHomePage />
            </AppShell>
          </RequireApprovedMember>
        ),
      },
      {
        path: 'app/family',
        element: (
          <RequireApprovedMember>
            <AppShell>
              <AppHomePage />
            </AppShell>
          </RequireApprovedMember>
        ),
      },
      {
        path: 'app/events',
        element: (
          <RequireApprovedMember>
            <AppShell>
              <AppHomePage />
            </AppShell>
          </RequireApprovedMember>
        ),
      },
      {
        path: 'app/family-approvals',
        element: (
          <RequireApprovedMember>
            <RequireRole requireFamilyHead>
              <AppShell>
                <FamilyApprovalsPage />
              </AppShell>
            </RequireRole>
          </RequireApprovedMember>
        ),
      },

      // Admin routes (noindex, role-guarded)
      {
        path: 'admin',
        element: (
          <RequireApprovedMember>
            <RequireRole roles={['admin']}>
              <AppShell>
                <AdminPage />
              </AppShell>
            </RequireRole>
          </RequireApprovedMember>
        ),
      },

      // Dev-only health check
      ...(import.meta.env.DEV
        ? [
            {
              path: 'health',
              element: <HealthPage />,
            },
          ]
        : []),

      {
        path: '404',
        element: <NotFoundPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
];
