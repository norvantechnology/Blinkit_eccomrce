import { ReportsView } from '@/components/reports/ReportsView';

export default function InventoryReportsPage() {
  return <ReportsView focus="inventory" title="Inventory Reports" description="Stock health across SKUs: healthy, low-stock, and out-of-stock." />;
}
