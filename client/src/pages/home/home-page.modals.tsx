import * as Dialog from "@radix-ui/react-dialog";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AnnouncementAudience, AnnouncementAudienceOptions, AnnouncementDetail } from "@/types/announcements";
import type { InviteSummary } from "@/types/invite";
import { glassInputClass, glassSubtleClass } from "@/pages/home/home-page.styles";

const formatAnnouncementTime = (value: number): string => {
  return new Date(value).toLocaleString();
};

const getAnnouncementAuthorLabel = (announcement: AnnouncementDetail): string => {
  return announcement.author.displayName ?? announcement.author.name ?? announcement.author.email;
};

export function InviteStatusModal({
  open,
  onClose,
  pendingInvites,
  acceptedInvites,
  revokedInvites,
  expiredInvites,
  copiedInviteId,
  canShare,
  onCopyInvite,
  onShareInvite,
  onRevokeInvite
}: {
  open: boolean;
  onClose: () => void;
  pendingInvites: InviteSummary[];
  acceptedInvites: InviteSummary[];
  revokedInvites: InviteSummary[];
  expiredInvites: InviteSummary[];
  copiedInviteId: string | null;
  canShare: boolean;
  onCopyInvite: (inviteUrl: string, inviteId?: string) => void;
  onShareInvite: (inviteUrl: string) => void;
  onRevokeInvite: (inviteId: string) => void;
}): JSX.Element | null {
  if (!open) return null;

  return (
    <Dialog.Root open onOpenChange={next => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay data-fs-surface="scrim" className="fixed inset-0 z-[65] grid place-items-center p-3">
          <Dialog.Content data-fs-surface="floating" style={{maxWidth: "48rem"}}
            className="work-panel flex max-h-[calc(100dvh-1.5rem)] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-fs-divider">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <Dialog.Title asChild><CardTitle>Invite status</CardTitle></Dialog.Title>
            <Dialog.Description asChild><CardDescription>Track pending and completed invitations.</CardDescription></Dialog.Description>
          </div>
          <Button material type="button" variant="ghost" className="shrink-0" onClick={onClose}>
            Close
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 max-h-[70vh] overflow-y-auto overscroll-contain">
          {[
            { label: "Pending", items: pendingInvites },
            { label: "Accepted", items: acceptedInvites },
            { label: "Revoked", items: revokedInvites },
            { label: "Expired", items: expiredInvites }
          ].map((section) => (
            <div key={section.label} className={`rounded-lg p-3 ${glassSubtleClass}`}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{section.label}</p>
                <span className="rounded-full border border-muted-foreground/20 bg-muted/60 px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                  {section.items.length}
                </span>
              </div>
              {section.items.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">No {section.label.toLowerCase()} invites.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {section.items.map((invite) => (
                    <div key={invite.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 ${glassSubtleClass}`}>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{invite.email ?? "Anyone with link"}</p>
                        <p className="text-xs text-muted-foreground">
                          Expires {new Date(invite.expiresAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button material
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => { void onCopyInvite(invite.inviteUrl, invite.id); }}
                        >
                          {copiedInviteId === invite.id ? "Copied" : "Copy link"}
                        </Button>
                        {canShare && (
                          <Button material type="button" size="sm" variant="ghost" onClick={() => { void onShareInvite(invite.inviteUrl); }}>
                            Share
                          </Button>
                        )}
                        {section.label === "Pending" && (
                          <Button material
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="text-amber-600 hover:text-amber-700"
                            onClick={() => { void onRevokeInvite(invite.id); }}
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </CardContent>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AnnouncementComposeModal({
  open,
  onClose,
  onSend,
  error,
  sending,
  subject,
  onSubjectChange,
  body,
  onBodyChange,
  audience,
  onAudienceChange,
  options,
  optionsStatus,
  toggleRoleAudience,
  toggleIncludeUser,
  toggleExcludeUser
}: {
  open: boolean;
  onClose: () => void;
  onSend: (event: FormEvent<HTMLFormElement>) => void;
  error: string | null;
  sending: boolean;
  subject: string;
  onSubjectChange: (value: string) => void;
  body: string;
  onBodyChange: (value: string) => void;
  audience: AnnouncementAudience;
  onAudienceChange: (next: AnnouncementAudience) => void;
  options: AnnouncementAudienceOptions | null;
  optionsStatus: "idle" | "loading" | "ready" | "error";
  toggleRoleAudience: (roleId: string, mode: "include" | "exclude") => void;
  toggleIncludeUser: (userId: string) => void;
  toggleExcludeUser: (userId: string) => void;
}): JSX.Element | null {
  if (!open) return null;

  return (
    <Dialog.Root open onOpenChange={next => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay data-fs-surface="scrim" className="fixed inset-0 z-[65] grid place-items-center p-3">
          <Dialog.Content data-fs-surface="floating" style={{maxWidth: "64rem"}}
            className="work-panel flex max-h-[calc(100dvh-1.5rem)] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-fs-divider">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <Dialog.Title asChild><CardTitle>New announcement</CardTitle></Dialog.Title>
            <Dialog.Description asChild><CardDescription>Write a workspace-wide update.</CardDescription></Dialog.Description>
          </div>
          <Button material type="button" variant="ghost" className="shrink-0" onClick={onClose}>
            Close
          </Button>
        </CardHeader>
        <CardContent className="min-h-0 overflow-y-auto overscroll-contain">
          <form className="space-y-4" onSubmit={onSend}>
            {error && (
              <p role="alert" className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}
            <label className="grid gap-1 text-sm font-medium">
              Subject
              <Input
                value={subject}
                onChange={(event) => onSubjectChange(event.target.value)}
                placeholder="Announcement subject"
                className={glassInputClass}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Body
              <textarea
                className="fs-focus min-h-32 rounded-xl border border-fs-edge bg-fs-reading p-3 text-base"
                value={body}
                onChange={(event) => onBodyChange(event.target.value)}
                placeholder="Write your announcement..."
              />
            </label>
            <div className={`space-y-3 rounded-lg p-3 ${glassSubtleClass}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">Audience</p>
                <span className="text-[11px] text-muted-foreground">Choose who receives this announcement.</span>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="fs-focus entry-consent h-5 w-5 shrink-0"
                  checked={audience.sendToAll}
                  onChange={(event) =>
                    onAudienceChange({
                      ...audience,
                      sendToAll: event.target.checked
                    })
                  }
                />
                Send to everyone in the workspace
              </label>
              {optionsStatus === "loading" && (
                <p className="text-xs text-muted-foreground">Loading audience options...</p>
              )}
              {optionsStatus === "error" && (
                <p className="text-xs text-destructive">Unable to load audience options.</p>
              )}
              {options && (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className={`rounded-md p-2 ${glassSubtleClass}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Include roles</p>
                    <div className="mt-2 space-y-1 max-h-44 overflow-y-auto pr-1">
                      {options.roles.length === 0 && (
                        <p className="text-[11px] text-muted-foreground">No roles available.</p>
                      )}
                      {options.roles.map((role) => (
                        <label key={role.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="fs-focus entry-consent h-5 w-5 shrink-0"
                            checked={audience.includeRoleIds.includes(role.id)}
                            onChange={() => toggleRoleAudience(role.id, "include")}
                          />
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: role.color }} />
                          <span>{role.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className={`rounded-md p-2 ${glassSubtleClass}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Exclude roles</p>
                    <div className="mt-2 space-y-1 max-h-44 overflow-y-auto pr-1">
                      {options.roles.length === 0 && (
                        <p className="text-[11px] text-muted-foreground">No roles available.</p>
                      )}
                      {options.roles.map((role) => (
                        <label key={role.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="fs-focus entry-consent h-5 w-5 shrink-0"
                            checked={audience.excludeRoleIds.includes(role.id)}
                            onChange={() => toggleRoleAudience(role.id, "exclude")}
                          />
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: role.color }} />
                          <span>{role.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {options && (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className={`rounded-md p-2 ${glassSubtleClass}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Include teammates</p>
                    <div className="mt-2 space-y-1 max-h-36 overflow-y-auto pr-1">
                      {options.users.length === 0 && (
                        <p className="text-[11px] text-muted-foreground">No teammates available.</p>
                      )}
                      {options.users.map((person) => (
                        <label key={person.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="fs-focus entry-consent h-5 w-5 shrink-0"
                            checked={audience.includeUserIds.includes(person.id)}
                            onChange={() => toggleIncludeUser(person.id)}
                          />
                          <span>{person.displayName ?? person.name}</span>
                          <span className="text-[11px] text-muted-foreground">@{person.username ?? person.email} • {person.role}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className={`rounded-md p-2 ${glassSubtleClass}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Exclude teammates</p>
                    <div className="mt-2 space-y-1 max-h-36 overflow-y-auto pr-1">
                      {options.users.length === 0 && (
                        <p className="text-[11px] text-muted-foreground">No teammates available.</p>
                      )}
                      {options.users.map((person) => (
                        <label key={person.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="fs-focus entry-consent h-5 w-5 shrink-0"
                            checked={audience.excludeUserIds.includes(person.id)}
                            onChange={() => toggleExcludeUser(person.id)}
                          />
                          <span>{person.displayName ?? person.name}</span>
                          <span className="text-[11px] text-muted-foreground">@{person.username ?? person.email} • {person.role}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button material type="button" variant="ghost" className="shrink-0" onClick={onClose}>
                Cancel
              </Button>
              <Button material type="submit" disabled={sending}>
                {sending ? "Sending..." : "Send announcement"}
              </Button>
            </div>
          </form>
        </CardContent>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AnnouncementViewModal({
  announcement,
  onClose
}: {
  announcement: AnnouncementDetail | null;
  onClose: () => void;
}): JSX.Element | null {
  if (!announcement) return null;

  return (
    <Dialog.Root open onOpenChange={next => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay data-fs-surface="scrim" className="fixed inset-0 z-[65] grid place-items-center p-3">
          <Dialog.Content data-fs-surface="floating" style={{maxWidth: "42rem"}}
            className="work-panel flex max-h-[calc(100dvh-1.5rem)] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-fs-divider">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <Dialog.Title asChild><CardTitle>{announcement.subject}</CardTitle></Dialog.Title>
            <Dialog.Description asChild><CardDescription>
              From {getAnnouncementAuthorLabel(announcement)} • {formatAnnouncementTime(announcement.createdAt)}
            </CardDescription></Dialog.Description>
          </div>
          <Button material type="button" variant="ghost" className="shrink-0" onClick={onClose}>
            Close
          </Button>
        </CardHeader>
        <CardContent className="min-h-0 space-y-4 overflow-y-auto overscroll-contain">
          <div className={`rounded-md p-4 ${glassSubtleClass}`}>
            <p className="whitespace-pre-wrap text-base leading-relaxed text-foreground">{announcement.body}</p>
          </div>
        </CardContent>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
