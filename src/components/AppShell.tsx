import { Browser } from '@capacitor/browser';
import {
  Bell,
  Building2,
  Cake,
  Calendar,
  ClipboardList,
  Droplet,
  Home,
  IdCard,
  Image,
  Link2,
  LogOut,
  Menu,
  MessageSquareWarning,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  TreePine,
  User,
  Users,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { Icon } from '@/components/Icon';
import { PreferencesBar } from '@/components/PreferencesBar';
import { PwaInstallPrompt } from '@/components/PwaInstallPrompt';
import { Button, Dialog, Sheet, useToast } from '@/components/ui';
import { WelcomeTourDialog } from '@/features/app/WelcomeTourDialog';
import { useAuth } from '@/features/auth/authHooks';
import { StaffIdleWatcher } from '@/features/staff/StaffIdleWatcher';
import { isNativeApp, useAndroidBackButton, useNetworkStatus } from '@/lib/capacitor';
import { cn } from '@/lib/cn';
import { checkForcedAppUpdate, type ForcedUpdateStatus } from '@/lib/forcedUpdate';
import { shouldHandleSwipeStart } from '@/lib/haptics';
import { syncUserOfflineCache } from '@/lib/offlineCache';
import { STAFF_BASE_PATH } from '@/lib/staffConfig';
import { supabase } from '@/lib/supabase';

interface NavItem {
  to: string;
  labelKey: string;
  icon: typeof Home;
  end?: boolean;
}

const PRIMARY_TABS: NavItem[] = [
  { to: '/app', labelKey: 'nav.home', icon: Home, end: true },
  { to: '/app/members', labelKey: 'nav.members', icon: Users },
  { to: '/app/family', labelKey: 'nav.family', icon: TreePine },
  { to: '/app/events', labelKey: 'nav.events', icon: Calendar },
  { to: '/app/more', labelKey: 'nav.more', icon: Menu },
];

const SECONDARY_NAV: NavItem[] = [
  { to: '/app/search', labelKey: 'nav.search', icon: Search },
  { to: '/app/wadi', labelKey: 'modules.wadiCalendar', icon: Calendar },
  { to: '/app/notices', labelKey: 'modules.notices', icon: Bell },
  { to: '/app/board', labelKey: 'board.title', icon: ClipboardList },
  { to: '/app/complaints', labelKey: 'complaints.title', icon: MessageSquareWarning },
  { to: '/app/emergency', labelKey: 'emergency.title', icon: ShieldAlert },
  { to: '/app/gallery', labelKey: 'events.galleryTitle', icon: Image },
  { to: '/app/links', labelKey: 'links.title', icon: Link2 },
  { to: '/app/businesses', labelKey: 'nav.businesses', icon: Building2 },
  { to: '/app/groups', labelKey: 'groups.title', icon: Users },
  { to: '/app/blood-donors', labelKey: 'nav.bloodDonors', icon: Droplet },
  { to: '/app/committee', labelKey: 'nav.committee', icon: ShieldCheck },
  { to: '/app/celebrations', labelKey: 'familyTree.celebrationsTitle', icon: Cake },
  { to: '/app/id-card', labelKey: 'idCard.title', icon: IdCard },
  { to: '/app/profile', labelKey: 'nav.profile', icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { profile, logout, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isOnline } = useNetworkStatus();
  const [moreOpen, setMoreOpen] = useState(false);
  const [tourDismissed, setTourDismissed] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<ForcedUpdateStatus | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (profile?.id && profile.status === 'approved' && isOnline) {
      void syncUserOfflineCache(profile.id);
    }
  }, [profile?.id, profile?.status, isOnline]);

  useEffect(() => {
    let active = true;
    void checkForcedAppUpdate().then((res) => {
      if (active && res.updateRequired) {
        setUpdateStatus(res);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleGoHome = useCallback(() => {
    navigate('/app', { replace: true });
  }, [navigate]);

  const handleNavigateBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  const handlePromptExit = useCallback(() => {
    toast({ title: t('common.pressBackAgain') });
  }, [toast, t]);

  useAndroidBackButton({
    pathname: location.pathname,
    onGoHome: handleGoHome,
    onNavigateBack: handleNavigateBack,
    onPromptExit: handlePromptExit,
  });

  const handleLogout = async () => {
    setMoreOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const canReviewFamily = profile?.is_family_head || profile?.role === 'admin';
  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';

  return (
    <div className="min-h-screen bg-bg text-ink">
      <StaffIdleWatcher />

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface p-4 md:flex">
        <Link to="/app" className="mb-6 flex items-center px-2">
          <BrandLogo variant="horizontal" className="h-11 w-auto" />
        </Link>

        <nav aria-label="Member navigation" className="flex-1 space-y-1">
          {PRIMARY_TABS.slice(0, 4).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-button px-3.5 py-2.5 text-sm font-semibold transition-colors',
                  isActive ? 'bg-surface-alt text-magenta' : 'text-ink hover:bg-surface-alt/70',
                )
              }
            >
              <Icon icon={item.icon} size={18} />
              <span>{t(item.labelKey)}</span>
            </NavLink>
          ))}

          {SECONDARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-button px-3.5 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-surface-alt text-magenta' : 'text-ink hover:bg-surface-alt/70',
                )
              }
            >
              <Icon icon={item.icon} size={17} />
              <span>{t(item.labelKey)}</span>
            </NavLink>
          ))}

          {canReviewFamily ? (
            <NavLink
              to="/app/family-approvals"
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-button px-3.5 py-2.5 text-sm font-semibold transition-colors',
                  isActive ? 'bg-surface-alt text-magenta' : 'text-ink hover:bg-surface-alt/70',
                )
              }
            >
              <Icon icon={UserCheck} size={18} />
              <span>{t('nav.familyApprovals')}</span>
            </NavLink>
          ) : null}

          <NavLink
            to="/app/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-button px-3.5 py-2.5 text-sm font-semibold transition-colors',
                isActive ? 'bg-surface-alt text-magenta' : 'text-ink hover:bg-surface-alt/70',
              )
            }
          >
            <Icon icon={Settings} size={18} />
            <span>{t('nav.settings')}</span>
          </NavLink>

          {isStaff ? (
            <NavLink
              to={STAFF_BASE_PATH}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-button px-3.5 py-2.5 text-sm font-semibold transition-colors',
                  isActive ? 'bg-surface-alt text-magenta' : 'text-ink hover:bg-surface-alt/70',
                )
              }
            >
              <Icon icon={ShieldCheck} size={18} />
              <span>{t('nav.staffPanel')}</span>
            </NavLink>
          ) : null}
        </nav>

        <div className="space-y-3 border-t border-border pt-4">
          <PreferencesBar showFontScale />
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => {
              void handleLogout();
            }}
          >
            <Icon icon={LogOut} size={15} />
            {t('common.logout')}
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col md:pl-64">
        <header className="pt-safe sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur md:hidden">
          <div className="flex items-center justify-between px-4 py-2.5">
            <Link to="/app" className="flex items-center">
              <BrandLogo variant="horizontal" className="h-9 w-auto" />
            </Link>
            <PreferencesBar compact />
          </div>
        </header>

        {!isOnline ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 bg-brand px-4 py-2 text-xs font-semibold text-on-brand"
          >
            <Icon icon={WifiOff} size={14} className="text-gold" />
            <span>{t('common.offlineBanner')}</span>
          </div>
        ) : null}

        <main
          className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10"
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (!touch || !shouldHandleSwipeStart(touch.clientX)) {
              touchStartRef.current = null;
              return;
            }
            touchStartRef.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(e) => {
            const start = touchStartRef.current;
            const touch = e.changedTouches[0];
            touchStartRef.current = null;
            if (!start || !touch) return;
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (window.scrollY === 0 && dy > 96 && Math.abs(dx) < 40 && profile?.id) {
              void syncUserOfflineCache(profile.id);
              void refreshProfile();
            }
          }}
        >
          <div className="mb-4">
            <PwaInstallPrompt />
          </div>
          {children}
        </main>

        <WelcomeTourDialog
          open={profile?.status === 'approved' && !profile.tour_seen && !tourDismissed}
          onComplete={() => {
            setTourDismissed(true);
            void supabase.rpc('mark_tour_seen').then(() => refreshProfile());
          }}
        />
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Bottom tabs"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface md:hidden"
      >
        <div className="grid grid-cols-5">
          {PRIMARY_TABS.slice(0, 4).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold',
                  isActive ? 'text-magenta' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon icon={item.icon} size={20} />
                  <span>{t(item.labelKey)}</span>
                  {isActive ? (
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold" />
                  ) : null}
                </>
              )}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => {
              setMoreOpen(true);
            }}
            className="flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold text-muted"
          >
            <Icon icon={Menu} size={20} />
            <span>{t('nav.more')}</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Sheet */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen} title={t('nav.more')}>
        <div className="space-y-4">
          <div className="space-y-2">
            {SECONDARY_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  setMoreOpen(false);
                }}
                className="flex items-center gap-3 rounded-button border border-border bg-bg px-4 py-3 text-sm font-semibold text-ink hover:bg-surface-alt"
              >
                <Icon icon={item.icon} size={18} className="text-magenta" />
                {t(item.labelKey)}
              </Link>
            ))}

            {canReviewFamily ? (
              <Link
                to="/app/family-approvals"
                onClick={() => {
                  setMoreOpen(false);
                }}
                className="flex items-center gap-3 rounded-button border border-border bg-bg px-4 py-3 text-sm font-semibold text-ink hover:bg-surface-alt"
              >
                <Icon icon={UserCheck} size={18} className="text-magenta" />
                {t('nav.familyApprovals')}
              </Link>
            ) : null}

            <Link
              to="/app/settings"
              onClick={() => {
                setMoreOpen(false);
              }}
              className="flex items-center gap-3 rounded-button border border-border bg-bg px-4 py-3 text-sm font-semibold text-ink hover:bg-surface-alt"
            >
              <Icon icon={Settings} size={18} className="text-magenta" />
              {t('nav.settings')}
            </Link>

            {isStaff ? (
              <Link
                to={STAFF_BASE_PATH}
                onClick={() => {
                  setMoreOpen(false);
                }}
                className="flex items-center gap-3 rounded-button border border-border bg-bg px-4 py-3 text-sm font-semibold text-ink hover:bg-surface-alt"
              >
                <Icon icon={ShieldCheck} size={18} className="text-magenta" />
                {t('nav.staffPanel')}
              </Link>
            ) : null}
          </div>

          <div className="rounded-tile border border-border bg-bg p-3.5">
            <p className="mb-2 text-xs font-semibold text-muted">{t('nav.settings')}</p>
            <PreferencesBar showFontScale />
          </div>

          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              void handleLogout();
            }}
          >
            <Icon icon={LogOut} size={16} />
            {t('common.logout')}
          </Button>
        </div>
      </Sheet>

      {/* Forced Update Blocking Screen */}
      <Dialog
        open={Boolean(updateStatus?.updateRequired)}
        onOpenChange={() => {}}
        title={t('common.updateRequiredTitle')}
        description={updateStatus?.message ?? t('common.updateRequiredBody')}
      >
        {updateStatus?.apkUrl ? (
          <Button
            className="w-full"
            onClick={() => {
              if (isNativeApp()) {
                void Browser.open({ url: updateStatus.apkUrl ?? '' });
              } else {
                window.open(updateStatus.apkUrl ?? '', '_blank', 'noopener,noreferrer');
              }
            }}
          >
            {t('common.downloadUpdate')}
          </Button>
        ) : null}
      </Dialog>
    </div>
  );
}
