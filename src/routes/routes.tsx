import { Suspense, type ReactNode } from 'react';
import type { RouteRecord } from 'vite-react-ssg';
import { App } from '@/App';
import {
  PublicAboutPage,
  PublicCmsPage,
  PublicCommitteePage,
  PublicContactPage,
  PublicDownloadPage,
  PublicEventDetailPage,
  PublicEventsPage,
  PublicGalleryPage,
  PublicHomePage,
  PublicWadiPage,
} from '@/features/public/PublicPages';
import { PUBLIC_SITE_DATA } from '@/lib/publicData';
import { STAFF_ROUTE_SEGMENT } from '@/lib/staffConfig';
import {
  AdminPage,
  AppHomePage,
  AppShell,
  BloodDonorsPage,
  BoardPage,
  BusinessesPage,
  CelebrationsPage,
  ChangePasswordPage,
  CommitteePage,
  ComplaintsPage,
  EmergencyPage,
  EventDetailPage,
  EventsPage,
  FamilyApprovalsPage,
  FamilyTreePage,
  GalleryPage,
  GroupsPage,
  HealthPage,
  LoginPage,
  MemberDetailPage,
  MemberIdCardPage,
  MembersPage,
  NoticesPage,
  PendingPage,
  PrivateProviders,
  ProfilePage,
  PublicOnlyRoute,
  QrScannerPage,
  QuickLinksPage,
  RejectedPage,
  RequireApprovedMember,
  RequireRole,
  RequireStaffRoute,
  RequireStatusRoute,
  SearchPage,
  SettingsPage,
  SignupPage,
  SuspendedPage,
  WadiCalendarPage,
  WadiRulesPage,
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
      ...(['en', 'gu', 'hi'] as const).flatMap((lang): RouteRecord[] => {
        const prefix = lang === 'en' ? '' : `${lang}/`;
        return [
          ...(lang === 'en' ? [] : [{ path: lang, element: <PublicHomePage lang={lang} /> }]),
          { path: `${prefix}about`, element: <PublicAboutPage lang={lang} /> },
          { path: `${prefix}events`, element: <PublicEventsPage lang={lang} /> },
          {
            path: `${prefix}events/:slug`,
            element: <PublicEventDetailPage lang={lang} />,
            getStaticPaths: () => PUBLIC_SITE_DATA.events.map((ev) => `${prefix}events/${ev.slug}`),
          },
          { path: `${prefix}gallery`, element: <PublicGalleryPage lang={lang} /> },
          { path: `${prefix}wadi`, element: <PublicWadiPage lang={lang} /> },
          { path: `${prefix}committee`, element: <PublicCommitteePage lang={lang} /> },
          { path: `${prefix}contact`, element: <PublicContactPage lang={lang} /> },
          { path: `${prefix}download`, element: <PublicDownloadPage lang={lang} /> },
          { path: `${prefix}privacy`, element: <PublicCmsPage lang={lang} slug="privacy" /> },
          { path: `${prefix}terms`, element: <PublicCmsPage lang={lang} slug="terms" /> },
        ];
      }),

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
              <EventsPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/events/:id',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <EventDetailPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/gallery',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <GalleryPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/wadi',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <WadiCalendarPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/wadi/rules',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <WadiRulesPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/notices',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <NoticesPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/links',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <QuickLinksPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/board',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <BoardPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/board/new',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <BoardPage defaultNewOpen />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/complaints',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <ComplaintsPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/complaints/new',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <ComplaintsPage defaultNewOpen />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/emergency',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <EmergencyPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/id-card',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <AppShell>
              <MemberIdCardPage />
            </AppShell>
          </RequireApprovedMember>,
        ),
      },
      {
        path: 'app/scan',
        element: withPrivateProviders(
          <RequireApprovedMember>
            <RequireRole roles={['manager', 'admin']}>
              <AppShell>
                <QrScannerPage />
              </AppShell>
            </RequireRole>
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
