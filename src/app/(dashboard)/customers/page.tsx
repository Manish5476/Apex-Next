'use client';

import * as React from 'react';
import { Plus, Users, Building2, CheckCircle2, CreditCard, Mail, Phone, MapPin } from 'lucide-react';
import {
  CUSTOMER_COLUMNS,
  CUSTOMER_FORM_FIELDS,
  customerFormSchema,
  type CustomerFormValues,
} from '@/config/modules/customers.config';
import { customerQueries, customerService } from '@/services/customer.service';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import type { CreateCustomerDto, Customer, UpdateCustomerDto } from '@/types/customer';
import { DataGrid } from '@/components/data-grid';
import { SchemaForm } from '@/components/form';
import { Avatar, AvatarFallback, Badge, Button, Card, CardContent, Drawer } from '@/components/ui';
import { formatCurrency, getInitials } from '@/lib/utils';

export default function CustomersPage() {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingCustomer, setEditingCustomer] = React.useState<Customer | null>(null);
  const [gridVersion, setGridVersion] = React.useState(0);

  const summaryQuery = customerQueries.useList({ page: 1, limit: 100 });
  const createMutation = customerQueries.useCreate();
  const updateMutation = customerQueries.useUpdate();

  const customers = summaryQuery.data?.items ?? [];
  const totalCount = summaryQuery.data?.total ?? customers.length;
  const businessCount = customers.filter((c) => c.type === 'business').length;
  const activeCount = customers.filter((c) => (c.status ?? 'active') === 'active').length;
  const totalCreditLimit = customers.reduce((sum, c) => sum + (c.creditLimit ?? 0), 0);

  const openCreate = () => {
    setEditingCustomer(null);
    setDrawerOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setDrawerOpen(true);
  };

  const handleSubmit = async (values: CustomerFormValues) => {
    const payload: CreateCustomerDto = {
      ...values,
      email: values.email?.trim() || undefined,
      creditLimit: Number.isNaN(values.creditLimit) ? undefined : values.creditLimit,
    };

    try {
      if (editingCustomer) {
        await updateMutation.mutateAsync({ id: editingCustomer._id, data: payload });
        toast.success('Customer updated', values.name);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Customer created', values.name);
      }
      setDrawerOpen(false);
      setGridVersion((v) => v + 1);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Operation failed', apiErr.message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Customer Directory
            </h1>
            <Badge>CRM</Badge>
          </div>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Manage B2B/B2C accounts, tax identifiers, credit limits, and billing profiles.
          </p>
        </div>

        <Button variant="gradient" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Customer
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Total Customers
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{totalCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)] text-[var(--accent-primary)]">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Active Accounts
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{activeCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Business (B2B)
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                {businessCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
              <Building2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Total Credit Line
              </p>
              <p className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {formatCurrency(totalCreditLimit)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500">
              <CreditCard className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <DataGrid<Customer, CreateCustomerDto, UpdateCustomerDto>
        key={gridVersion}
        columns={CUSTOMER_COLUMNS}
        config={{
          gridId: 'crm-customers',
          title: 'Customer',
          service: customerService,
          mode: 'infinite',
          enableSelection: true,
          enableInlineEdit: true,
          exportFileName: 'apex-customers',
          onEdit: openEdit,
          renderDetail: (c) => (
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>{getInitials(c.name)}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{c.name}</h3>
                  <p className="text-xs text-[var(--text-tertiary)]">
                    {c.type === 'business' ? 'Business Account' : 'Individual Account'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                  <Mail className="h-4 w-4 text-[var(--text-tertiary)]" />
                  <span>{c.email || 'No email'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                  <Phone className="h-4 w-4 text-[var(--text-tertiary)]" />
                  <span>{c.phone || 'No phone'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                  <MapPin className="h-4 w-4 text-[var(--text-tertiary)]" />
                  <span>
                    {c.billingAddress?.city
                      ? `${c.billingAddress.city}, ${c.billingAddress.state ?? ''}`
                      : 'No billing address'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-primary)] p-4 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[var(--text-tertiary)]">GSTIN</span>
                  <span className="font-mono font-semibold">{c.gstNumber || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-tertiary)]">Credit Limit</span>
                  <span className="font-semibold">
                    {typeof c.creditLimit === 'number' ? formatCurrency(c.creditLimit) : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-tertiary)]">Payment Terms</span>
                  <span className="font-semibold">{c.paymentTerms || '—'}</span>
                </div>
              </div>

              <Button variant="outline" size="sm" onClick={() => openEdit(c)}>
                Edit Customer
              </Button>
            </div>
          ),
        }}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingCustomer ? 'Edit Customer' : 'Create Customer'}
        description={
          editingCustomer
            ? `Update account profile for ${editingCustomer.name}`
            : 'Add a new customer to your CRM'
        }
        size="lg"
      >
        <SchemaForm
          schema={customerFormSchema}
          fields={CUSTOMER_FORM_FIELDS}
          defaultValues={
            editingCustomer
              ? {
                  name: editingCustomer.name,
                  type: editingCustomer.type ?? 'business',
                  contactPerson: editingCustomer.contactPerson ?? '',
                  email: editingCustomer.email ?? '',
                  phone: editingCustomer.phone ?? '',
                  gstNumber: editingCustomer.gstNumber ?? '',
                  panNumber: editingCustomer.panNumber ?? '',
                  creditLimit: editingCustomer.creditLimit,
                  paymentTerms: editingCustomer.paymentTerms ?? '',
                  status: editingCustomer.status ?? 'active',
                  notes: editingCustomer.notes ?? '',
                }
              : {
                  type: 'business',
                  status: 'active',
                }
          }
          onSubmit={handleSubmit}
          onCancel={() => setDrawerOpen(false)}
          submitLabel={editingCustomer ? 'Save Changes' : 'Create Customer'}
          loading={createMutation.isPending || updateMutation.isPending}
        />
      </Drawer>
    </div>
  );
}
