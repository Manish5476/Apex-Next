'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Plus,
  Building2,
  CheckCircle2,
  PauseCircle,
  FileBadge,
  Mail,
  Phone,
  Users,
  Power,
} from 'lucide-react';
import {
  createOrganizationFormSchema,
  ORGANIZATION_COLUMNS,
  ORGANIZATION_CREATE_FIELDS,
  ORGANIZATION_UPDATE_FIELDS,
  updateOrganizationFormSchema,
  type CreateOrganizationFormValues,
  type UpdateOrganizationFormValues,
} from '@/config/modules/organizations.config';
import { organizationQueries, organizationService } from '@/services/organization.service';
import { employeeService } from '@/services/employee.service';
import { customerService } from '@/services/customer.service';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import type {
  CreateOrganizationDto,
  Organization,
  UpdateOrganizationDto,
} from '@/types/organization';
import { DataGrid } from '@/components/data-grid';
import { SchemaForm } from '@/components/form';
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Card,
  CardContent,
  Drawer,
  Skeleton,
} from '@/components/ui';
import { getInitials } from '@/lib/utils';

function OrganizationRelatedPanel({ org }: { org: Organization }) {
  const empQuery = useQuery({
    queryKey: ['org-related-employees', org._id],
    queryFn: () => employeeService.list({ page: 1, limit: 5, filters: { organizationId: org._id } }),
  });
  const custQuery = useQuery({
    queryKey: ['org-related-customers', org._id],
    queryFn: () => customerService.list({ page: 1, limit: 5 }),
  });

  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="rounded-xl border border-[var(--border-primary)] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> Employees
          </span>
          <Badge>{empQuery.data?.total ?? 0}</Badge>
        </div>
        {empQuery.isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : (empQuery.data?.items.length ?? 0) === 0 ? (
          <p className="text-xs text-[var(--text-tertiary)]">No employees linked yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {empQuery.data?.items.map((emp) => (
              <li
                key={emp._id}
                className="flex items-center justify-between text-xs text-[var(--text-secondary)]"
              >
                <span className="font-medium text-[var(--text-primary)]">{emp.fullName}</span>
                <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                  {emp.employeeCode}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-[var(--border-primary)] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
            Customers (Current Tenant)
          </span>
          <Badge variant="secondary">{custQuery.data?.total ?? 0}</Badge>
        </div>
        {custQuery.isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : (custQuery.data?.items.length ?? 0) === 0 ? (
          <p className="text-xs text-[var(--text-tertiary)]">No customers recorded.</p>
        ) : (
          <ul className="space-y-1.5">
            {custQuery.data?.items.map((c) => (
              <li
                key={c._id}
                className="flex items-center justify-between text-xs text-[var(--text-secondary)]"
              >
                <span className="font-medium text-[var(--text-primary)]">{c.name}</span>
                <span>{c.type ?? 'individual'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function OrganizationsPage() {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingOrg, setEditingOrg] = React.useState<Organization | null>(null);
  const [gridVersion, setGridVersion] = React.useState(0);

  const summaryQuery = organizationQueries.useList({ page: 1, limit: 100 });
  const createMutation = organizationQueries.useCreate();
  const updateMutation = organizationQueries.useUpdate();

  const orgs = summaryQuery.data?.items ?? [];
  const totalCount = summaryQuery.data?.total ?? orgs.length;
  const activeCount = orgs.filter((o) => o.isActive).length;
  const inactiveCount = orgs.filter((o) => !o.isActive).length;
  const gstCount = orgs.filter((o) => Boolean(o.gstNumber)).length;

  const openCreate = () => {
    setEditingOrg(null);
    setDrawerOpen(true);
  };

  const openEdit = (org: Organization) => {
    setEditingOrg(org);
    setDrawerOpen(true);
  };

  const handleToggleStatus = async (org: Organization) => {
    try {
      const updated = await organizationService.toggleStatus(org._id);
      toast.success(
        updated.isActive ? 'Organization activated' : 'Organization deactivated',
        updated.name
      );
      setGridVersion((v) => v + 1);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Failed to toggle status', apiErr.message);
    }
  };

  const handleCreateSubmit = async (values: CreateOrganizationFormValues) => {
    try {
      const payload: CreateOrganizationDto = {
        ...values,
        primaryEmail: values.primaryEmail?.trim() || undefined,
        primaryPhone: values.primaryPhone?.trim() || undefined,
        uniqueShopId: values.uniqueShopId?.trim() || undefined,
        gstNumber: values.gstNumber?.trim() || undefined,
      };
      await createMutation.mutateAsync(payload);
      toast.success('Organization created', values.organizationName);
      setDrawerOpen(false);
      setGridVersion((v) => v + 1);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Create failed', apiErr.message);
    }
  };

  const handleUpdateSubmit = async (values: UpdateOrganizationFormValues) => {
    if (!editingOrg) return;
    try {
      const payload: UpdateOrganizationDto = {
        ...values,
        primaryEmail: values.primaryEmail?.trim() || undefined,
        primaryPhone: values.primaryPhone?.trim() || undefined,
        uniqueShopId: values.uniqueShopId?.trim() || undefined,
        gstNumber: values.gstNumber?.trim() || undefined,
      };
      await updateMutation.mutateAsync({ id: editingOrg._id, data: payload });
      toast.success('Organization updated', values.name);
      setDrawerOpen(false);
      setGridVersion((v) => v + 1);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Update failed', apiErr.message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Organizations
            </h1>
            <Badge>Tenants</Badge>
          </div>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Manage tenant organizations, shop identifiers, tax profiles, and operational status.
          </p>
        </div>

        <Button variant="gradient" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Organization
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Total Organizations
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{totalCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)] text-[var(--accent-primary)]">
              <Building2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Active Tenants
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
                Inactive
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                {inactiveCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500">
              <PauseCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                GST Registered
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{gstCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
              <FileBadge className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reusable AG Grid Community */}
      <DataGrid<Organization, CreateOrganizationDto, UpdateOrganizationDto>
        key={gridVersion}
        columns={ORGANIZATION_COLUMNS}
        config={{
          gridId: 'platform-organizations',
          title: 'Organization',
          service: organizationService,
          mode: 'infinite',
          enableSelection: true,
          enableInlineEdit: true,
          exportFileName: 'apex-organizations',
          onEdit: openEdit,
          onDuplicate: async (org) => {
            try {
              const dup = await organizationService.duplicate(org._id);
              toast.success('Organization duplicated', dup.name);
              setGridVersion((v) => v + 1);
            } catch (err) {
              const apiErr = err as ApiError;
              toast.error('Duplicate failed', apiErr.message);
            }
          },
          renderDetail: (org) => (
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>{getInitials(org.name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                    {org.name}
                  </h3>
                  <p className="text-xs font-mono text-[var(--text-tertiary)]">{org.uniqueShopId}</p>
                </div>
                <Badge variant={org.isActive ? 'success' : 'secondary'}>
                  {org.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-2.5 text-sm">
                <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                  <Mail className="h-4 w-4 text-[var(--text-tertiary)]" />
                  <span>{org.primaryEmail || 'No primary email'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                  <Phone className="h-4 w-4 text-[var(--text-tertiary)]" />
                  <span>{org.primaryPhone || 'No primary phone'}</span>
                </div>
              </div>

              <OrganizationRelatedPanel org={org} />

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(org)} className="flex-1">
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleToggleStatus(org)}
                  className="flex-1"
                >
                  <Power className="h-3.5 w-3.5" />
                  {org.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </div>
          ),
        }}
      />

      {/* Create / Edit Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingOrg ? 'Edit Organization' : 'Create Organization'}
        description={
          editingOrg
            ? `Update profile for ${editingOrg.name}`
            : 'Provision a new tenant organization and owner account'
        }
        size="lg"
      >
        {editingOrg ? (
          <SchemaForm
            schema={updateOrganizationFormSchema}
            fields={ORGANIZATION_UPDATE_FIELDS}
            defaultValues={{
              name: editingOrg.name,
              uniqueShopId: editingOrg.uniqueShopId,
              primaryEmail: editingOrg.primaryEmail ?? '',
              primaryPhone: editingOrg.primaryPhone ?? '',
              gstNumber: editingOrg.gstNumber ?? '',
            }}
            onSubmit={handleUpdateSubmit}
            onCancel={() => setDrawerOpen(false)}
            submitLabel="Save Changes"
            loading={updateMutation.isPending}
          />
        ) : (
          <SchemaForm
            schema={createOrganizationFormSchema}
            fields={ORGANIZATION_CREATE_FIELDS}
            onSubmit={handleCreateSubmit}
            onCancel={() => setDrawerOpen(false)}
            submitLabel="Create Organization"
            loading={createMutation.isPending}
          />
        )}
      </Drawer>
    </div>
  );
}
