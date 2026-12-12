import { lazy } from 'react';

export const PrivateProviders = lazy(() => import('@/components/PrivateProviders'));
export const AppShell = lazy(() =>
  import('@/components/AppShell').then((m) => ({ default: m.AppShell })),
);
export const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
export const SignupPage = lazy(() =>
  import('@/features/auth/SignupPage').then((m) => ({ default: m.SignupPage })),
);
export const PendingPage = lazy(() =>
  import('@/features/auth/StatusPages').then((m) => ({ default: m.PendingPage })),
);
export const RejectedPage = lazy(() =>
  import('@/features/auth/StatusPages').then((m) => ({ default: m.RejectedPage })),
);
export const SuspendedPage = lazy(() =>
  import('@/features/auth/StatusPages').then((m) => ({ default: m.SuspendedPage })),
);
export const ChangePasswordPage = lazy(() =>
  import('@/features/auth/StatusPages').then((m) => ({ default: m.ChangePasswordPage })),
);
export const PublicOnlyRoute = lazy(() =>
  import('@/features/auth/RouteGuards').then((m) => ({ default: m.PublicOnlyRoute })),
);
export const RequireApprovedMember = lazy(() =>
  import('@/features/auth/RouteGuards').then((m) => ({ default: m.RequireApprovedMember })),
);
export const RequireRole = lazy(() =>
  import('@/features/auth/RouteGuards').then((m) => ({ default: m.RequireRole })),
);
export const RequireStatusRoute = lazy(() =>
  import('@/features/auth/RouteGuards').then((m) => ({ default: m.RequireStatusRoute })),
);
export const AppHomePage = lazy(() =>
  import('@/features/app/AppHomePage').then((m) => ({ default: m.AppHomePage })),
);
export const SettingsPage = lazy(() =>
  import('@/features/app/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
export const RequireStaffRoute = lazy(() =>
  import('@/features/auth/RouteGuards').then((m) => ({ default: m.RequireStaffRoute })),
);
export const FamilyApprovalsPage = lazy(() =>
  import('@/features/admin/FamilyApprovalsPage').then((m) => ({
    default: m.FamilyApprovalsPage,
  })),
);
export const AdminPage = lazy(() =>
  import('@/features/admin/AdminPage').then((m) => ({ default: m.AdminPage })),
);
export const HealthPage = lazy(() =>
  import('@/features/health/HealthPage').then((m) => ({ default: m.HealthPage })),
);
export const MembersPage = lazy(() =>
  import('@/features/members/MembersPage').then((m) => ({ default: m.MembersPage })),
);
export const MemberDetailPage = lazy(() =>
  import('@/features/members/MemberDetailPage').then((m) => ({ default: m.MemberDetailPage })),
);
export const GroupsPage = lazy(() =>
  import('@/features/groups/GroupsPage').then((m) => ({ default: m.GroupsPage })),
);
export const CommitteePage = lazy(() =>
  import('@/features/groups/CommitteePage').then((m) => ({ default: m.CommitteePage })),
);
export const BusinessesPage = lazy(() =>
  import('@/features/businesses/BusinessesPage').then((m) => ({ default: m.BusinessesPage })),
);
export const SearchPage = lazy(() =>
  import('@/features/search/SearchPage').then((m) => ({ default: m.SearchPage })),
);
export const BloodDonorsPage = lazy(() =>
  import('@/features/blood/BloodDonorsPage').then((m) => ({ default: m.BloodDonorsPage })),
);
export const ProfilePage = lazy(() =>
  import('@/features/app/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
export const FamilyTreePage = lazy(() =>
  import('@/features/family/FamilyTreePage').then((m) => ({ default: m.FamilyTreePage })),
);
export const CelebrationsPage = lazy(() =>
  import('@/features/family/CelebrationsPage').then((m) => ({ default: m.CelebrationsPage })),
);
export const EventsPage = lazy(() =>
  import('@/features/events/EventsPage').then((m) => ({ default: m.EventsPage })),
);
export const EventDetailPage = lazy(() =>
  import('@/features/events/EventDetailPage').then((m) => ({ default: m.EventDetailPage })),
);
export const GalleryPage = lazy(() =>
  import('@/features/events/GalleryPage').then((m) => ({ default: m.GalleryPage })),
);
export const WadiCalendarPage = lazy(() =>
  import('@/features/wadi/WadiCalendarPage').then((m) => ({ default: m.WadiCalendarPage })),
);
export const WadiRulesPage = lazy(() =>
  import('@/features/wadi/WadiRulesPage').then((m) => ({ default: m.WadiRulesPage })),
);
export const NoticesPage = lazy(() =>
  import('@/features/notices/NoticesPage').then((m) => ({ default: m.NoticesPage })),
);
export const QuickLinksPage = lazy(() =>
  import('@/features/app/QuickLinksPage').then((m) => ({ default: m.QuickLinksPage })),
);
export const ComplaintsPage = lazy(() =>
  import('@/features/complaints/ComplaintsPage').then((m) => ({ default: m.ComplaintsPage })),
);
export const BoardPage = lazy(() =>
  import('@/features/board/BoardPage').then((m) => ({ default: m.BoardPage })),
);
export const EmergencyPage = lazy(() =>
  import('@/features/emergency/EmergencyPage').then((m) => ({ default: m.EmergencyPage })),
);
export const MemberIdCardPage = lazy(() =>
  import('@/features/idcard/MemberIdCardPage').then((m) => ({ default: m.MemberIdCardPage })),
);
export const QrScannerPage = lazy(() =>
  import('@/features/idcard/QrScannerPage').then((m) => ({ default: m.QrScannerPage })),
);
