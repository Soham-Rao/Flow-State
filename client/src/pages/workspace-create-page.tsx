import { useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { FormError, PublicPageLayout } from "@/components/public/public-page-layout";
import { TextField } from "@/components/ui/text-field";
import { PasswordInput } from "@/components/auth/password-input";
import { createWorkspace } from "@/lib/workspaces-api";
import { useWorkspaceStore } from "@/stores/workspace-store";

export function WorkspaceCreatePage(): JSX.Element {
  const canCreateWorkspace = useWorkspaceStore((state) => state.canCreateWorkspace);
  const switchWorkspace = useWorkspaceStore((state) => state.switchWorkspace);
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!canCreateWorkspace) {
    return <Navigate to="/" replace />;
  }

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (submitting) return;
    if (name.trim().length < 2) return setError("Enter a workspace name with at least 2 characters.");
    if (joinCode.length < 8) return setError("Enter a member join code with at least 8 characters.");
    if (!password) return setError("Enter the creation password.");
    setSubmitting(true);
    setError(null);
    try {
      const workspace = await createWorkspace({ name, joinCode, password });
      setPassword("");
      switchWorkspace(workspace.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create workspace");
      setSubmitting(false);
    }
  };

  return (
    <PublicPageLayout workspace title="Create a new workspace"
      description="Workspaces are completely separate. Creation requires the private workspace creation password.">
      <form noValidate className="grid gap-4" onSubmit={submit} onChange={() => setError(null)}>
        <TextField label="Workspace name" id="workspace-name" value={name} onChange={event => setName(event.target.value)}
          minLength={2} maxLength={100} required autoComplete="organization" />
        <PasswordInput label="Member join code" visibilityLabel="member join code" id="workspace-join-code"
          value={joinCode} onChange={event => setJoinCode(event.target.value)} minLength={8} maxLength={128}
          required autoComplete="new-password" aria-describedby="code-hint" />
        <p id="code-hint" className="-mt-2 text-sm text-fs-muted">Use at least 8 characters. Share this code only with people who should join this workspace.</p>
        <PasswordInput label="Creation password" visibilityLabel="creation password" id="workspace-password"
          value={password} onChange={event => setPassword(event.target.value)} required maxLength={512} autoComplete="new-password" />
        <FormError message={error} />
        <Button material type="submit" pending={submitting}>{submitting ? "Creating workspace..." : "Create workspace"}</Button>
      </form>
      <Link to="/workspaces" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm">
        <ArrowLeft size={16}/>Back to workspaces
      </Link>
    </PublicPageLayout>
  );
}
