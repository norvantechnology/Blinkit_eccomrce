'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, RefreshCw } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { apiErrorMessage } from '@/components/catalog/CatalogUi';
import { reportsService, type AdminReportsData } from '@/services/reports.service';

export function ReportsView({
  title,
  description,
  focus = 'sales',
}: {
  title: string;
  description: string;
  focus?: 'sales' | 'revenue' | 'orders' | 'retention' | 'products' | 'inventory';
}) {
  const [data, setData] = useState<AdminReportsData | null>(null);
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = (nextRange: '7d' | '30d' | 'all' = range) => {
    setLoading(true);
    setError('');
    reportsService
      .get(nextRange)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load analytics report')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reportsService
      .get(range)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load analytics report')))
      .finally(() => setLoading(false));
  }, [range]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Orders', String(data.sales.totalOrders)],
      ['Gross Revenue (INR)', String(data.sales.grossRevenue)],
      ['Net Revenue (INR)', String(data.sales.netRevenue)],
      ['Tax Total (INR)', String(data.sales.taxTotal)],
      ['Discounts (INR)', String(data.sales.discountTotal)],
      ['Average Order Value (INR)', String(data.sales.avgOrderValue)],
      ['Total Customers', String(data.retention.totalCustomers)],
      ['Repeat Rate (%)', String(data.retention.repeatRatePercent)],
      ['Total SKUs', String(data.inventoryHealth.totalSkus)],
      ['In Stock SKUs', String(data.inventoryHealth.inStock)],
      ['Low Stock SKUs', String(data.inventoryHealth.lowStock)],
      ['Out of Stock SKUs', String(data.inventoryHealth.outOfStock)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blinkit-${focus}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PermissionGate permission="reports.view" fallback={<PageHeader title={title} description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title={title} description={description}>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as '7d' | '30d' | 'all')}
            className="h-9 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Time</option>
            <option value="30d">Last 30 Days</option>
            <option value="7d">Last 7 Days</option>
          </select>
          <Button type="button" variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={exportCsv} disabled={!data}>
            Export CSV
          </Button>
          <Button type="button" variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => load(range)}>
            Refresh
          </Button>
        </PageHeader>

        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Sales', href: '/reports/sales', id: 'sales' },
            { label: 'Revenue', href: '/reports/revenue', id: 'revenue' },
            { label: 'Order Trends', href: '/reports/order-trends', id: 'orders' },
            { label: 'Customer Retention', href: '/reports/customer-retention', id: 'retention' },
            { label: 'Product Performance', href: '/reports/product-performance', id: 'products' },
            { label: 'Inventory', href: '/reports/inventory', id: 'inventory' },
          ].map((tab) => (
            <Link
              key={tab.id}
              href={tab.href}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                focus === tab.id
                  ? 'border-[#0c831f] bg-[#0c831f] text-white'
                  : 'border-[var(--border)] bg-white text-[var(--foreground)] hover:bg-[var(--surface-soft)]'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}

        {loading || !data ? (
          <Card padding="lg">
            <p className="text-sm text-[var(--muted)]">Loading report metrics...</p>
          </Card>
        ) : (
          <>
            {focus === 'inventory' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Total SKUs</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{data.inventoryHealth.totalSkus}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Active store inventory</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Healthy Stock</p>
                  <p className="mt-1 text-2xl font-bold text-[#0c831f]">{data.inventoryHealth.inStock}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Above low-stock threshold</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Low Stock</p>
                  <p className="mt-1 text-2xl font-bold text-amber-600">{data.inventoryHealth.lowStock}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">1–10 units remaining</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Out of Stock</p>
                  <p className="mt-1 text-2xl font-bold text-red-600">{data.inventoryHealth.outOfStock}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">0 units available</p>
                </Card>
              </div>
            ) : focus === 'retention' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Total Customers</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{data.retention.totalCustomers}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Active accounts</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Ordering Customers</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{data.retention.orderingCustomers}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Placed at least 1 order</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Repeat Customers</p>
                  <p className="mt-1 text-2xl font-bold text-[#0c831f]">{data.retention.repeatCustomers}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">2+ orders placed</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Repeat Rate</p>
                  <p className="mt-1 text-2xl font-bold text-[#0c831f]">{data.retention.repeatRatePercent}%</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Repeat / ordering</p>
                </Card>
              </div>
            ) : focus === 'revenue' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Gross Revenue</p>
                  <p className="mt-1 text-2xl font-bold text-[#0c831f]">₹{data.sales.grossRevenue.toFixed(0)}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">{data.sales.totalOrders} orders</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Net Revenue</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">₹{data.sales.netRevenue.toFixed(0)}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">After discounts &amp; tax</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Tax Collected</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">₹{data.sales.taxTotal.toFixed(0)}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Delivery fees: ₹{data.sales.deliveryFeeTotal.toFixed(0)}</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Discounts Given</p>
                  <p className="mt-1 text-2xl font-bold text-amber-600">₹{data.sales.discountTotal.toFixed(0)}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">AOV: ₹{data.sales.avgOrderValue}</p>
                </Card>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Gross Revenue</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">₹{data.sales.grossRevenue.toFixed(0)}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Net: ₹{data.sales.netRevenue.toFixed(0)}</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Total Orders</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{data.sales.totalOrders}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">AOV: ₹{data.sales.avgOrderValue}</p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Customer Retention</p>
                  <p className="mt-1 text-2xl font-bold text-[#0c831f]">{data.retention.repeatRatePercent}%</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {data.retention.repeatCustomers} repeat / {data.retention.totalCustomers} total users
                  </p>
                </Card>
                <Card padding="md">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Inventory SKUs</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{data.inventoryHealth.totalSkus}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {data.inventoryHealth.inStock} healthy · {data.inventoryHealth.outOfStock} OOS
                  </p>
                </Card>
              </div>
            )}

            {focus === 'orders' ? (
              <Card padding="md">
                <h3 className="mb-3 text-sm font-semibold">Order Status Breakdown</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {Object.entries(data.statusBreakdown).map(([status, count]) => (
                    <div key={status} className="rounded-lg border border-[var(--divider)] bg-[var(--surface-soft)] px-3 py-2.5">
                      <p className="text-xs font-medium capitalize text-[var(--muted)]">{status.replace(/_/g, ' ')}</p>
                      <p className="mt-1 text-lg font-bold text-[var(--foreground)]">{count}</p>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            {focus === 'revenue' ? (
              <Card padding="md">
                <h3 className="mb-3 text-sm font-semibold">Payment Method &amp; Status Breakdown</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {data.paymentBreakdown.map((pm, idx) => (
                    <div key={`${pm.method}-${pm.status}-${idx}`} className="flex items-center justify-between rounded-lg border border-[var(--divider)] bg-[var(--surface-soft)] px-3 py-2.5 text-sm">
                      <div>
                        <p className="font-semibold uppercase text-[var(--foreground)]">{pm.method}</p>
                        <p className="text-xs capitalize text-[var(--muted)]">{pm.status} · {pm.count} orders</p>
                      </div>
                      <span className="font-bold text-[#0c831f]">₹{pm.amount.toFixed(0)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            <Card padding="md">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  {focus === 'orders' ? 'Daily Order Volume & Revenue' : 'Daily Revenue & Orders Trend'}
                </h3>
                <span className="text-xs text-[var(--muted)]">{data.dailySeries.length} active days</span>
              </div>
              {data.dailySeries.length === 0 ? (
                <p className="text-sm text-[var(--muted)] py-4">No completed order days in this range yet.</p>
              ) : (
                <div className="flex items-end gap-2 h-36 overflow-x-auto pb-1">
                  {(() => {
                    const maxVal = Math.max(
                      ...data.dailySeries.map((d) => (focus === 'orders' ? d.orders : d.revenue)),
                      1,
                    );
                    return data.dailySeries.map((d) => {
                      const val = focus === 'orders' ? d.orders : d.revenue;
                      return (
                        <div key={d.date} className="flex flex-col items-center min-w-[44px] flex-1 gap-1">
                          <span className="text-[10px] font-medium text-[#0c831f]">
                            {focus === 'orders' ? `${d.orders} ord` : `₹${d.revenue.toFixed(0)}`}
                          </span>
                          <div className="w-full bg-slate-100 rounded-t h-24 flex items-end overflow-hidden">
                            <div
                              className="w-full bg-[#0c831f] rounded-t transition-all"
                              style={{ height: `${Math.max(8, Math.round((val / maxVal) * 100))}%` }}
                              title={`${d.date}: ${d.orders} orders, ₹${d.revenue.toFixed(0)}`}
                            />
                          </div>
                          <span className="text-[10px] text-[var(--muted)]">{d.date.slice(5)}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </Card>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card padding="none" className="overflow-hidden">
                <div className="border-b border-[var(--divider)] px-4 py-3 text-sm font-semibold">
                  Category Product Distribution
                </div>
                <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--divider)]">
                  {data.categoryDistribution.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                      <span className="font-medium text-[var(--foreground)]">{c.name}</span>
                      <span className="rounded-full bg-[#e4f5e8] px-2.5 py-0.5 text-xs font-semibold text-[#0c831f]">
                        {c.productCount} products
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card padding="none" className="overflow-hidden">
                <div className="border-b border-[var(--divider)] px-4 py-3 text-sm font-semibold">
                  Top Selling Products &amp; Order Breakdown
                </div>
                <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--divider)]">
                  {data.topProducts.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-[var(--muted)]">No completed order items yet.</p>
                  ) : (
                    data.topProducts.map((tp) => (
                      <div key={tp.name} className="flex items-center justify-between px-4 py-2.5 text-sm">
                        <span className="truncate pr-3 font-medium">{tp.name}</span>
                        <span className="shrink-0 text-xs font-semibold text-[var(--muted-foreground)]">
                          {tp.unitsSold} units · ₹{tp.revenue.toFixed(0)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </PermissionGate>
  );
}
