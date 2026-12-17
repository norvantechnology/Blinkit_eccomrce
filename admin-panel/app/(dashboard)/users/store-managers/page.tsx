'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { usersService, type AdminRoleRow, type AdminStaffRow } from '@/services/users.service';

export default function StoreManagersPage() {
  const [staff, setStaff] = useState<AdminStaffRow[]>([]);
  const [roles, setRoles] = useState<AdminRoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const reload = () => {
    setLoading(true);
    usersService
      .listStaff()
      .then(setStaff)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load store managers')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    usersService
      .listStaff()
      .then(setStaff)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load store managers')))
      .finally(() => setLoading(false));
    usersService
      .listRolesAndPermissions()
      .then((res) => {
        setRoles(res.roles);
        const managerRole = res.roles.find((r) => r.name === 'store_manager') || res.roles[0];
        if (managerRole) setRoleId(managerRole.id);
      })
      .catch(() => {});
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await usersService.createStaff({ name: name.trim(), email: email.trim(), password, roleId });
      setName('');
      setEmail('');
      setPassword('');
      setShowCreate(false);
      setMessage('Staff / Store Manager account created');
      reload();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to create staff account'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row: AdminStaffRow) => {
    setError('');
    try {
      await usersService.toggleStaffStatus(row.id, !row.isActive);
      setMessage(`${row.name} ${!row.isActive ? 'activated' : 'deactivated'}`);
      reload();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update staff status'));
    }
  };

  return (
    <PermissionGate permission="staff.view" fallback={<PageHeader title="Store Managers" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Store Managers & Staff" description="Manage dark-store operators, catalog managers, and admin team access.">
          <Button size="sm" onClick={() => setShowCreate((s) => !s)}>
            {showCreate ? <X className="mr-1.5 h-4 w-4" /> : <Plus className="mr-1.5 h-4 w-4" />}
            {showCreate ? 'Close' : 'Add Staff'}
          </Button>
        </PageHeader>

        {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{message}</div> : null}
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        {showCreate ? (
          <Card padding="lg">
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-5">
              <Input label="Full Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="Store Lead" required />
              <Input label="Email *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="manager@tapigrocery.com" required />
              <Input label="Password *" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 chars" required minLength={6} />
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--foreground)]">Role *</label>
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create Staff'}</Button>
              </div>
            </form>
          </Card>
        ) : null}

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Assigned Store</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[var(--muted)]">Loading staff…</td></tr>
                ) : staff.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[var(--muted)]">No admin or store manager accounts found.</td></tr>
                ) : (
                  staff.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium">{s.name}</td>
                      <td className="px-4 py-3 text-xs text-[var(--muted)]">{s.email}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#0c831f]">
                          {s.role.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">{s.store?.name || 'All Stores'}</td>
                      <td className="px-4 py-3"><StatusPill tone={s.isActive ? 'green' : 'red'}>{s.isActive ? 'Active' : 'Disabled'}</StatusPill></td>
                      <td className="px-4 py-3 text-right">
                        {s.role.name !== 'super_admin' ? (
                          <Button size="sm" variant="secondary" onClick={() => toggleActive(s)}>
                            {s.isActive ? 'Disable' : 'Enable'}
                          </Button>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">Protected</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}
