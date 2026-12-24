import { useEffect, useMemo, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AssignRolesModal } from "./general-page.assign-roles-modal";
import { CreateRoleModal } from "./general-page.create-role-modal";
import { ManageRolesModal } from "./general-page.manage-roles-modal";
import { getCalendarFeeds, regenerateCalendarFeed } from "@/lib/calendar-api";
import { listInvites } from "@/lib/invites-api";
import { getNotificationPreferences, updateNotificationPreferences } from "@/lib/notifications-api";
import { hasUserPermission } from "@/lib/permissions";
import { createRole, deleteRole, listRoleAssignments, listRoles, updateRole, updateUserRoles } from "@/lib/roles-api";
import { useAuthStore } from "@/stores/auth-store";
import { useThreadSettingsStore } from "@/stores/thread-settings-store";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { ChoiceField } from "@/components/ui/choice-controls";
import { MaterialConfirmDialog } from "@/components/ui/material-dialog";
import type { InviteSummary } from "@/types/invite";
import type { CalendarFeedSummary, CalendarFeedsResponse, CalendarFeedType } from "@/types/calendar";
import { type RolePermission, type RoleSummary, type UserRoleAssignment } from "@/types/roles";
import {
  FONT_STORAGE_KEY,
  SPACING_STORAGE_KEY,
  THEME_STORAGE_KEY,
  fontOptions,
  spacingOptions,
  type FontOption,
  type RoleDraft,
  type SpacingOption,
  type ThemeOption
} from "./general-page.constants";
import {
  applyFont,
  applySpacing,
  applyTheme,
  normalizeRoleIds,
  normalizeStoredFont,
  normalizeStoredTheme,
  permissionsMatch,
  togglePermission
} from "./general-page.utils";

export function GeneralSettingsPage(): JSX.Element {
  const active = useWorkspaceStore(state => state.active);
  const user = useAuthStore(state => state.user);
  const key = [active?.id, active?.role, user?.id, hasUserPermission(user,"manage_roles"), hasUserPermission(user,"view_all_due_date_reminders")].join("/");
  return <Preferences key={key} workspace={active?.name ?? "Workspace"} />;
}

