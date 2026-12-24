import { useEffect, useMemo, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RolePermission } from "@/types/roles";
import { permissionGroups } from "./general-page.constants";
import { RoleColor, PermissionToggleRow, SettingsModal } from "./general-page.components";

type CreateRoleModalProps = {
  open: boolean;
  onClose: () => void;
  rolesError: string | null;
  creatingRole: boolean;
  newRoleName: string;
  newRoleColor: string;
  newRolePermissions: RolePermission[];
  onNameChange: (value: string) => void;
  onColorChange: (value: string) => void;
  onTogglePermission: (permission: RolePermission) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function CreateRoleModal({
  open,
  onClose,
  rolesError,
  creatingRole,
  newRoleName,
  newRoleColor,
  newRolePermissions,
  onNameChange,
  onColorChange,
  onTogglePermission,
  onSubmit
}: CreateRoleModalProps): JSX.Element {
  const [permissionSearch, setPermissionSearch] = useState("");

  useEffect(() => {
    if (open) {
      setPermissionSearch("");
    }
  }, [open]);

  const normalizedSearch = permissionSearch.trim().toLowerCase();
  const visibleGroups = useMemo(() => {
    if (!normalizedSearch) return permissionGroups;
    return permissionGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const haystack = `${group.title} ${group.description} ${item.title} ${item.description} ${item.permission}`.toLowerCase();
          return haystack.includes(normalizedSearch);
        })
      }))
      .filter((group) => group.items.length > 0);
  }, [normalizedSearch]);
  return (
    <SettingsModal
      open={open}
      title="Create role"
      description="Design a new role with a name, color, and permission set."
      onClose={onClose}
      error={rolesError}
      busy={creatingRole}
      action={<Button material type="submit" form="create-role-form" disabled={creatingRole}>
        {creatingRole ? "Creating..." : "Create role"}
      </Button>}
    >
      <form id="create-role-form" className="space-y-4" onSubmit={onSubmit}>
        <div className="grid gap-3 lg:grid-cols-2">
          <Input
            aria-label="Role name" placeholder="Role name"
            value={newRoleName}
            onChange={(event) => onNameChange(event.target.value)}
          />
          <RoleColor value={newRoleColor} onChange={onColorChange}/>
        </div>
        <Input
          aria-label="Search permissions" placeholder="Search permissions"
          value={permissionSearch}
          onChange={(event) => setPermissionSearch(event.target.value)}
        />
        {visibleGroups.length === 0 ? (
          <p className="text-sm text-muted-foreground">No permissions match that search.</p>
        ) : visibleGroups.map((group) => (
          <div key={group.id} className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">{group.title}</h3>
              <p className="text-xs text-muted-foreground">{group.description}</p>
            </div>
            <div className="space-y-2">
              {group.items.map((item) => (
                <PermissionToggleRow
                  key={item.permission}
                  item={item}
                  enabled={newRolePermissions.includes(item.permission)}
                  onToggle={() => onTogglePermission(item.permission)}
                />
              ))}
            </div>
          </div>
        ))}
      </form>
    </SettingsModal>
  );
}
