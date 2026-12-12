import { useQuery } from '@tanstack/react-query';
import { Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { Card, CardContent } from '@/components/ui';
import { getLocalizedTriple } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

const DISMISS_PREFIX = 'hpc-banner-dismissed:';

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function BannerStrip() {
  const { i18n } = useTranslation();
  const today = getTodayKey();
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const list: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k?.startsWith(DISMISS_PREFIX) && localStorage.getItem(k) === today) {
        list.push(k.slice(DISMISS_PREFIX.length));
      }
    }
    return list;
  });

  const { data: banners } = useQuery({
    queryKey: ['active-banners', today],
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .eq('is_active', true)
        .lte('starts_at', nowIso)
        .gte('ends_at', nowIso)
        .order('starts_at', { ascending: false })
        .limit(3);
      if (error) return [];
      return data;
    },
  });

  const active = (banners ?? []).filter((b) => !dismissedIds.includes(b.id));
  if (active.length === 0) return null;

  return (
    <div className="space-y-3">
      {active.map((banner) => (
        <Card key={banner.id} className="border-gold bg-brand text-on-brand">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Icon icon={Sparkles} size={20} className="shrink-0 text-gold" />
              <p className="text-sm font-semibold">
                {getLocalizedTriple(banner.text_en, banner.text_gu, banner.text_hi, i18n.language)}
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss banner for today"
              onClick={() => {
                try {
                  localStorage.setItem(`${DISMISS_PREFIX}${banner.id}`, today);
                } catch {
                  // Ignore storage errors
                }
                setDismissedIds((prev) => [...prev, banner.id]);
              }}
              className="rounded-button p-1 text-on-brand/90 hover:bg-white/10"
            >
              <Icon icon={X} size={16} />
            </button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
