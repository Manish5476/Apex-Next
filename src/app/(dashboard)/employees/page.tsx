'use client';

import * as React from 'react';
import {
  Plus,
  Users,
  UserCheck,
  Clock,
  Globe,
  Mail,
  Phone,
  Calendar,
  Power,
} from 'lucide-react';
import {
  buildEmployeeFormFields,
  EMPLOYEE_COLUMNS,
  employeeFormSchema,
  type EmployeeFormValues,
} from '@/config/modules/employees.config';
import { employeeQueries, employeeService } from '@/services/employee.service';
import {
  useDepartmentLookup,
  useDesignationLookup,
  useOrganizationLookup,
  useShiftLookup,
} from '@/services/lookup.service';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import type { CreateEmployeeDto, Employee, UpdateEmployeeDto } from '@/types/employee';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { getInitials } from '@/lib/utils';

export default function EmployeesPage() {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingEmployee, setEditingEmployee] = React.useState<Employee | null>(null);
  const [orgFilter, setOrgFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<string>('all');
  const [gridVersion, setGridVersion] = React.useState(0);

  const summaryQuery = employeeQueries.useList({
    page: 1,
    limit: 100,
    filters: {
      ...(orgFilter !== 'all' ? { organizationId: orgFilter } : {}),
      ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
    },
  });

  const createMutation = employeeQueries.useCreate();
  const updateMutation = employeeQueries.useUpdate();

  const orgLookup = useOrganizationLookup();
  const scopedOrgId = orgFilter !== 'all' ? orgFilter : undefined;
  const deptLookup = useDepartmentLookup(scopedOrgId);
  const desigLookup = useDesignationLookup(scopedOrgId);
  const shiftLookup = useShiftLookup(scopedOrgId);

  const employees = summaryQuery.data?.items ?? [];
  const totalCount = summaryQuery.data?.total ?? employees.length;
  const activeCount = employees.filter((e) => e.employment?.status === 'active').length;
  const probationCount = employees.filter((e) => e.employment?.status === 'probation').length;
  const remoteHybridCount = employees.filter(
    (e) => e.employment?.workMode === 'remote' || e.employment?.workMode === 'hybrid'
  ).length;

  const formFields = React.useMemo(
    () =>
      buildEmployeeFormFields({
        departments: deptLookup.data ?? [],
        designations: desigLookup.data ?? [],
        shifts: shiftLookup.data ?? [],
        isEdit: Boolean(editingEmployee),
      }),
    [deptLookup.data, desigLookup.data, shiftLookup.data, editingEmployee]
  );

  const scopedService = React.useMemo(
    () => ({
      ...employeeService,
      list: (params?: Parameters<typeof employeeService.list>[0], signal?: AbortSignal) =>
        employeeService.list(
          {
            ...params,
            filters: {
              ...params?.filters,
              ...(orgFilter !== 'all' ? { organizationId: orgFilter } : {}),
              ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
            },
          },
          signal
        ),
    }),
    [orgFilter, statusFilter]
  );

  const openCreate = () => {
    setEditingEmployee(null);
    setDrawerOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setDrawerOpen(true);
  };

  const handleToggleStatus = async (emp: Employee) => {
    try {
      const updated = await employeeService.toggleStatus(emp._id);
      toast.success('Employee status updated', `${updated.fullName} → ${updated.employment?.status}`);
      setGridVersion((v) => v + 1);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Failed to update status', apiErr.message);
    }
  };

  const handleSubmit = async (values: EmployeeFormValues) => {
    try {
      if (editingEmployee) {
        const updatePayload: UpdateEmployeeDto = {
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone || undefined,
          gender: values.gender,
          departmentId: values.departmentId || undefined,
          designationId: values.designationId || undefined,
          shiftId: values.shiftId || undefined,
          workMode: values.workMode,
          employmentType: values.employmentType,
          status: values.status,
          allowWebPunch: values.allowWebPunch,
        };
        await updateMutation.mutateAsync({ id: editingEmployee._id, data: updatePayload });
        toast.success('Employee updated', `${values.firstName} ${values.lastName}`);
      } else {
        const createPayload: CreateEmployeeDto = {
          employeeCode: values.employeeCode,
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone || undefined,
          gender: values.gender,
          departmentId: values.departmentId || undefined,
          designationId: values.designationId || undefined,
          shiftId: values.shiftId || undefined,
          joiningDate: values.joiningDate || undefined,
          workMode: values.workMode,
          employmentType: values.employmentType,
          allowWebPunch: values.allowWebPunch,
        };
        await createMutation.mutateAsync(createPayload);
        toast.success('Employee created', `${values.firstName} ${values.lastName}`);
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
      {/* Executive Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Workforce Directory
            </h1>
            <Badge>HRMS</Badge>
          </div>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Manage employees, dependent departments/designations, work modes, and status transitions.
          </p>
        </div>

        <Button variant="gradient" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Employee
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Total Workforce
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
                Active Staff
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{activeCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
              <UserCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                On Probation
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                {probationCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Remote / Hybrid
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                {remoteHybridCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
              <Globe className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Organization & Status Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-3">
        <div className="w-full sm:w-64">
          <Select
            value={orgFilter}
            onValueChange={(val) => {
              setOrgFilter(val);
              setGridVersion((v) => v + 1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by Organization" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Organizations (Current Tenant)</SelectItem>
              {(orgLookup.data ?? []).map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-48">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setGridVersion((v) => v + 1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="probation">Probation</SelectItem>
              <SelectItem value="notice_period">Notice Period</SelectItem>
              <SelectItem value="resigned">Resigned</SelectItem>
              <SelectItem value="terminated">Terminated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Config-Driven AG Grid Community */}
      <DataGrid<Employee, CreateEmployeeDto, UpdateEmployeeDto>
        key={gridVersion}
        columns={EMPLOYEE_COLUMNS}
        config={{
          gridId: 'hrms-employees',
          title: 'Employee',
          service: scopedService,
          mode: 'infinite',
          enableSelection: true,
          enableInlineEdit: false,
          exportFileName: 'apex-employees',
          onEdit: openEdit,
          onDuplicate: async (emp) => {
            try {
              const dup = await employeeService.duplicate(emp._id);
              toast.success('Employee duplicated', dup.fullName);
              setGridVersion((v) => v + 1);
            } catch (err) {
              const apiErr = err as ApiError;
              toast.error('Duplicate failed', apiErr.message);
            }
          },
          renderDetail: (emp) => {
            const name =
              emp.fullName ||
              `${emp.personal?.firstName ?? ''} ${emp.personal?.lastName ?? ''}`.trim();
            return (
              <div className="flex flex-col gap-5">
                <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="text-sm">{getInitials(name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="truncate text-base font-bold text-[var(--text-primary)]">{name}</h3>
                    <p className="text-xs font-mono text-[var(--text-tertiary)]">
                      {emp.employeeCode}
                    </p>
                  </div>
                  <Badge variant={emp.employment?.status === 'active' ? 'success' : 'secondary'}>
                    {emp.employment?.status ?? 'active'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-3 text-sm">
                  <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                    <Mail className="h-4 w-4 text-[var(--text-tertiary)]" />
                    <span>{emp.personal?.email ?? '—'}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                    <Phone className="h-4 w-4 text-[var(--text-tertiary)]" />
                    <span>{emp.personal?.phone || 'Not provided'}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                    <Calendar className="h-4 w-4 text-[var(--text-tertiary)]" />
                    <span>
                      Joined:{' '}
                      {emp.employment?.joiningDate
                        ? new Date(emp.employment.joiningDate).toLocaleDateString()
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(emp)} className="flex-1">
                    Edit Profile
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleToggleStatus(emp)}
                    className="flex-1"
                  >
                    <Power className="h-3.5 w-3.5" />
                    Toggle Status
                  </Button>
                </div>
              </div>
            );
          },
        }}
      />

      {/* Create / Edit Slide-Over Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingEmployee ? 'Edit Employee' : 'Add New Employee'}
        description={
          editingEmployee
            ? `Update workforce record for ${editingEmployee.fullName}`
            : 'Onboard a new employee into your organization'
        }
        size="lg"
      >
        <SchemaForm
          schema={employeeFormSchema}
          fields={formFields}
          defaultValues={
            editingEmployee
              ? {
                  employeeCode: editingEmployee.employeeCode,
                  firstName: editingEmployee.personal?.firstName ?? '',
                  lastName: editingEmployee.personal?.lastName ?? '',
                  email: editingEmployee.personal?.email ?? '',
                  phone: editingEmployee.personal?.phone ?? '',
                  gender: editingEmployee.personal?.gender,
                  departmentId: editingEmployee.employment?.departmentId ?? '',
                  designationId: editingEmployee.employment?.designationId ?? '',
                  shiftId: editingEmployee.attendanceConfig?.shiftId ?? '',
                  joiningDate: editingEmployee.employment?.joiningDate?.slice(0, 10) ?? '',
                  workMode: editingEmployee.employment?.workMode ?? 'on_site',
                  employmentType: editingEmployee.employment?.employmentType ?? 'full_time',
                  status: editingEmployee.employment?.status ?? 'active',
                  allowWebPunch: editingEmployee.attendanceConfig?.allowWebPunch ?? true,
                }
              : {
                  workMode: 'on_site',
                  employmentType: 'full_time',
                  status: 'active',
                  allowWebPunch: true,
                }
          }
          onSubmit={handleSubmit}
          onCancel={() => setDrawerOpen(false)}
          submitLabel={editingEmployee ? 'Save Changes' : 'Create Employee'}
          loading={createMutation.isPending || updateMutation.isPending}
        />
      </Drawer>
    </div>
  );
}
