'use client';

import { useQuery } from '@tanstack/react-query';
import { API_ENDPOINTS } from '@/config/api-endpoints';
import { apiClient } from '@/lib/api/client';
import type { SelectOption } from '@/types';

interface RawDropdownItem {
  _id?: string;
  id?: string;
  value?: string;
  label?: string;
  name?: string;
  title?: string;
}

function normalizeDropdownOptions(raw: unknown): SelectOption[] {
  const root = (raw ?? {}) as { data?: unknown; options?: unknown };
  const inner = root.data ?? root.options ?? raw;
  const list = Array.isArray(inner)
    ? inner
    : (inner as { items?: unknown[]; data?: unknown[] })?.items ??
      (inner as { data?: unknown[] })?.data ??
      [];

  return (list as RawDropdownItem[]).map((item) => ({
    value: String(item.value ?? item._id ?? item.id ?? ''),
    label: String(item.label ?? item.name ?? item.title ?? item.value ?? ''),
  }));
}

async function fetchDropdown(path: string, params?: Record<string, string | undefined>) {
  const res = await apiClient.get(path, { params });
  return normalizeDropdownOptions(res.data);
}

export function useOrganizationLookup(enabled = true) {
  return useQuery({
    queryKey: ['lookup', 'organizations'],
    queryFn: () => fetchDropdown(API_ENDPOINTS.master.dropdowns.organizations.path),
    enabled,
    staleTime: 2 * 60 * 1000,
  });
}

export function useDepartmentLookup(organizationId?: string, enabled = true) {
  return useQuery({
    queryKey: ['lookup', 'departments', organizationId ?? 'current'],
    queryFn: () =>
      fetchDropdown(
        API_ENDPOINTS.master.dropdowns.departments.path,
        organizationId ? { organizationId } : undefined
      ),
    enabled,
    staleTime: 2 * 60 * 1000,
  });
}

export function useDesignationLookup(organizationId?: string, enabled = true) {
  return useQuery({
    queryKey: ['lookup', 'designations', organizationId ?? 'current'],
    queryFn: () =>
      fetchDropdown(
        API_ENDPOINTS.master.dropdowns.designations.path,
        organizationId ? { organizationId } : undefined
      ),
    enabled,
    staleTime: 2 * 60 * 1000,
  });
}

export function useShiftLookup(organizationId?: string, enabled = true) {
  return useQuery({
    queryKey: ['lookup', 'shifts', organizationId ?? 'current'],
    queryFn: () =>
      fetchDropdown(
        API_ENDPOINTS.master.dropdowns.shifts.path,
        organizationId ? { organizationId } : undefined
      ),
    enabled,
    staleTime: 2 * 60 * 1000,
  });
}

export function useEmployeeLookup(organizationId?: string, enabled = true) {
  return useQuery({
    queryKey: ['lookup', 'employees', organizationId ?? 'current'],
    queryFn: () =>
      fetchDropdown(
        API_ENDPOINTS.master.dropdowns.employees.path,
        organizationId ? { organizationId } : undefined
      ),
    enabled,
    staleTime: 2 * 60 * 1000,
  });
}
