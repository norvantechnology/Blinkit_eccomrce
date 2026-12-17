'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { usersService, type AdminCustomerRow } from '@/services/users.service';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const reload = (query?: string) => {
    setLoading(true);
    usersService
      .listCustomers({ search: query?.trim() || undefined })
      .then((res) => {
        setCustomers(res.customers);
        setTotal(res.pagination.total);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load customers')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    usersService
      .listCustomers()
      .then((res) => {
        setCustomers(res.customers);
        setTotal(res.pagination.total);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load customers')))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    reload(search);
  };

  const toggleActive = async (c: AdminCustomerRow) => {
    setError('');
    try {
      await usersService.toggleCustomerStatus(c.id, !c.isActive);
      setMessage(`Customer ${c.name || c.phone || c.id.slice(0, 8)} ${!c.isActive ? 'activated' : 'deactivated'}`);
      reload(search);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update customer status'));
    }
  };

  return (
    <PermissionGate permission="customers.view" fallback={<PageHeader title="Customers" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title={`Customers (${total})`}
          description="View registered storefront shoppers, order counts, wallet balances, and account status."
        />

        {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{message}</div> : null}
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        <Card padding="md">
          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer by name, phone, or email..."
                className="pl-9"
              />
            </div>
            <Button type="submit" size="sm">Search</Button>
          </form>
        </Card>

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Addresses</th>
                  <th className="px-4 py-3">Wallet</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-[var(--muted)]">Loading customers…</td></tr>
                ) : customers.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-[var(--muted)]">No customers found.</td></tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--foreground)]">{c.name || 'Unnamed Shopper'}</p>
                        <p className="text-xs text-[var(--muted)]">Joined {new Date(c.createdAt).toLocaleDateString('en-IN')}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p>{c.phone || '—'}</p>
                        <p className="text-[var(--muted)]">{c.email || c.authProvider}</p>
                      </td>
                      <td className="px-4 py-3 font-medium">{c._count.orders}</td>
                      <td className="px-4 py-3 text-[var(--muted)]">{c._count.addresses}</td>
                      <td className="px-4 py-3 font-semibold text-[#0c831f]">₹{c.walletBalance.toFixed(0)}</td>
                      <td className="px-4 py-3"><StatusPill tone={c.isActive ? 'green' : 'red'}>{c.isActive ? 'Active' : 'Blocked'}</StatusPill></td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="secondary" onClick={() => toggleActive(c)}>
                          {c.isActive ? 'Block' : 'Unblock'}
                        </Button>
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
