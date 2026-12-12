import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ModuleIcon, type ModuleIconName } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageTransition,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { BannerStrip } from '@/features/app/BannerStrip';
import { STAFF_BASE_PATH } from '@/lib/staffConfig';

const MODULES: { icon: ModuleIconName; labelKey: string; to: string }[] = [
  { icon: 'members', labelKey: 'modules.members', to: '/app/members' },
  { icon: 'family-tree', labelKey: 'modules.familyTree', to: '/app/family' },
  { icon: 'events', labelKey: 'modules.events', to: '/app/events' },
  { icon: 'wadi-calendar', labelKey: 'modules.wadiCalendar', to: '/app/wadi' },
  { icon: 'businesses', labelKey: 'modules.businesses', to: '/app/businesses' },
  { icon: 'notices', labelKey: 'modules.notices', to: '/app/notices' },
];

export function AppHomePage() {
  const { t } = useTranslation();
  const { profile, family } = useAuth();

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('nav.app')} | Hubli Patidar Connect`} noindex />

      <BannerStrip />

      <Card elevated>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{t('appHome.welcome')}</CardTitle>
            <div className="flex flex-wrap gap-2">
              {profile ? (
                <Badge variant="brand">
                  {t('appHome.roleBadge')}: {profile.role}
                </Badge>
              ) : null}
              {profile?.is_family_head ? (
                <Badge variant="magenta">{t('appHome.familyHeadBadge')}</Badge>
              ) : null}
            </div>
          </div>
          {family ? (
            <p className="mt-1 text-sm text-muted">
              {family.name} ({family.code})
            </p>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted">{t('appHome.comingSoon')}</p>
          {profile?.is_family_head || profile?.role === 'admin' || profile?.role === 'manager' ? (
            <div className="flex flex-wrap gap-3">
              {profile.is_family_head || profile.role === 'admin' ? (
                <Button asChild variant="outline" size="sm">
                  <Link to="/app/family-approvals">{t('appHome.pendingFamilyApprovals')}</Link>
                </Button>
              ) : null}
              {profile.role === 'admin' || profile.role === 'manager' ? (
                <Button asChild variant="primary" size="sm">
                  <Link to={STAFF_BASE_PATH}>{t('nav.staffPanel')}</Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <section>
        <h2 className="mb-3 text-lg font-bold text-ink">{t('appHome.modulesTitle')}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {MODULES.map((mod) => (
            <Link
              key={mod.labelKey}
              to={mod.to}
              className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface p-5 text-center shadow-brand-sm transition-transform hover:-translate-y-0.5"
            >
              <ModuleIcon name={mod.icon} size={34} />
              <span className="text-sm font-semibold text-ink">{t(mod.labelKey)}</span>
            </Link>
          ))}
        </div>
      </section>
    </PageTransition>
  );
}
