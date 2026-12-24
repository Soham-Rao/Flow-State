import { EditorDialog } from "@/components/ui/material-dialog";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { UserHoverCard } from "@/components/users/user-hover-card";
import type { ChannelConversationSummary, ThreadUserSummary } from "@/types/threads";
import { getInitial } from "./threads-page.utils";

type ThreadsForwardModalProps = {
  open: boolean;
  forwardTarget: { body: string | null } | null;
  forwardSearch: string;
  onForwardSearchChange: (value: string) => void;
  filteredForwardUsers: ThreadUserSummary[];
  filteredForwardChannels: ChannelConversationSummary[];
  forwarding: boolean;
  forwardError: string | null;
  onClose: () => void;
  onSelectUser: (member: ThreadUserSummary) => void;
  onSelectChannel: (channel: ChannelConversationSummary) => void;
};

export function ThreadsForwardModal({
  open,
  forwardTarget,
  forwardSearch,
  onForwardSearchChange,
  filteredForwardUsers,
  filteredForwardChannels,
  forwarding,
  forwardError,
  onClose,
  onSelectUser,
  onSelectChannel
}: ThreadsForwardModalProps): JSX.Element | null {
  if (!open || !forwardTarget) return null;

  return (
    <EditorDialog open title="Forward message" description="Select a teammate or channel to send this message to."
      overlayClassName="z-[90]" onOpenChange={next=>{ if (!next) onClose(); }}
      footer={<Button material variant="ghost" onClick={onClose}>Cancel</Button>}>
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs text-muted-foreground">
          <Search className="h-4 w-4" />
          <input
            className="w-full bg-transparent text-sm text-foreground outline-none"
            placeholder="Search teammates or channels"
            value={forwardSearch}
            onChange={(event) => onForwardSearchChange(event.target.value)}
          />
        </div>
        <div className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
          {filteredForwardUsers.length === 0 && filteredForwardChannels.length === 0 && (
            <p className="text-xs text-muted-foreground">No matches found.</p>
          )}
          {filteredForwardUsers.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Direct messages</p>
              {filteredForwardUsers.map((member) => (
                <button
                  key={`forward-${member.id}`}
                  type="button"
                  onClick={() => onSelectUser(member)}
                  disabled={forwarding}
                  className="flex w-full items-center gap-3 rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-left text-sm transition hover:border-primary/30 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <UserHoverCard user={member}>
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent text-sm font-semibold">
                      {getInitial(member.displayName ?? member.username ?? member.name)}
                    </div>
                  </UserHoverCard>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{member.displayName ?? member.name}</p>
                    <p className="truncate text-xs text-muted-foreground">@{member.username ?? "username"}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {filteredForwardChannels.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Channels</p>
              {filteredForwardChannels.map((channel) => (
                <button
                  key={`forward-channel-${channel.id}`}
                  type="button"
                  onClick={() => onSelectChannel(channel)}
                  disabled={forwarding}
                  className="flex w-full items-center gap-3 rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-left text-sm transition hover:border-primary/30 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/30 via-emerald-300/10 to-transparent text-sm font-semibold">
                    #
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">#{channel.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {channel.description ?? `${channel.memberCount} members`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        {forwardError && <p className="mt-2 text-xs text-rose-500">{forwardError}</p>}
    </EditorDialog>
  );
}
