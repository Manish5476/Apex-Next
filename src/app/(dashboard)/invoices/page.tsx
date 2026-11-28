import { ModulePlaceholder } from '@/components/layout/module-placeholder';

export default function InvoicesPage() {
  return (
    <ModulePlaceholder
      title="Invoices & Billing"
      description="Sales invoices, PDF generation & payment tracking."
      endpoint="/api/v1/invoices"
    />
  );
}
