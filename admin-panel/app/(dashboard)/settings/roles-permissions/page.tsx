'use client';

import { useEffect, useState } from 'react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { apiErrorMessage } from '@/components/catalog/CatalogUi';
import { usersService, type AdminPermissionRow, type AdminRoleRow } from '@/services/users.service';

export default function RolesPermissionsPage() {
  const [roles, setRoles] = useState<AdminRoleRow[]>([]);
  const [permissions, setPermissions] = useState<AdminPermissionRow[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [draftKeys, setDraftKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    usersService
      .listRolesAndPermissions()
      .then((res) => {
        setRoles(res.roles);
        setPermissions(res.permissions);
        const editable = res.roles.find((r) => r.name !== 'super_admin') || res.roles[0];
        if (editable) {
          setSelectedRoleId(editable.id);
          setDraftKeys(editable.permissionKeys);
        }
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load roles and permissions')))
      .finally(() => setLoading(false));
  }, []);

  const selectedRole = roles.find((r) => r.id === selectedRoleId);

  const selectRole = (role: AdminRoleRow) => {
    setSelectedRoleId(role.id);
    setDraftKeys(role.permissionKeys);
    setMessage('');
    setError('');
  };

  const toggleKey = (key: string) => {
    if (!selectedRole || selectedRole.name === 'super_admin') return;
    setDraftKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSave = async () => {
    if (!selectedRole || selectedRole.name === 'super_admin') return;
    setSaving(true);
    setError('');
    try {
      const res = await usersService.updateRolePermissions(selectedRole.id, draftKeys);
      setRoles(res.roles);
      setMessage(`Updated permissions for ${selectedRole.name}`);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to save role permissions'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PermissionGate permission="roles.manage" fallback={<PageHeader title="Roles & Permissions" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title="Roles & Permissions"
          description="Configure fine-grained RBAC permissions for each admin and dark-store role."
        />

        {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{message}</div> : null}
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        {loading ? (
          <Card padding="lg"><p className="text-sm text-[var(--muted)]">Loading permission matrix…</p></Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <Card padding="md" className="space-y-2">
              <h3 className="text-sm font-semibold">Roles</h3>
              <div className="space-y-1.5">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => selectRole(r)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm ${
                      selectedRoleId === r.id ? 'border-[#0c831f] bg-emerald-50 font-semibold text-[#0c831f]' : 'border-[var(--border)] hover:bg-slate-50'
                    }`}
                  >
                    <span>{r.name}</span>
                    <span className="text-xs text-[var(--muted)]">{r.permissionKeys.length} perms</span>
                  </button>
                ))}
              </div>
            </Card>

            <Card padding="md" className="space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div>
                  <h3 className="text-base font-semibold">{selectedRole?.name || 'Select a role'}</h3>
                  <p className="text-xs text-[var(--muted)]">
                    {selectedRole?.name === 'super_admin'
                      ? 'super_admin always retains full unrestricted access.'
                      : selectedRole?.description || 'Toggle permission keys and save.'}
                  </p>
                </div>
                {selectedRole && selectedRole.name !== 'super_admin' ? (
                  <Button size="sm" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Permissions'}</Button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {permissions.map((perm) => {
                  const checked = selectedRole?.name === 'super_admin' || draftKeys.includes(perm.key);
                  return (
                    <label
                      key={perm.id}
                      className="flex items-start gap-2.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={selectedRole?.name === 'super_admin'}
                        onChange={() => toggleKey(perm.key)}
                        className="mt-0.5"
                      />
                      <div>
                        <p className="font-mono font-semibold text-[var(--foreground)]">{perm.key}</p>
                        {perm.description ? <p className="text-[var(--muted)]">{perm.description}</p> : null}
                      </div>
                    </label>
                  );
                })}
              </div>
            </Card>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
