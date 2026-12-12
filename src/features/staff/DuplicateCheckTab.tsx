import { AlertTriangle, Search } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  useToast,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';

interface DuplicateCandidate {
  person_id: string;
  full_name: string;
  family_id: string;
  phone_match: boolean;
  name_similarity: number;
}

export function DuplicateCheckTab() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<DuplicateCandidate[] | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    try {
      const { data, error } = await supabase.rpc('detect_duplicate_persons', {
        p_full_name: fullName.trim() || ' ',
        p_phone: phone.trim() || undefined,
      });
      if (error) {
        toast({ title: t('common.errorTitle'), description: error.message, variant: 'error' });
        return;
      }
      setResults(data);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t('profile.duplicateTab')}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              void handleCheck(e);
            }}
            className="grid gap-3 sm:grid-cols-3"
          >
            <Input
              label={t('auth.fullNameLabel')}
              placeholder={t('auth.fullNamePlaceholder')}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
              }}
            />
            <Input
              label={t('auth.phoneLabel')}
              placeholder={t('auth.phonePlaceholder')}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
              }}
            />
            <div className="flex items-end">
              <Button type="submit" loading={checking} className="w-full">
                <Icon icon={Search} size={15} />
                {t('profile.checkDuplicates')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {results === null ? null : results.length === 0 ? (
        <EmptyState title={t('directory.emptyTitle')} description={t('directory.emptyDesc')} />
      ) : (
        <div className="space-y-2.5">
          {results.map((item) => (
            <Card key={item.person_id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link
                    to={`/app/members/${item.person_id}`}
                    className="font-semibold text-ink hover:underline"
                  >
                    {item.full_name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {item.phone_match ? (
                      <Badge variant="error">
                        <Icon icon={AlertTriangle} size={12} className="mr-1" />
                        {t('profile.phoneMatch')}
                      </Badge>
                    ) : null}
                    <Badge variant="brand">
                      {t('profile.nameMatch')}: {Math.round(item.name_similarity * 100)}%
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
