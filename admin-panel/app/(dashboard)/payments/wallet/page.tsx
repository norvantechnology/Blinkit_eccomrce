'use client';

import { useEffect, useState } from 'react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { paymentsService, type AdminWalletRow, type AdminWalletTx } from '@/services/payments.service';

export default function WalletPage() {
  const [wallets, setWallets] = useState<AdminWalletRow[]>([]);
  const [transactions, setTransactions] = useState<AdminWalletTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = () => {
    setLoading(true);
    paymentsService
      .wallets()
      .then((res) => {
        setWallets(res.wallets);
        setTransactions(res.transactions);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load wallets')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    paymentsService
      .wallets()
      .then((res) => {
        setWallets(res.wallets);
        setTransactions(res.transactions);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load wallets')))
      .finally(() => setLoading(false));
  }, []);

  const creditWallet = async (userId: string, name: string) => {
    const raw = window.prompt(`Credit amount (₹) for ${name}:`, '50');
    if (!raw || !(Number(raw) > 0)) return;
    setError('');
    try {
      await paymentsService.adjustWallet(userId, { type: 'credit', amount: Number(raw), reason: 'Admin promo credit' });
      setMessage(`Credited ₹${raw} to ${name}`);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to adjust wallet'));
    }
  };

  return (
    <PermissionGate permission="wallet.manage" fallback={<PageHeader title="Customer Wallets" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Customer Wallets & Ledger" description="Manage Tapi Cash wallet balances, credits, and refund transactions." />
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
        {message ? <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">{message}</div> : null}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-[var(--divider)] px-4 py-3 text-sm font-semibold">Wallets ({wallets.length})</div>
            <div className="divide-y divide-[var(--divider)]">
              {loading ? <p className="p-4 text-sm text-[var(--muted)]">Loading...</p> : wallets.length === 0 ? (
                <p className="p-4 text-sm text-[var(--muted)]">No customer wallets yet.</p>
              ) : wallets.map((w) => (
                <div key={w.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <div className="font-semibold">{w.user?.name || w.user?.phone || 'Customer'}</div>
                    <div className="text-xs text-[var(--muted)]">{w.transactionCount} transactions</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#0c831f]">₹{w.balance}</span>
                    <Button type="button" size="sm" variant="outline" onClick={() => void creditWallet(w.userId, w.user?.name || 'Customer')}>
                      + Credit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-[var(--divider)] px-4 py-3 text-sm font-semibold">Recent Ledger</div>
            <div className="divide-y divide-[var(--divider)]">
              {transactions.length === 0 ? (
                <p className="p-4 text-sm text-[var(--muted)]">No wallet transactions yet.</p>
              ) : transactions.map((t) => (
                <div key={t.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <div className="font-medium">{t.reason}</div>
                    <div className="text-xs text-[var(--muted)]">{t.customer?.name || t.customer?.phone || 'Customer'}</div>
                  </div>
                  <StatusPill tone={t.type === 'credit' ? 'green' : 'red'}>
                    {t.type === 'credit' ? '+' : '-'}₹{t.amount}
                  </StatusPill>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </PermissionGate>
  );
}
