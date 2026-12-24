import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { PasswordInput } from "@/components/auth/password-input";
import { FormError, PublicPageLayout } from "@/components/public/public-page-layout";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { acceptInvite } from "@/lib/invites-api";
import { useAuthStore } from "@/stores/auth-store";
import { useWorkspaceStore } from "@/stores/workspace-store";

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function LoginPage(): JSX.Element {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const status = useAuthStore((state) => state.status);
  const apiError = useAuthStore((state) => state.error);
  const login = useAuthStore((state) => state.login);
  const clearError = useAuthStore((state) => state.clearError);
  const refreshWorkspaces = useWorkspaceStore((state) => state.refresh);
  const switchWorkspace = useWorkspaceStore((state) => state.switchWorkspace);
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get("invite");

  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const isSubmitting = pending || status === "loading";

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (isSubmitting) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setFormError("Please enter email and password.");
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setFormError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    setFormError(null);

    setPending(true);
    try {
      await login({
        email: normalizedEmail,
        password
      });
      if (inviteToken) {
        const accepted = await acceptInvite(inviteToken);
        await refreshWorkspaces();
        switchWorkspace(accepted.workspaceId);
        return;
      }
      navigate("/workspaces");
    } catch {
      setPending(false);
    }
  };

  const clearLocalErrors = (): void => {
    if (apiError || formError) {
      clearError();
      setFormError(null);
    }
  };

  return (
    <PublicPageLayout
      title="Sign in"
      description="Sign in with your authorized FlowState account."
    >
      <form noValidate className="space-y-4" onSubmit={onSubmit}>
        <TextField label="Work email"
          type="email"
          placeholder="Work email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearLocalErrors();
          }}
          autoComplete="email"
          required
        />
        <PasswordInput label="Password"
          placeholder="Password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearLocalErrors();
          }}
          autoComplete="current-password"
          minLength={8}
          required
          visibilityLabel="password"
        />

        <FormError message={formError ?? apiError} />

        <p className="text-xs text-fs-muted">Password must be at least 8 characters.</p>

        <Button material className="w-full" type="submit" pending={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Continue"}
        </Button>
      </form>

      <p className="mt-4 text-sm text-fs-muted">
        New here?{" "}
        <Link className="font-medium text-fs-action hover:underline" to={inviteToken ? `/register?invite=${encodeURIComponent(inviteToken)}` : "/register"}>
          Create an account
        </Link>
      </p>
    </PublicPageLayout>
  );
}
