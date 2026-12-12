import { Suspense, type ReactNode } from 'react';
import type { RouteRecord } from 'vite-react-ssg';
import { App } from '@/App';
import { PublicAboutPage, PublicHomePage } from '@/features/public/PublicPages';
import { STAFF_ROUTE_SEGMENT } from '@/lib/staffConfig';
import {
  AdminPage,
  AppHomePage,
  AppShell,
  BloodDonorsPage,
  BusinessesPage,
  CelebrationsPage,
  ChangePasswordPage,
  CommitteePage,
  FamilyApprovalsPage,
  FamilyTreePage,
  GroupsPage,
  HealthPage,
  LoginPage,
  MemberDetailPage,
  MembersPage,
  PendingPage,
  PrivateProviders,
  ProfilePage,
  PublicOnlyRoute,
  RejectedPage,
  RequireApprovedMember,
  RequireRole,
  RequireStaffRoute,
  RequireStatusRoute,
  SearchPage,
  SettingsPage,
  SignupPage,
  SuspendedPage,
} from '@/routes/lazyPages';
import { NotFoundPage } from '@/routes/NotFoundPage';

function withPrivateProviders(node: ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-bg text-sm font-medium text-muted">
          Loading...
        </div>
      }
    >
      <PrivateProviders>{node}</PrivateProviders>
    </Suspense>
  );
}

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <PublicHomePage lang="en" /> },
      { path: 'about', element: <PublicAboutPage lang="en" /> },
      { path: 'gu', element: <PublicHomePage lang="gu" /> },
      { path: 'gu/about', element: <PublicAboutPage lang="gu" /> },
      { path: 'hi', element: <PublicHomePage lang="hi" /> },
      { path: 'hi/about', element: <PublicAboutPage lang="hi" /> },

      {
        path: 'login',
        element: withPrivateProviders(
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>,
        ),
      },
      {
        path: 'signup',
        element: withPrivateProviders(
          <PublicOnlyRoute>
            <SignupPage />
          </PublicOnlyRoute>,
        ),
      },
      {
        path: 'pending',
        element: withPrivateProviders(
          <RequireStatusRoute allowedStatus="pending">
            <PendingPage />
          </RequireStatusRoute>,
        ),
      },
      {
        path: 'rejected',
        element: withPrivateProviders(
          <RequireStatusRoute allowedStatus="rejected">
            <RejectedPage />
          </RequireStatusRoute>,
        ),
      },
      {
        path: 'suspended',
        element: withPrivateProviders(
          <RequireStatusRoute allowedStatus="suspended">
            <SuspendedPage />
          </RequireStatusRoute>,
        ),
      },
      {
        path: 'change-password',
        element: withPrivateProviders(
          <RequireStatusRoute allowedStatus="approved" requirePasswordChange>
            <ChangePasswordPage />
          </RequireStatusRoute>,
        ),
      },

      {
        path: 'app',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <AppHomePage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/members',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <MembersPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/members/:id',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <MemberDetailPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/groups',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <GroupsPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/groups/:id',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <GroupsPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/committee',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <CommitteePage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/businesses',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <BusinessesPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/search',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <SearchPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/blood-donors',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <BloodDonorsPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/profile',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <ProfilePage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/family',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <FamilyTreePage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/family/:id',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <FamilyTreePage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/celebrations',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <CelebrationsPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/events',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <AppHomePage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/family-approvals',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <RequireRole requireFamilyHead>
              <AppShell>
                <FamilyApprovalsPage />
              </AppShell>
            </RequireRole>
          </RequireApprovedMember>,
        ),
      },

      {
        path: 'app/settings',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <SettingsPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },

      {
        path: STAFF_ROUTE_SEGMENT,
        element: withPrivateProviders(
          <RequireStaffRoute>
            <AppShell>
              <AdminPage />
            </AppShell>
          </RequireStaffRoute>,
        ),
      },

      ...(import.meta.env.DEV
        ? [
            {
              path: 'health',
              element: withPrivateProviders(<HealthPage />),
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
