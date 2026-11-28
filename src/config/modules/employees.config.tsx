'use client';

import type { ICellRendererParams } from 'ag-grid-community';
import { z } from 'zod';
import type { FormFieldConfig } from '@/components/form';
import { Avatar, AvatarFallback, Badge } from '@/components/ui';
import { getInitials } from '@/lib/utils';
import type { GridColumnSchema, SelectOption } from '@/types';
import type { Employee, EmployeeStatus, EmployeeWorkMode } from '@/types/employee';

const STATUS_BADGE_MAP: Record<
  EmployeeStatus,
  { label: string; variant: 'success' | 'warning' | 'destructive' | 'secondary' }
> = {
  active: { label: 'Active', variant: 'success' },
  probation: { label: 'Probation', variant: 'warning' },
  notice_period: { label: 'Notice Period', variant: 'warning' },
  resigned: { label: 'Resigned', variant: 'secondary' },
  terminated: { label: 'Terminated', variant: 'destructive' },
};

const WORK_MODE_LABEL: Record<EmployeeWorkMode, string> = {
  on_site: 'On-Site',
  remote: 'Remote',
  hybrid: 'Hybrid',
};

export const EMPLOYEE_COLUMNS: GridColumnSchema<Employee>[] = [
  {
    field: 'employeeCode',
    headerName: 'Code',
    width: 115,
    pinned: 'left',
    editable: false,
  },
  {
    field: 'fullName',
    headerName: 'Employee',
    minWidth: 230,
    flex: 1.4,
    editable: false,
    cellRenderer: (params: ICellRendererParams<Employee>) => {
      const emp = params.data;
      if (!emp) return null;
      const name =
        emp.fullName ||
        `${emp.personal?.firstName ?? ''} ${emp.personal?.lastName ?? ''}`.trim();
      return (
        <div className="flex h-full items-center gap-2.5">
          <Avatar className="h-7 w-7 shrink-0">
            <AvatarFallback className="text-[10px]">{getInitials(name)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="truncate font-semibold text-xs text-[var(--text-primary)]">
              {name}
            </span>
            <span className="truncate text-[11px] text-[var(--text-tertiary)]">
              {emp.personal?.email ?? '—'}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    field: 'personal',
    headerName: 'Phone',
    width: 145,
    editable: false,
    sortable: false,
    valueFormatter: (p) => p.data?.personal?.phone || '—',
  },
  {
    field: 'employment',
    headerName: 'Work Mode',
    width: 125,
    editable: false,
    sortable: false,
    cellRenderer: (params: ICellRendererParams<Employee>) => {
      const mode = params.data?.employment?.workMode;
      if (!mode) return '—';
      return <Badge variant="outline">{WORK_MODE_LABEL[mode] ?? mode}</Badge>;
    },
  },
  {
    field: 'organizationId',
    headerName: 'Status',
    width: 135,
    editable: false,
    sortable: false,
    cellRenderer: (params: ICellRendererParams<Employee>) => {
      const status = params.data?.employment?.status ?? 'active';
      const meta = STATUS_BADGE_MAP[status] ?? { label: status, variant: 'secondary' as const };
      return <Badge variant={meta.variant}>{meta.label}</Badge>;
    },
  },
  {
    field: 'createdAt',
    headerName: 'Joined',
    width: 130,
    editable: false,
    filterType: 'date',
    valueFormatter: (p) => {
      const dt = p.data?.employment?.joiningDate ?? p.value;
      return dt ? new Date(String(dt)).toLocaleDateString() : '—';
    },
  },
];

export const employeeFormSchema = z.object({
  employeeCode: z.string().min(2, 'Code must be at least 2 characters').max(30),
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  departmentId: z.string().optional(),
  designationId: z.string().optional(),
  shiftId: z.string().optional(),
  joiningDate: z.string().optional(),
  workMode: z.enum(['on_site', 'remote', 'hybrid']).default('on_site'),
  employmentType: z.enum(['full_time', 'part_time', 'contract', 'intern']).default('full_time'),
  status: z
    .enum(['active', 'probation', 'notice_period', 'resigned', 'terminated'])
    .default('active'),
  allowWebPunch: z.boolean().default(true),
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

export function buildEmployeeFormFields(lookups: {
  departments: SelectOption[];
  designations: SelectOption[];
  shifts: SelectOption[];
  isEdit: boolean;
}): FormFieldConfig<EmployeeFormValues>[] {
  return [
    {
      name: 'employeeCode',
      label: 'Employee Code',
      type: 'text',
      placeholder: 'EMP-1001',
      required: true,
      disabled: lookups.isEdit,
    },
    {
      name: 'status',
      label: 'Employment Status',
      type: 'select',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Probation', value: 'probation' },
        { label: 'Notice Period', value: 'notice_period' },
        { label: 'Resigned', value: 'resigned' },
        { label: 'Terminated', value: 'terminated' },
      ],
    },
    {
      name: 'firstName',
      label: 'First Name',
      type: 'text',
      placeholder: 'Jordan',
      required: true,
    },
    {
      name: 'lastName',
      label: 'Last Name',
      type: 'text',
      placeholder: 'Taylor',
      required: true,
    },
    {
      name: 'email',
      label: 'Work Email',
      type: 'email',
      placeholder: 'jordan@enterprise.com',
      required: true,
    },
    {
      name: 'phone',
      label: 'Phone Number',
      type: 'text',
      placeholder: '+91 98765 43210',
    },
    {
      name: 'departmentId',
      label: 'Department',
      type: 'select',
      placeholder: 'Select department',
      options: lookups.departments,
    },
    {
      name: 'designationId',
      label: 'Designation',
      type: 'select',
      placeholder: 'Select designation',
      options: lookups.designations,
    },
    {
      name: 'shiftId',
      label: 'Shift',
      type: 'select',
      placeholder: 'Select shift',
      options: lookups.shifts,
    },
    {
      name: 'joiningDate',
      label: 'Joining Date',
      type: 'date',
    },
    {
      name: 'workMode',
      label: 'Work Mode',
      type: 'select',
      options: [
        { label: 'On-Site', value: 'on_site' },
        { label: 'Remote', value: 'remote' },
        { label: 'Hybrid', value: 'hybrid' },
      ],
    },
    {
      name: 'employmentType',
      label: 'Employment Type',
      type: 'select',
      options: [
        { label: 'Full-Time', value: 'full_time' },
        { label: 'Part-Time', value: 'part_time' },
        { label: 'Contract', value: 'contract' },
        { label: 'Intern', value: 'intern' },
      ],
    },
    {
      name: 'gender',
      label: 'Gender',
      type: 'select',
      colSpan: 2,
      options: [
        { label: 'Male', value: 'male' },
        { label: 'Female', value: 'female' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'allowWebPunch',
      label: 'Allow Web Attendance Punch',
      description: 'Permit employee to clock in/out from the web portal',
      type: 'switch',
      colSpan: 2,
    },
  ];
}
