'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { apiErrorMessage } from '@/components/catalog/CatalogUi';
import { usersService, type AdminRoleRow } from '@/services/users.service';

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<AdminRoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    usersService
      .listRolesAndPermissions()
      .then((res) => setRoles(res.roles))
      .catch((err) => setError(apiErrorMessage(err, 'Could not load admin roles')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PermissionGate permission="roles.manage" fallback={<PageHeader title="Admin Roles" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title="Admin Roles"
          description="Overview of RBAC roles, assigned staff counts, and permission scopes."
        >
          <Link href="/settings/roles-permissions" className="rounded-lg bg-[#0c831f] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#096b18]">
            Edit Role Permissions
          </Link>
        </PageHeader>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <Card padding="lg"><p className="text-sm text-[var(--muted)]">Loading roles…</p></Card>
          ) : (
            roles.map((role) => (
              <Card key={role.id} padding="md" className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[var(--foreground)]">{role.name}</h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[var(--muted)]">
                    {role.adminCount} staff
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)]">{role.description || 'Operational admin role'}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {role.permissionKeys.slice(0, 8).map((k) => (
                    <span key={k} className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-[#0c831f]">
                      {k}
                    </span>
                  ))}
                  {role.permissionKeys.length > 8 ? (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-[var(--muted)]">
                      +{role.permissionKeys.length - 8} more
                    </span>
                  ) : null}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
