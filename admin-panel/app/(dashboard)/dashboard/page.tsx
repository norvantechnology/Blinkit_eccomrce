'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  ShoppingCart,
  IndianRupee,
  Package,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/catalog/CatalogUi';
import PermissionGate from '@/components/guards/PermissionGate';
import { useAuthStore } from '@/store/authStore';
import { dashboardService, type DashboardResponse } from '@/services/dashboard.service';

const QUICK_LINKS = [
  { label: 'Products & Catalog', href: '/catalog/products', icon: Package, permission: 'products.view', hint: 'Manage all 200+ items & shelves' },
  { label: 'Orders Queue', href: '/orders', icon: ShoppingCart, permission: 'orders.view', hint: 'Track & fulfill live orders' },
  { label: 'Customers', href: '/users/customers', icon: Users, permission: 'customers.view', hint: 'People & accounts' },
];

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const firstName = user?.name?.split(' ')[0] || 'there';
  const [data, setData] = useState<DashboardResponse | null>(null);

  useEffect(() => {
    dashboardService.getOverview().then(setData).catch(() => undefined);
  }, []);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const m = data?.metrics;

  const stats = [
    { label: 'Total Customers', value: m ? String(m.totalCustomers) : '—', note: 'Registered accounts', icon: Users },
    { label: 'Active Catalog', value: m ? String(m.activeProducts) : '—', note: m ? `${m.totalProducts} total SKUs` : 'Products', icon: Package },
    { label: 'Orders Today', value: m ? String(m.ordersToday) : '—', note: m ? `${m.pendingOrders} pending fulfillment` : 'Orders', icon: ShoppingCart },
    { label: 'Total Revenue', value: m ? `₹${Math.round(m.revenueTotal)}` : '—', note: m ? `Today ₹${Math.round(m.revenueToday)}` : 'Gross GMV', icon: IndianRupee },
  ];

  return (
    <div className="w-full space-y-6">
      <PermissionGate
        permission="dashboard.view"
        fallback={<PageHeader title="Dashboard" description="You do not have permission to view the dashboard." />}
      >
        <PageHeader title={`Welcome back, ${firstName}`} description={`${today} · Blinkit-style store & catalog control center`} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.label} padding="md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{s.label}</span>
                  <span className="rounded-lg bg-[#e4f5e8] p-2 text-[#0c831f]">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-[var(--foreground)]">{s.value}</p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">{s.note}</p>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <Card padding="md" className="h-full transition-colors hover:border-[#0c831f]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="rounded-xl bg-[#e4f5e8] p-2.5 text-[#0c831f]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[var(--foreground)]">{item.label}</div>
                        <div className="text-xs text-[var(--muted)]">{item.hint}</div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card padding="none" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--divider)] px-4 py-3">
              <span className="text-sm font-semibold">Recent Orders</span>
              <Link href="/orders" className="text-xs font-semibold text-[#0c831f] hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y divide-[var(--divider)]">
              {!data?.recentOrders?.length ? (
                <p className="px-4 py-6 text-sm text-[var(--muted)]">No orders placed yet.</p>
              ) : (
                data.recentOrders.map((o) => (
                  <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-[var(--surface-soft)]">
                    <div>
                      <div className="font-mono text-xs font-semibold text-[#0c831f]">{o.orderNumber}</div>
                      <div className="text-xs text-[var(--muted)]">{o.customerName} · {o.itemCount} items</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">₹{o.totalAmount}</span>
                      <StatusPill tone={o.status === 'delivered' ? 'green' : o.status === 'cancelled' ? 'red' : 'amber'}>
                        {o.status}
                      </StatusPill>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--divider)] px-4 py-3">
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Low / Out of Stock SKUs
              </span>
              <Link href="/catalog/inventory" className="text-xs font-semibold text-[#0c831f] hover:underline">
                Inventory
              </Link>
            </div>
            <div className="divide-y divide-[var(--divider)]">
              {!data?.lowStock?.length ? (
                <p className="px-4 py-6 text-sm text-[var(--muted)]">All SKUs are well stocked.</p>
              ) : (
                data.lowStock.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <div className="min-w-0 pr-2">
                      <div className="truncate font-medium">{inv.product?.name || inv.sku}</div>
                      <div className="font-mono text-[11px] text-[var(--muted)]">{inv.weightOrSize} · {inv.sku}</div>
                    </div>
                    <StatusPill tone={inv.quantityAvailable === 0 ? 'red' : 'amber'}>
                      {inv.quantityAvailable} left
                    </StatusPill>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </PermissionGate>
    </div>
  );
}
