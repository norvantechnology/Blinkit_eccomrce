import { ReportsView } from '@/components/reports/ReportsView';

export default function OrderTrendsPage() {
  return <ReportsView focus="orders" title="Order Trends" description="Order volume, status distribution, and average order value." />;
}
