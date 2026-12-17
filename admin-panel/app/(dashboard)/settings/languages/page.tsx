'use client';

import { useEffect, useState } from 'react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { storeSettingsService } from '@/services/store-settings.service';

interface LangItem {
  code: string;
  name: string;
  nativeName: string;
  isDefault: boolean;
  isActive: boolean;
}

export default function LanguagesPage() {
  const [languages, setLanguages] = useState<LangItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    storeSettingsService
      .getLanguages()
      .then(setLanguages)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load languages')))
      .finally(() => setLoading(false));
  }, []);

  const persist = async (next: LangItem[]) => {
    setSaving(true);
    setError('');
    try {
      await storeSettingsService.saveLanguages(next);
      setLanguages(next);
      setMessage('Languages updated');
      window.setTimeout(() => setMessage(''), 2500);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to save languages'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PermissionGate permission="store.manage" fallback={<PageHeader title="Languages" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Storefront Languages" description="Configure supported locales across the storefront and customer app." />
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
        {message ? <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">{message}</div> : null}

        <Card padding="none" className="overflow-hidden">
          <div className="divide-y divide-[var(--divider)]">
            {loading ? (
              <p className="p-4 text-sm text-[var(--muted)]">Loading languages...</p>
            ) : (
              languages.map((lang) => (
                <div key={lang.code} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <div className="font-semibold">
                      {lang.name} ({lang.nativeName})
                      {lang.isDefault ? (
                        <span className="ml-2 rounded bg-[#e4f5e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#0c831f]">
                          Default
                        </span>
                      ) : null}
                    </div>
                    <div className="font-mono text-xs text-[var(--muted)]">Locale: {lang.code}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving || lang.isDefault}
                      onClick={() =>
                        void persist(languages.map((l) => ({ ...l, isDefault: l.code === lang.code })))
                      }
                    >
                      Set Default
                    </Button>
                    <button
                      type="button"
                      disabled={saving || lang.isDefault}
                      onClick={() =>
                        void persist(
                          languages.map((l) => (l.code === lang.code ? { ...l, isActive: !l.isActive } : l)),
                        )
                      }
                    >
                      <StatusPill tone={lang.isActive ? 'green' : 'neutral'}>
                        {lang.isActive ? 'Enabled' : 'Disabled'}
                      </StatusPill>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}
