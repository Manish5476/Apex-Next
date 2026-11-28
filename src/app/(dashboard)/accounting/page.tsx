import { ModulePlaceholder } from '@/components/layout/module-placeholder';

export default function AccountingPage() {
  return (
    <ModulePlaceholder
      title="Accounting & Ledger"
      description="Chart of accounts, ledgers, payments, EMI & reconciliation."
      endpoint="/api/v1/accounting"
    />
  );
}
