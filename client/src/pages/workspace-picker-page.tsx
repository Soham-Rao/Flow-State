import { useState, type FormEvent } from "react";
import { AlertTriangle, Building2, LogOut, Plus, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { FormError, PublicPageLayout } from "@/components/public/public-page-layout";
import { TextField } from "@/components/ui/text-field";
import { PasswordInput } from "@/components/auth/password-input";
import { joinWorkspace } from "@/lib/workspaces-api";
import { useAuthStore } from "@/stores/auth-store";
import { useWorkspaceStore } from "@/stores/workspace-store";

export function WorkspacePickerPage(): JSX.Element {
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const canCreateWorkspace = useWorkspaceStore((state) => state.canCreateWorkspace);
  const refresh = useWorkspaceStore((state) => state.refresh);
  const switchWorkspace = useWorkspaceStore((state) => state.switchWorkspace);
  const logout = useAuthStore((state) => state.logout);
  const workspaceAssignment = useAuthStore((state) => state.user?.workspaceAssignment);
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const expiryLabel = workspaceAssignment?.expiresAt
    ? new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
        timeZoneName: "short"
      }).format(new Date(workspaceAssignment.expiresAt))
    : null;

  const submitJoin = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (joining) return;
    if (name.trim().length < 2) return setError("Enter a workspace name with at least 2 characters.");
    if (!joinCode) return setError("Enter the private join code.");
    setJoining(true);
    setError(null);
    try {
      const workspace = await joinWorkspace({ name, joinCode });
      await refresh();
      switchWorkspace(workspace.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to join workspace");
      setJoining(false);
    }
  };

  return (
    <PublicPageLayout workspace title="Choose a workspace" maxWidthClassName="max-w-2xl"
      description="Your role and dashboard are determined by the workspace you choose.">
      <div className="space-y-5">
        {workspaceAssignment && !workspaceAssignment.hasEverBeenAssigned && expiryLabel && (
          <div className="flex gap-3 rounded-xl border border-fs-warning/30 bg-fs-warning/10 p-4 text-sm text-fs-warning">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-fs-warning" />
            <div>
              <p className="font-medium">Join or create a workspace by {expiryLabel} to keep this account.</p>
              <p className="mt-1 text-fs-ink">
                {workspaceAssignment.protectedReason === "pending_invite"
                  ? "Your pending email invitation extends this deadline until the invitation expires."
                  : `Never-assigned accounts are automatically removed after ${workspaceAssignment.retentionHours} hours.`}
              </p>
            </div>
          </div>
        )}
        {workspaces.length ? (
          <ul className="grid gap-2">
            {workspaces.map(workspace => (
              <li key={workspace.id}>
                <button type="button" onClick={() => switchWorkspace(workspace.id)}
                  className="fs-focus flex w-full items-center gap-3 rounded-xl border border-fs-divider p-3 text-left transition-colors hover:bg-fs-action/5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-fs-action/10 text-fs-action"><Building2 size={19}/></span>
                  <span className="min-w-0 flex-1 break-words font-semibold">{workspace.name}
                    <span className="block text-sm font-normal capitalize text-fs-muted">{workspace.role}</span>
                  </span>
                  <ChevronRight className="shrink-0 text-fs-muted" size={17}/>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm">You are not in a workspace yet. Join one below using its name and private code.</p>}
        <section className="border-t border-fs-divider pt-5">
          <h2 className="font-semibold">Join a workspace</h2>
          <p className="mb-4 mt-1 text-sm text-fs-muted">Ask that workspace’s admin for the exact workspace name and join code.</p>
          <form noValidate onSubmit={submitJoin} onChange={() => setError(null)} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <TextField label="Workspace name" value={name} onChange={event => setName(event.target.value)}
              required minLength={2} maxLength={120} autoComplete="organization" />
            <PasswordInput label="Join code" visibilityLabel="join code" value={joinCode}
              onChange={event => setJoinCode(event.target.value)} required maxLength={128} autoComplete="off" />
            <Button material type="submit" pending={joining}>{joining ? "Joining..." : "Join"}</Button>
          </form>
          <div className="mt-2"><FormError message={error}/></div>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fs-divider pt-3">
          {canCreateWorkspace && <Link to="/workspaces/new" className="inline-flex min-h-11 items-center gap-2 text-sm">
            <Plus size={16}/>Create a new workspace
          </Link>}
          <Button material variant="ghost" onClick={() => void logout()}><LogOut className="mr-2 h-4 w-4"/>Sign out</Button>
        </div>
      </div>
    </PublicPageLayout>
  );
}
