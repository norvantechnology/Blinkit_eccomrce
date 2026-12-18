'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { apiErrorMessage } from '@/components/catalog/CatalogUi';
import { storeSettingsService } from '@/services/store-settings.service';

interface AuditRow {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
  adminUser: { id: string; name: string; email: string } | null;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    storeSettingsService
      .listAuditLogs({ entity: entityFilter.trim() || undefined, page, limit: 50 })
      .then((res) => {
        setLogs(res.logs);
        setTotal(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load audit logs')))
      .finally(() => setLoading(false));
  }, [entityFilter, page]);

  useEffect(() => {
    const id = window.setTimeout(load, 150);
    return () => window.clearTimeout(id);
  }, [load]);

  return (
    <PermissionGate permission="audit.view" fallback={<PageHeader title="Audit Logs" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Admin Audit Logs" description="Immutable trail of all catalog, order, coupon, and settings mutations.">
          <Button type="button" variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={load}>
            Refresh
          </Button>
        </PageHeader>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-[var(--divider)] p-4">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={entityFilter}
                onChange={(e) => {
                  setEntityFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by entity (e.g. admin, products, orders)..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--muted)]">Loading logs...</td></tr>
                ) : logs.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--muted)]">No audit log records found.</td></tr>
                ) : (
                  logs.map((l) => (
                    <tr key={l.id} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3 text-xs text-[var(--muted)]">{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{l.adminUser?.name || 'Admin'}</div>
                        <div className="text-xs text-[var(--muted)]">{l.adminUser?.email}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0c831f]">{l.action}</td>
                      <td className="px-4 py-3 text-xs">{l.entity}{l.entityId ? ` (${l.entityId.slice(0, 8)}...)` : ''}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--muted)]">{l.ipAddress || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--divider)] px-4 py-3 text-xs text-[var(--muted)]">
            <span>Total {total} entries (Page {page} of {totalPages})</span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}
