import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';

export interface PermissionItem {
  tag: string;
  group: string;
  description: string;
}

export interface PermissionGroup {
  name: string;
  permissions: PermissionItem[];
}

export interface RoleRecord {
  id: string;
  _id?: string;
  organizationId: string;
  name: string;
  description?: string;
  permissions: string[];
  isDefault?: boolean;
  isSuperAdmin?: boolean;
  isActive?: boolean;
  userCount?: number;
}

export interface CreateRoleDto {
  name: string;
  description?: string;
  permissions: string[];
  isDefault?: boolean;
  isSuperAdmin?: boolean;
}

export interface UpdateRoleDto {
  name?: string;
  description?: string;
  permissions?: string[];
  isDefault?: boolean;
  isSuperAdmin?: boolean;
}

export const roleService = {
  async list(): Promise<RoleRecord[]> {
    const res = await apiClient.get<{ data?: RoleRecord[] }>('/roles');
    return (res.data?.data ?? []).map((r) => ({
      ...r,
      id: r.id ?? r._id ?? '',
    }));
  },

  async getPermissions(): Promise<{ groups: PermissionGroup[]; permissions: PermissionItem[] }> {
    const res = await apiClient.get<{
      data?: { groups?: PermissionGroup[]; permissions?: PermissionItem[] };
    }>('/roles/permissions');
    return {
      groups: res.data?.data?.groups ?? [],
      permissions: res.data?.data?.permissions ?? [],
    };
  },

  async create(payload: CreateRoleDto): Promise<RoleRecord> {
    const res = await apiClient.post<{ data?: RoleRecord }>('/roles', payload);
    return res.data?.data as RoleRecord;
  },

  async update(id: string, payload: UpdateRoleDto): Promise<RoleRecord> {
    const res = await apiClient.patch<{ data?: RoleRecord }>(`/roles/${id}`, payload);
    return res.data?.data as RoleRecord;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/roles/${id}`);
  },

  async assignToUser(userId: string, roleId: string): Promise<void> {
    await apiClient.post('/roles/assign', { userId, roleId });
  },
};

export function useRoles() {
  return useQuery({
    queryKey: ['roles'],
    queryFn: () => roleService.list(),
  });
}

export function useAvailablePermissions() {
  return useQuery({
    queryKey: ['roles-permissions'],
    queryFn: () => roleService.getPermissions(),
  });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRoleDto) => roleService.create(payload),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['roles'] }),
  });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRoleDto }) => roleService.update(id, data),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['roles'] }),
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => roleService.remove(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['roles'] }),
  });
}
