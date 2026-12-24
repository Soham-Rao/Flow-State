import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DateControl } from "@/components/ui/date-control";
import { templateInputClass as glassInputClass } from "@/components/ui/templates";
import { useAuthStore } from "@/stores/auth-store";

interface ProfileFormState {
  name: string;
  username: string;
  displayName: string;
  bio: string;
  age: string;
  dateOfBirth: string;
}

const emptyForm: ProfileFormState = {
  name: "",
  username: "",
  displayName: "",
  bio: "",
  age: "",
  dateOfBirth: ""
};


function formatDateInput(value?: string | null): string {
  return value?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? "";
}

export function ProfileSettingsPage(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const [form, setForm] = useState<ProfileFormState>(emptyForm);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [incomplete, setIncomplete] = useState(false);
  const [revision, resetDate] = useState(0);
  const baseline = useMemo<ProfileFormState>(() => ({
    name: user?.name ?? "",
    username: user?.username ?? "",
    displayName: user?.displayName ?? "",
    bio: user?.bio ?? "",
    age: user?.age === null || user?.age === undefined ? "" : String(user.age),
    dateOfBirth: formatDateInput(user?.dateOfBirth ?? null)
  }), [user?.id, user?.name, user?.username, user?.displayName, user?.bio, user?.age, user?.dateOfBirth]);

  useEffect(() => {
    setForm(baseline);
    setIncomplete(false);
    resetDate(n => n + 1);
  }, [baseline]);

  const isSaving = status === "saving";

  const normalizeText = (value: string) => value.trim();
  const normalizeAge = (value: string) => {
    const trimmed = value.trim();
    return trimmed === "" ? "" : String(Number(trimmed));
  };

  const hasUnsavedChanges = useMemo(() => {
    return incomplete || (
      normalizeText(form.name) !== normalizeText(baseline.name) ||
      normalizeText(form.username) !== normalizeText(baseline.username) ||
      normalizeText(form.displayName) !== normalizeText(baseline.displayName) ||
      normalizeText(form.bio) !== normalizeText(baseline.bio) ||
      normalizeAge(form.age) !== normalizeAge(baseline.age) ||
      form.dateOfBirth !== baseline.dateOfBirth
    );
  }, [form, baseline, incomplete]);


  const helperText = useMemo(() => {
    if (status === "saved") {
      return hasUnsavedChanges ? "Profile updated." : "All changes saved.";
    }
    if (status === "error") {
      return error ?? "Unable to update profile.";
    }
    return "Account · " + (user?.email ?? user?.name ?? "Your profile");
  }, [status, error, hasUnsavedChanges, user]);

  const usernameError = status === "error" && (error ?? "").toLowerCase().includes("username") ? error : null;

  const onChange = (key: keyof ProfileFormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({
      ...prev,
      [key]: event.target.value
    }));
    setStatus("idle");
    setError(null);
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSaving || !hasUnsavedChanges || incomplete) return;
    if (!form.name.trim() || (form.age && !/^(?:\d{1,2}|1[0-2]\d|130)$/.test(form.age))) {
      setError(!form.name.trim() ? "Enter your full name." : "Enter an age between 0 and 130.");
      setStatus("error");
      return;
    }
    setStatus("saving");
    setError(null);

    const ageValue = form.age.trim();
    const parsedAge = ageValue.length > 0 ? Number(ageValue) : null;

    try {
      await updateProfile({
        name: form.name.trim(),
        username: form.username.trim() === "" ? null : form.username.trim(),
        displayName: form.displayName.trim() === "" ? null : form.displayName.trim(),
        bio: form.bio.trim() === "" ? null : form.bio.trim(),
        age: Number.isNaN(parsedAge) ? null : parsedAge,
        dateOfBirth: form.dateOfBirth.trim() === "" ? null : form.dateOfBirth
      });
      setStatus("saved");
    } catch (updateError) {
      const message = updateError instanceof Error ? updateError.message : "Unable to update profile";
      setError(message);
      setStatus("error");
    }
  };

  return (
    <div data-fs-surface="canvas" className="settings-page profile-settings">
      <header data-fs-surface="glass" className="settings-heading">
        <div>
          <h2 className="text-2xl font-semibold">Profile settings</h2>
          <p role="status" className="text-sm text-fs-muted">{status === "error" ? user?.email : helperText}</p>
        </div>
        {hasUnsavedChanges && (
          <span className="rounded-full bg-fs-warning/10 px-3 py-1 text-xs font-medium text-fs-warning">
            Unsaved changes
          </span>
        )}
      </header>

      <form noValidate onSubmit={onSubmit}>
        <fieldset disabled={isSaving} className="settings-grid">
          <Card className="settings-panel" data-fs-surface="reading">
            <CardHeader>
              <CardTitle>Basic details</CardTitle>
              <CardDescription>These appear across the workspace.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="space-y-2">
                <label htmlFor="profile-name" className="text-sm font-medium">Full name</label>
                <Input className={glassInputClass} id="profile-name" value={form.name} onChange={onChange("name")} placeholder="Your name" aria-required />
                <p className="text-xs text-muted-foreground">Your account name.</p>
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-username" className="text-sm font-medium">Username</label>
                <Input className={glassInputClass} id="profile-username" value={form.username} onChange={onChange("username")} placeholder="Username" />
                <p className={`text-xs ${usernameError ? "text-red-600" : "text-muted-foreground"}`}>{usernameError ?? "Teammates can mention you with @username."}</p>
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-displayName" className="text-sm font-medium">Display name</label>
                <Input className={glassInputClass} id="profile-displayName" value={form.displayName} onChange={onChange("displayName")} placeholder="Display name" />
                <p className="text-xs text-muted-foreground">The name teammates see.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="settings-panel" data-fs-surface="reading">
            <CardHeader>
              <CardTitle>About you</CardTitle>
              <CardDescription>Short bio and personal details.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="space-y-2">
                <label htmlFor="profile-bio" className="text-sm font-medium">Bio</label>
                <textarea
                  className={`min-h-[120px] w-full rounded-md px-3 py-2 text-sm ${glassInputClass}`}
                  id="profile-bio" value={form.bio}
                  onChange={onChange("bio")}
                  placeholder="A quick summary about you"
                />
              </div>
            <div className="grid gap-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
                <div className="space-y-2">
                  <label htmlFor="profile-age" className="text-sm font-medium">Age</label>
                  <Input
                    className={glassInputClass}
                    type="number"
                    min={0}
                    max={130}
                    id="profile-age" value={form.age}
                    onChange={onChange("age")}
                    placeholder="Age"
                  />
                </div>
                <div className="space-y-2">
                <DateControl key={revision} label="Date of birth" value={form.dateOfBirth}
                  onIncompleteChange={setIncomplete}
                  onChange={dateOfBirth => {
                    setForm(prev => ({ ...prev, dateOfBirth }));
                    setStatus("idle");
                    setError(null);
                  }} />
                </div>
              </div>
            </CardContent>
          </Card>
        </fieldset>
        <div className="settings-actions">
          <span role={status === "error" ? "alert" : undefined} className="mr-auto text-sm text-fs-muted">{status === "error" ? error : "Changes apply to your account after saving."}</span>
          {hasUnsavedChanges && <Button material variant="ghost" type="button" disabled={isSaving} onClick={() => {
            setForm(baseline);
            setIncomplete(false);
            resetDate(n => n + 1);
            setStatus("idle");
            setError(null);
          }}>Discard changes</Button>}
          <Button material type="submit" disabled={isSaving || incomplete || !hasUnsavedChanges}>
            {isSaving ? "Saving..." : hasUnsavedChanges ? "Save profile" : "Up to date"}
          </Button>
        </div>
      </form>
    </div>
  );
}