function Preferences({ workspace }: { workspace: string }) {
  const currentUser = useAuthStore((state) => state.user);
  const [confirmFeed, setConfirmFeed] = useState<CalendarFeedType | null>(null);
  const [remove, setRemove] = useState<RoleSummary | null>(null);
  const [revealed, setRevealed] = useState<CalendarFeedType | null>(null);
  const [storageError, setStorageError] = useState(false);
  const canManageRoles = hasUserPermission(currentUser, "manage_roles");
  const canViewManagerDueReminders = hasUserPermission(currentUser, "view_all_due_date_reminders");
  const [selectedFont, setSelectedFont] = useState<FontOption>("grotesk");
  const [baselineFont, setBaselineFont] = useState<FontOption>("grotesk");
  const [selectedSpacing, setSelectedSpacing] = useState<SpacingOption>("default");
  const [baselineSpacing, setBaselineSpacing] = useState<SpacingOption>("default");
  const [selectedTheme, setSelectedTheme] = useState<ThemeOption>("system");
  const [baselineTheme, setBaselineTheme] = useState<ThemeOption>("system");
  const [status, setStatus] = useState<"idle" | "saved">("idle");
  const threadBadgeMode = useThreadSettingsStore((state) => state.threadBadgeMode);
  const setThreadBadgeMode = useThreadSettingsStore((state) => state.setThreadBadgeMode);
  const [dueEmailEnabled, setDueEmailEnabled] = useState<boolean | null>(null);
  const [notificationStatus, setNotificationStatus] = useState<"idle" | "loading" | "saving" | "saved" | "error">("idle");
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [calendarFeeds, setCalendarFeeds] = useState<CalendarFeedsResponse | null>(null);
  const [calendarStatus, setCalendarStatus] = useState<"idle" | "loading" | "saved" | "error">("idle");
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [regeneratingFeed, setRegeneratingFeed] = useState<CalendarFeedType | null>(null);
  const [copiedFeed, setCopiedFeed] = useState<CalendarFeedType | null>(null);

  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [assignments, setAssignments] = useState<UserRoleAssignment[]>([]);
  const [invites, setInvites] = useState<InviteSummary[]>([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [rolesError, setRolesError] = useState<string | null>(null);
  const [userRoleDrafts, setUserRoleDrafts] = useState<Record<string, string[]>>({});
  const [savingUsers, setSavingUsers] = useState<Set<string>>(new Set());

  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("#64748b");
  const [newRolePermissions, setNewRolePermissions] = useState<RolePermission[]>(["view_boards"]);
  const [creatingRole, setCreatingRole] = useState(false);

  const [roleDrafts, setRoleDrafts] = useState<Record<string, RoleDraft>>({});
  const [savingRoles, setSavingRoles] = useState<Set<string>>(new Set());
  const [deletingRoles, setDeletingRoles] = useState<Set<string>>(new Set());

  const [showCreateRole, setShowCreateRole] = useState(false);
  const [showManageRoles, setShowManageRoles] = useState(false);
  const [showAssignRoles, setShowAssignRoles] = useState(false);
  const [activeRoleId, setActiveRoleId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const storedFont = normalizeStoredFont(localStorage.getItem(FONT_STORAGE_KEY));
      const storedSpacing = (localStorage.getItem(SPACING_STORAGE_KEY) as SpacingOption | null) ?? "default";
      const storedTheme = normalizeStoredTheme(localStorage.getItem(THEME_STORAGE_KEY));
      setSelectedFont(storedFont);
      setBaselineFont(storedFont);
      const spacing = spacingOptions.some(o => o.value === storedSpacing) ? storedSpacing : "default";
      setSelectedSpacing(spacing);
      setBaselineSpacing(spacing);
      setSelectedTheme(storedTheme);
      setBaselineTheme(storedTheme);
      applyFont(storedFont);
      applySpacing(spacing);
      applyTheme(storedTheme);
    } catch {
      applyFont("grotesk");
      applySpacing("default");
      applyTheme("system");
    }
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setCalendarFeeds(null);
      return;
    }

    let active = true;

    setNotificationStatus("loading");
    setCalendarStatus("loading");
    void getNotificationPreferences().then(preferences => {
      if (!active) return;
      setDueEmailEnabled(preferences.dueEmailEnabled);
      setNotificationStatus("idle");
    }).catch(() => {
      if (!active) return;
      setNotificationError("Could not load email reminders. Reopen settings to retry.");
      setNotificationStatus("error");
    });
    void getCalendarFeeds().then(feeds => {
      if (!active) return;
      setCalendarFeeds(feeds);
      setCalendarStatus("idle");
    }).catch(() => {
      if (!active) return;
      setCalendarError("Could not load calendar links. Reopen settings to retry.");
      setCalendarStatus("error");
    });

    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  useEffect(() => {
    if (!canManageRoles) {
      setRoles([]);
      setAssignments([]);
      setInvites([]);
      setRolesLoading(false);
      setRolesError(null);
      return;
    }
    let active = true;

    const loadRoles = async (): Promise<void> => {
      setRolesLoading(true);
      setRolesError(null);
      try {
        const [rolesData, assignmentData, inviteData] = await Promise.all([
          listRoles(),
          listRoleAssignments(),
          listInvites()
        ]);

        if (!active) return;

        setRoles(rolesData);
        setAssignments(assignmentData);
        setInvites(inviteData);
        setUserRoleDrafts(
          Object.fromEntries(assignmentData.map((user) => [user.id, normalizeRoleIds(user.roleIds)]))
        );
        setRoleDrafts(
          Object.fromEntries(
            rolesData.map((role) => [role.id, { name: role.name, color: role.color, permissions: role.permissions }])
          )
        );
      } catch (error) {
        if (!active) return;
        const message = error instanceof Error ? error.message : "Failed to load roles";
        setRolesError(message);
      } finally {
        if (active) setRolesLoading(false);
      }
    };

    void loadRoles();

    return () => {
      active = false;
    };
  }, [canManageRoles]);

  useEffect(() => {
    if (!showManageRoles || roles.length === 0) return;
    setActiveRoleId((current) => {
      if (current && roles.some((role) => role.id === current)) return current;
      return roles[0]?.id ?? null;
    });
  }, [showManageRoles, roles]);

  const hasUnsavedChanges =
    selectedFont !== baselineFont || selectedSpacing !== baselineSpacing || selectedTheme !== baselineTheme;

  const helperText = useMemo(() => {
    if (status === "saved" && !hasUnsavedChanges) {
      return "Settings saved.";
    }

    return "Theme, font and spacing are saved on this device.";
  }, [status, hasUnsavedChanges]);

  const assignmentById = useMemo(() => {
    return new Map(assignments.map((member) => [member.id, member]));
  }, [assignments]);

  const acceptedInvites = useMemo(
    () => invites.filter((invite) => invite.status === "accepted" && invite.acceptedBy),
    [invites]
  );

  const acceptedMembers = useMemo(() => {
    return acceptedInvites.flatMap((invite) => {
      const member = invite.acceptedBy ? assignmentById.get(invite.acceptedBy) : undefined;
      return member ? [{ invite, member }] : [];
    });
  }, [acceptedInvites, assignmentById]);

  const acceptedInviteIds = useMemo(() => {
    return new Set(acceptedInvites.map((invite) => invite.acceptedBy!).filter(Boolean));
  }, [acceptedInvites]);

  const currentMembers = useMemo(() => {
    return assignments.filter((member) => !acceptedInviteIds.has(member.id));
  }, [assignments, acceptedInviteIds]);

  const getRoleIdsForUser = (memberId: string): string[] => {
    return userRoleDrafts[memberId] ?? assignmentById.get(memberId)?.roleIds ?? [];
  };

  const activeRole = activeRoleId
    ? roles.find((role) => role.id === activeRoleId) ?? roles[0] ?? null
    : roles[0] ?? null;

  const activeRoleDraft = activeRole
    ? roleDrafts[activeRole.id] ?? { name: activeRole.name, color: activeRole.color, permissions: activeRole.permissions }
    : null;

  const activeRoleDirty = activeRole && activeRoleDraft
    ? activeRoleDraft.name !== activeRole.name ||
      activeRoleDraft.color !== activeRole.color ||
      !permissionsMatch(activeRoleDraft.permissions, activeRole.permissions)
    : false;

  const activeRoleSaving = activeRole ? savingRoles.has(activeRole.id) : false;
  const onSave = (): void => {
    try {
      localStorage.setItem(FONT_STORAGE_KEY, selectedFont);
      localStorage.setItem(SPACING_STORAGE_KEY, selectedSpacing);
      localStorage.setItem(THEME_STORAGE_KEY, selectedTheme);
    } catch {
      setStorageError(true);
      return;
    }
    setStorageError(false);
    applyFont(selectedFont);
    applySpacing(selectedSpacing);
    applyTheme(selectedTheme);
    setBaselineFont(selectedFont);
    setBaselineSpacing(selectedSpacing);
    setBaselineTheme(selectedTheme);
    setStatus("saved");
  };

  const onToggleDueEmail = async (): Promise<void> => {
    const next = !dueEmailEnabled;
    setDueEmailEnabled(next);
    setNotificationStatus("saving");
    setNotificationError(null);
    try {
      const saved = await updateNotificationPreferences({ dueEmailEnabled: next });
      setDueEmailEnabled(saved.dueEmailEnabled);
      setNotificationStatus("saved");
    } catch (error) {
      setDueEmailEnabled(!next);
      setNotificationStatus("error");
      setNotificationError(error instanceof Error ? error.message : "Failed to save notification settings");
    }
  };

  const onCopyFeed = async (feed: CalendarFeedSummary): Promise<void> => {
    try {
      await navigator.clipboard.writeText(feed.url);
      setCalendarError(null);
      setCalendarStatus("idle");
      setCopiedFeed(feed.type);
      window.setTimeout(() => {
        setCopiedFeed((current) => (current === feed.type ? null : current));
      }, 1800);
    } catch {
      setCopiedFeed(null);
      setCalendarError("Could not copy. Reveal the link to copy it manually.");
      setCalendarStatus("error");
    }
  };

  const onRegenerateFeed = async (type: CalendarFeedType): Promise<void> => {
    setRevealed(null);
    setCopiedFeed(null);
    setRegeneratingFeed(type);
    setCalendarError(null);
    try {
      const feed = await regenerateCalendarFeed(type);
      setCalendarFeeds((current) => {
        if (!current) return current;
        if (type === "personal_due_dates") {
          return { ...current, personal: feed };
        }
        return { ...current, manager: feed };
      });
      setCalendarStatus("saved");
    } catch {
      setCalendarStatus("error");
      setCalendarError("Could not replace the link. Check your connection and try again.");
    } finally {
      setRegeneratingFeed(null);
    }
  };

  const onToggleNewRolePermission = (permission: RolePermission): void => {
    setNewRolePermissions((current) => togglePermission(current, permission));
  };

  const onCreateRole = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!canManageRoles || creatingRole) return;
    if (!/^#[0-9a-f]{6}$/i.test(newRoleColor)) return setRolesError("Enter a six-digit hex color, such as #64748b.");
    if (!newRoleName.trim()) {
      setRolesError("Role name is required");
      return;
    }
    if (newRolePermissions.length === 0) {
      setRolesError("Select at least one permission");
      return;
    }

    setCreatingRole(true);
    setRolesError(null);

    try {
      const created = await createRole({
        name: newRoleName.trim(),
        color: newRoleColor,
        permissions: newRolePermissions
      });

      setRoles((current) => [...current, created].sort((a, b) => b.priority - a.priority));
      setRoleDrafts((current) => ({
        ...current,
        [created.id]: { name: created.name, color: created.color, permissions: created.permissions }
      }));
      setNewRoleName("");
      setNewRoleColor("#64748b");
      setNewRolePermissions(["view_boards"]);
      setShowCreateRole(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create role";
      setRolesError(message);
    } finally {
      setCreatingRole(false);
    }
  };

  const onChangeUserRoles = (userId: string, value: string[]): void => {
    setUserRoleDrafts((current) => ({
      ...current,
      [userId]: normalizeRoleIds(value)
    }));
  };

  const onSaveUserRoles = async (userId: string): Promise<void> => {
    const nextRoles = userRoleDrafts[userId] ?? [];
    const saved = assignmentById.get(userId);
    if (!canManageRoles || !saved || savingUsers.has(userId) || !nextRoles.length ||
        normalizeRoleIds(saved.roleIds).join() === normalizeRoleIds(nextRoles).join()) return;
    setRolesError(null);
    setSavingUsers((current) => new Set(current).add(userId));
    try {
      const updated = await updateUserRoles(userId, nextRoles);
      setAssignments((current) => current.map((user) => (user.id === userId ? updated : user)));
      setUserRoleDrafts((current) => ({ ...current, [userId]: normalizeRoleIds(updated.roleIds) }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update roles";
      setRolesError(message);
    } finally {
      setSavingUsers((current) => {
        const next = new Set(current);
        next.delete(userId);
        return next;
      });
    }
  };

  const onChangeRoleDraft = (roleId: string, next: Partial<RoleDraft>): void => {
    setRoleDrafts((current) => {
      const existing = current[roleId] ?? { name: "", color: "#64748b", permissions: [] };
      return {
        ...current,
        [roleId]: { ...existing, ...next }
      };
    });
  };

  const onToggleRolePermission = (roleId: string, permission: RolePermission): void => {
    setRoleDrafts((current) => {
      const existing = current[roleId];
      if (!existing) return current;
      return {
        ...current,
        [roleId]: { ...existing, permissions: togglePermission(existing.permissions, permission) }
      };
    });
  };

  const onSaveRole = async (role: RoleSummary): Promise<void> => {
    const draft = roleDrafts[role.id];
    if (!canManageRoles || !draft || savingRoles.has(role.id)) return;
    if (!/^#[0-9a-f]{6}$/i.test(draft.color)) return setRolesError("Enter a six-digit hex color, such as #64748b.");
    setSavingRoles((current) => new Set(current).add(role.id));
    setRolesError(null);

    try {
      const payload = role.isSystem
        ? { color: draft.color, permissions: draft.permissions }
        : { name: draft.name, color: draft.color, permissions: draft.permissions };
      const updated = await updateRole(role.id, payload);
      setRoles((current) => current.map((item) => (item.id === role.id ? updated : item)));
      setRoleDrafts((current) => ({
        ...current,
        [role.id]: { name: updated.name, color: updated.color, permissions: updated.permissions }
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update role";
      setRolesError(message);
    } finally {
      setSavingRoles((current) => {
        const next = new Set(current);
        next.delete(role.id);
        return next;
      });
    }
  };

  const onDeleteRole = async (roleId: string): Promise<void> => {
    if (!canManageRoles || deletingRoles.has(roleId)) return;
    setDeletingRoles((current) => new Set(current).add(roleId));
    setRolesError(null);
    try {
      await deleteRole(roleId);
      setRoles((current) => current.filter((role) => role.id !== roleId));
      setRoleDrafts((current) => {
        const next = { ...current };
        delete next[roleId];
        return next;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete role";
      setRolesError(message);
    } finally {
      setDeletingRoles((current) => {
        const next = new Set(current);
        next.delete(roleId);
        return next;
      });
    }
  };

  return (
    <div data-fs-surface="canvas" className="settings-page general-settings">
      <header className="settings-heading" data-fs-surface="glass">
        <div>
          <h2 className="text-2xl font-semibold">General settings</h2>
          <p role="status" className="text-sm text-fs-muted">{storageError ? "Unable to save on this device. Check browser storage." : helperText}</p>
        </div>

      </header>

      <div className="settings-grid">

        <Card className="settings-panel" data-fs-surface="reading">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose a theme or follow your device.</CardDescription>
          </CardHeader>
          <CardContent className="theme-options">
            <Button material
              aria-pressed={selectedTheme === "light"} variant={selectedTheme === "light" ? "default" : "secondary"}
              type="button"
              onClick={() => {
                setSelectedTheme("light");
                setStatus("idle");
              }}
            >
              <span aria-hidden="true" className="theme-preview theme-light"/>
              Light
            </Button>
            <Button material
              aria-pressed={selectedTheme === "dark"} variant={selectedTheme === "dark" ? "default" : "secondary"}
              type="button"
              onClick={() => {
                setSelectedTheme("dark");
                setStatus("idle");
              }}
            >
              <span aria-hidden="true" className="theme-preview theme-dark"/>
              Dark
            </Button>
            <Button material
              aria-pressed={selectedTheme === "system"} variant={selectedTheme === "system" ? "default" : "secondary"}
              type="button"
              onClick={() => {
                setSelectedTheme("system");
                setStatus("idle");
              }}
            >
              <span aria-hidden="true" className="theme-preview theme-system"/>
              System
            </Button>
          </CardContent>
        </Card>

        <Card className="settings-panel" data-fs-surface="reading">
          <CardHeader>
            <CardTitle>Typography</CardTitle>
            <CardDescription>Choose the reading style you prefer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2">
              <span>Font</span>
              <ChoiceField label="Font" options={fontOptions} value={selectedFont}
                onChange={v=>{setSelectedFont(v as FontOption); setStatus("idle");}} />
              <span>Spacing</span>
              <ChoiceField label="Spacing" options={spacingOptions} value={selectedSpacing}
                onChange={v=>{setSelectedSpacing(v as SpacingOption); setStatus("idle");}} />
            </div>
          </CardContent>
        </Card>

        {hasUnsavedChanges && (
          <div className="settings-actions settings-roles">
            <span className="mr-auto text-sm text-fs-muted">Unsaved appearance changes</span>
            <Button material type="button" variant="ghost" onClick={() => {
              setSelectedTheme(baselineTheme);
              setSelectedFont(baselineFont);
              setSelectedSpacing(baselineSpacing);
              setStorageError(false);
              setStatus("idle");
            }}>Discard changes</Button>
            <Button material type="button" onClick={onSave}>Save appearance</Button>
          </div>
        )}
        <Card className="settings-panel" data-fs-surface="reading">
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Changes apply immediately for {currentUser?.email}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p>Thread counters</p>
            <ChoiceField label="Thread counters" value={threadBadgeMode} options={[
              {value:"all",label:"All new messages"},{value:"mentions",label:"Mentions only"},{value:"never",label:"Hide badges"}
            ]} onChange={v=>setThreadBadgeMode(v as typeof threadBadgeMode)} />
            <p className="text-xs text-muted-foreground">
              Applies to DMs, channels, and reply threads. Board mentions stay mention-only.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 p-3">
              <div>
                <p className="text-sm font-medium">Email due-date reminders</p>
                <p className="text-xs text-muted-foreground">Morning and afternoon due-card digests.</p>
              </div>
              <Button material
                type="button" aria-label="Email due-date reminders" aria-pressed={dueEmailEnabled ?? undefined}
                variant={dueEmailEnabled ? "default" : "secondary"}
                onClick={() => void onToggleDueEmail()}
                disabled={dueEmailEnabled === null || notificationStatus === "loading" || notificationStatus === "saving"}
              >
                {dueEmailEnabled === null ? (notificationStatus === "loading" ? "Loading…" : "Unavailable") : dueEmailEnabled ? "Enabled" : "Disabled"}
              </Button>
            </div>
            {notificationStatus === "saved" && (
              <p className="text-xs text-emerald-600">Notification settings saved.</p>
            )}
            {notificationError && (
              <p role="alert" className="text-xs text-destructive">{notificationError}</p>
            )}
          </CardContent>
        </Card>

        <Card className="settings-panel" data-fs-surface="reading">
          <CardHeader>
            <CardTitle>Calendar feeds</CardTitle>
            <CardDescription>{workspace} · Keep these subscription links private.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {calendarStatus === "loading" && (
              <p className="text-sm text-muted-foreground">Loading calendar feeds...</p>
            )}
            {[calendarFeeds?.personal, canViewManagerDueReminders && calendarFeeds?.manager].map(feed=>{
              if (!feed) return null;
              const label = feed.type === "personal_due_dates" ? "Personal calendar" : "Manager calendar";
              return <section key={feed.type} aria-label={label} className="calendar-subscription grid min-w-0 gap-2">
                <h4 className="font-medium">{label}</h4>
                {revealed === feed.type && <input className="settings-link" aria-label={label+" link"} value={feed.url} readOnly onFocus={e=>e.target.select()}/>}
                <div className="flex flex-wrap gap-2">
                  <Button material variant="secondary" disabled={!!regeneratingFeed} onClick={()=>void onCopyFeed(feed)}>{copiedFeed===feed.type?"Copied":"Copy"}</Button>
                  <Button material variant="ghost" disabled={!!regeneratingFeed} onClick={()=>setRevealed(revealed===feed.type?null:feed.type)}>{revealed===feed.type?"Hide":"Reveal"}</Button>
                  <Button material variant="ghost" disabled={!!regeneratingFeed} onClick={()=>setConfirmFeed(feed.type)}>{regeneratingFeed===feed.type?"Replacing…":"Regenerate"}</Button>
                </div>
              </section>;
            })}
            {calendarStatus === "saved" && (
              <p className="text-xs text-emerald-600">Calendar feed updated.</p>
            )}
            {calendarError && (
              <p role="alert" className="text-xs text-destructive">{calendarError}</p>
            )}
          </CardContent>
        </Card>
        <Card className="settings-panel settings-roles" data-fs-surface="reading">
          <CardHeader>
            <CardTitle>Roles</CardTitle>
            <CardDescription>{workspace} · Changes affect workspace access.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {canManageRoles ? (
              <>
                <Button material type="button"  onClick={() => setShowCreateRole(true)}>
                  Create role
                </Button>
                <Button material type="button" variant="secondary"  onClick={() => setShowManageRoles(true)}>
                  Manage roles
                </Button>
                <Button material type="button" variant="secondary"  onClick={() => setShowAssignRoles(true)}>
                  Assign roles
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Roles are managed by admins. Ask your admin if you need changes.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <MaterialConfirmDialog open={!!confirmFeed} title="Replace calendar link?" initialFocus="cancel"
        description={workspace+" · The old "+(confirmFeed==="personal_due_dates"?"personal":"manager")+" link will stop working. Update your calendar app with the new link."}
        confirmLabel="Replace link" onCancel={()=>setConfirmFeed(null)} onConfirm={()=>{
          if(confirmFeed) void onRegenerateFeed(confirmFeed);
          setConfirmFeed(null);
        }}/>
      <MaterialConfirmDialog open={!!remove} title="Delete role?" initialFocus="cancel"
        description={"Remove "+remove?.name+" from "+workspace+"? This can change members’ access."}
        confirmLabel="Delete role" onCancel={()=>setRemove(null)} onConfirm={()=>{
          if(remove) void onDeleteRole(remove.id);
          setRemove(null);
        }}/>

      <CreateRoleModal
        open={showCreateRole}
        onClose={() => {
          if (creatingRole) return;
          setShowCreateRole(false); setNewRoleName(""); setNewRoleColor("#64748b");
          setNewRolePermissions(["view_boards"]); setRolesError(null);
        }}
        rolesError={rolesError}
        creatingRole={creatingRole}
        newRoleName={newRoleName}
        newRoleColor={newRoleColor}
        newRolePermissions={newRolePermissions}
        onNameChange={setNewRoleName}
        onColorChange={setNewRoleColor}
        onTogglePermission={onToggleNewRolePermission}
        onSubmit={onCreateRole}
      />

      <ManageRolesModal
        open={showManageRoles}
        onClose={() => {
          if (savingRoles.size || deletingRoles.size) return;
          setShowManageRoles(false); setRolesError(null);
          setRoleDrafts(Object.fromEntries(roles.map(({id,name,color,permissions})=>[id,{name,color,permissions}])));
        }}
        rolesError={rolesError}
        rolesLoading={rolesLoading}
        roles={roles}
        activeRole={activeRole}
        activeRoleDraft={activeRoleDraft}
        activeRoleDirty={Boolean(activeRoleDirty)}
        activeRoleSaving={activeRoleSaving}
        deletingRoles={deletingRoles}
        onSelectRole={setActiveRoleId}
        onSaveRole={onSaveRole}
        onChangeRoleDraft={onChangeRoleDraft}
        onToggleRolePermission={onToggleRolePermission}
        onDeleteRole={id=>setRemove(roles.find(role=>role.id===id) ?? null)}
      />

      <AssignRolesModal
        open={showAssignRoles}
        onClose={() => {
          if (savingUsers.size) return;
          setShowAssignRoles(false); setRolesError(null);
          setUserRoleDrafts(Object.fromEntries(assignments.map(m=>[m.id,normalizeRoleIds(m.roleIds)])));
        }}
        rolesError={rolesError}
        rolesLoading={rolesLoading}
        acceptedMembers={acceptedMembers}
        currentMembers={currentMembers}
        roles={roles}
        getRoleIdsForUser={getRoleIdsForUser}
        onChangeUserRoles={onChangeUserRoles}
        onSaveUserRoles={onSaveUserRoles}
        savingUsers={savingUsers}
      />

    </div>
  );
}
