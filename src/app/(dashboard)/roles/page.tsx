'use client';

import * as React from 'react';
import {
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Users,
  Lock,
} from 'lucide-react';
import {
  useRoles,
  useAvailablePermissions,
  useCreateRole,
  useUpdateRole,
  useDeleteRole,
  type RoleRecord,
} from '@/services/role.service';
import { useAuthStore, hasPermission } from '@/store/auth-store';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Drawer,
  Input,
  Label,
  Skeleton,
} from '@/components/ui';

export default function RolesPermissionsPage() {
  const user = useAuthStore((s) => s.user);
  const canManageRoles = hasPermission(user, 'role:manage');

  const rolesQuery = useRoles();
  const permissionsQuery = useAvailablePermissions();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingRole, setEditingRole] = React.useState<RoleRecord | null>(null);
  const [roleName, setRoleName] = React.useState('');
  const [roleDescription, setRoleDescription] = React.useState('');
  const [selectedPerms, setSelectedPerms] = React.useState<Set<string>>(new Set());
  const [isDefault, setIsDefault] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<RoleRecord | null>(null);

  const roles = rolesQuery.data ?? [];
  const groups = permissionsQuery.data?.groups ?? [];
  const totalSystemPerms = permissionsQuery.data?.permissions.length ?? 0;

  const openCreate = () => {
    setEditingRole(null);
    setRoleName('');
    setRoleDescription('');
    setSelectedPerms(new Set());
    setIsDefault(false);
    setDrawerOpen(true);
  };

  const openEdit = (role: RoleRecord) => {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDescription(role.description ?? '');
    setSelectedPerms(new Set(role.permissions ?? []));
    setIsDefault(Boolean(role.isDefault));
    setDrawerOpen(true);
  };

  const togglePermission = (tag: string) => {
    setSelectedPerms((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  };

  const toggleGroup = (tags: string[]) => {
    setSelectedPerms((prev) => {
      const next = new Set(prev);
      const allSelected = tags.every((t) => next.has(t));
      if (allSelected) {
        tags.forEach((t) => next.delete(t));
      } else {
        tags.forEach((t) => next.add(t));
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) {
      toast.error('Validation error', 'Role name is required.');
      return;
    }

    try {
      const payload = {
        name: roleName.trim(),
        description: roleDescription.trim() || undefined,
        permissions: Array.from(selectedPerms),
        isDefault,
      };
      if (editingRole) {
        await updateRole.mutateAsync({ id: editingRole.id, data: payload });
        toast.success('Role updated', payload.name);
      } else {
        await createRole.mutateAsync(payload);
        toast.success('Role created', payload.name);
      }
      setDrawerOpen(false);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Failed to save role', apiErr.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRole.mutateAsync(deleteTarget.id);
      toast.success('Role deleted', deleteTarget.name);
      setDeleteTarget(null);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Failed to delete role', apiErr.message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Roles &amp; Permissions
            </h1>
            <Badge variant={user?.isOwner || user?.isSuperAdmin ? 'success' : 'secondary'}>
              {user?.isOwner ? 'Owner (Full Access)' : user?.isSuperAdmin ? 'SuperAdmin' : 'RBAC'}
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Organization owners hold wildcard (*) permissions by default. Configure granular roles for team members.
          </p>
        </div>

        {canManageRoles && (
          <Button variant="gradient" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create Role
          </Button>
        )}
      </div>

      {/* Owner Access Banner */}
      {(user?.isOwner || user?.isSuperAdmin) && (
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="flex items-center gap-3 p-4">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
            <div className="text-sm">
              <span className="font-semibold text-[var(--text-primary)]">
                Workspace Owner Privileges Active
              </span>
              <span className="ml-2 text-[var(--text-secondary)]">
                You automatically hold all {totalSystemPerms} system permissions (*) across your organization.
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {rolesQuery.isError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {(rolesQuery.error as unknown as ApiError)?.message ||
            'Unable to load roles. Make sure your account belongs to an organization and has role:manage permission.'}
        </div>
      )}

      {/* Roles Grid */}
      {rolesQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => {
            const isWildcard = role.isSuperAdmin || role.permissions.includes('*');
            return (
              <Card key={role.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)] text-[var(--accent-primary)]">
                        <ShieldCheck className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{role.name}</CardTitle>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-tertiary)]">
                          <Users className="h-3 w-3" />
                          <span>{role.userCount ?? 0} member(s)</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {isWildcard && (
                        <Badge variant="success" className="gap-1">
                          <Lock className="h-3 w-3" />
                          All (*)
                        </Badge>
                      )}
                      {role.isDefault && <Badge variant="outline">Default</Badge>}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-4 pt-0">
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                    {role.description || 'Custom organization role'}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {isWildcard ? (
                      <Badge variant="secondary">Full Organization Access</Badge>
                    ) : (
                      <>
                        {role.permissions.slice(0, 4).map((p) => (
                          <Badge key={p} variant="outline" className="text-[11px]">
                            {p}
                          </Badge>
                        ))}
                        {role.permissions.length > 4 && (
                          <Badge variant="secondary" className="text-[11px]">
                            +{role.permissions.length - 4} more
                          </Badge>
                        )}
                      </>
                    )}
                  </div>

                  {canManageRoles && (
                    <div className="flex items-center justify-end gap-2 border-t border-[var(--border-primary)] pt-3">
                      <Button variant="outline" size="xs" onClick={() => openEdit(role)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      {!role.isSuperAdmin && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setDeleteTarget(role)}
                          className="text-red-500 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Role Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRole ? `Edit Role: ${editingRole.name}` : 'Create Role'}
        description="Select module permissions to grant to this role."
        size="lg"
      >
        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="role-name" required>
                Role Name
              </Label>
              <Input
                id="role-name"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="e.g. Store Manager"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="role-desc">Description</Label>
              <Input
                id="role-desc"
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
                placeholder="Handles daily sales & inventory"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-primary)]"
            />
            <span>Set as default role for newly invited members</span>
          </label>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                Permissions ({selectedPerms.has('*') ? 'All (*)' : selectedPerms.size})
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  const allTags = groups.flatMap((g) => g.permissions.map((p) => p.tag));
                  setSelectedPerms(
                    selectedPerms.size === allTags.length ? new Set() : new Set(allTags)
                  );
                }}
              >
                Toggle All
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {groups.map((group) => {
                const groupTags = group.permissions.map((p) => p.tag);
                const allChecked = groupTags.every((t) => selectedPerms.has(t));
                return (
                  <div
                    key={group.name}
                    className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3"
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-[var(--border-primary)] pb-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                        {group.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleGroup(groupTags)}
                        className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        {allChecked ? 'Clear' : 'Select All'}
                      </button>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {group.permissions.map((perm) => (
                        <label
                          key={perm.tag}
                          className="flex items-start gap-2 text-xs text-[var(--text-secondary)] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPerms.has('*') || selectedPerms.has(perm.tag)}
                            disabled={selectedPerms.has('*')}
                            onChange={() => togglePermission(perm.tag)}
                            className="mt-0.5 h-3.5 w-3.5 rounded border-[var(--border-primary)]"
                          />
                          <span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {perm.tag}
                            </span>
                            <span className="block text-[11px] text-[var(--text-tertiary)]">
                              {perm.description}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
            <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="gradient"
              disabled={createRole.isPending || updateRole.isPending}
            >
              {createRole.isPending || updateRole.isPending
                ? 'Saving...'
                : editingRole
                  ? 'Save Changes'
                  : 'Create Role'}
            </Button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Role"
        description={`Are you sure you want to delete role "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        variant="destructive"
        loading={deleteRole.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
