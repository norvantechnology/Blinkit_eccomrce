'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { usersService, type AdminRiderRow } from '@/services/users.service';

export default function DeliveryPartnersPage() {
  const [riders, setRiders] = useState<AdminRiderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleType, setVehicleType] = useState('2-Wheeler EV');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const reload = () => {
    setLoading(true);
    usersService
      .listRiders()
      .then(setRiders)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load delivery partners')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    usersService
      .listRiders()
      .then(setRiders)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load delivery partners')))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await usersService.createRider({ name: name.trim(), phone: phone.trim(), vehicleType: vehicleType.trim() });
      setName('');
      setPhone('');
      setShowCreate(false);
      setMessage('Delivery partner onboarded');
      reload();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to add delivery partner'));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (r: AdminRiderRow, status: 'available' | 'busy' | 'offline') => {
    setError('');
    try {
      await usersService.updateRider(r.id, { status });
      setMessage(`${r.name} marked ${status}`);
      reload();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update rider status'));
    }
  };

  return (
    <PermissionGate permission="riders.view" fallback={<PageHeader title="Delivery Partners" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title="Delivery Partners"
          description="Manage dark-store fleet riders, shift availability, and assignment counts."
        >
          <Button size="sm" onClick={() => setShowCreate((s) => !s)}>
            {showCreate ? <X className="mr-1.5 h-4 w-4" /> : <Plus className="mr-1.5 h-4 w-4" />}
            {showCreate ? 'Close' : 'Add Partner'}
          </Button>
        </PageHeader>

        {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{message}</div> : null}
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        {showCreate ? (
          <Card padding="lg">
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <Input label="Partner Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ravi Patel" required />
              <Input label="Phone *" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876500001" required />
              <Input label="Vehicle Type" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} placeholder="2-Wheeler EV" />
              <div className="flex items-end">
                <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Onboard Rider'}</Button>
              </div>
            </form>
          </Card>
        ) : null}

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Rider</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Deliveries</th>
                  <th className="px-4 py-3">Shift Status</th>
                  <th className="px-4 py-3">Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[var(--muted)]">Loading delivery partners…</td></tr>
                ) : riders.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[var(--muted)]">No delivery partners onboarded yet. Click &quot;Add Partner&quot; to add one.</td></tr>
                ) : (
                  riders.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium">{r.name}</td>
                      <td className="px-4 py-3 text-xs">{r.phone}</td>
                      <td className="px-4 py-3 text-xs text-[var(--muted)]">{r.vehicleType || '2-Wheeler'}</td>
                      <td className="px-4 py-3 font-medium">{r._count?.assignments ?? 0}</td>
                      <td className="px-4 py-3">
                        <select
                          value={r.status}
                          onChange={(e) => updateStatus(r, e.target.value as 'available' | 'busy' | 'offline')}
                          className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1 text-xs capitalize"
                        >
                          <option value="available">Available</option>
                          <option value="busy">Busy</option>
                          <option value="offline">Offline</option>
                        </select>
                      </td>
                      <td className="px-4 py-3"><StatusPill tone={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Suspended'}</StatusPill></td>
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
