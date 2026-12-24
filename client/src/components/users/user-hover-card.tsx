import { useId, useMemo, useState } from "react";

import { cn } from "@/lib/utils";

export interface HoverCardUser {
  id: string;
  name: string;
  displayName?: string | null;
  username?: string | null;
  email?: string | null;
  bio?: string | null;
}

interface UserHoverCardProps {
  user: HoverCardUser;
  children: React.ReactNode;
  align?: "left" | "right";
  side?: "top" | "bottom";
  className?: string;
}

function getInitial(value: string | null | undefined): string {
  if (!value) return "U";
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed[0].toUpperCase() : "U";
}

export function UserHoverCard({
  user,
  children,
  align = "left",
  side = "top",
  className
}: UserHoverCardProps): JSX.Element {
  const id = useId();
  const [open, setOpen] = useState(false);

  const displayName = useMemo(() => {
    return user.displayName || user.name || user.username || "Member";
  }, [user.displayName, user.name, user.username]);

  const handle = useMemo(() => {
    if (user.username) {
      return `@${user.username}`;
    }
    return user.email ?? "";
  }, [user.email, user.username]);

  const alignmentClass = align === "right" ? "right-0" : "left-0";
  const sideClass = side === "bottom" ? "top-full mt-2" : "bottom-full mb-2";

  return (
    <span
      className={cn("relative inline-flex items-center", className)}
      tabIndex={0}
      aria-describedby={open ? id : undefined}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onClick={event => { event.currentTarget.focus({ preventScroll: true }); setOpen(true); }}
    >
      {children}
      {open && (
        <span
          id={id} role="tooltip" data-fs-surface="floating"
          className={cn(
            "pointer-events-none absolute z-50 w-48 max-w-[85vw] break-words rounded-xl border border-fs-divider p-3 text-xs text-fs-ink",
            alignmentClass,
            sideClass
          )}
        >
          <span className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent text-sm font-semibold">
              {getInitial(displayName)}
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">{displayName}</span>
              {handle && <span className="text-[11px] text-muted-foreground">{handle}</span>}
              {user.bio && <span className="mt-2 block text-[11px] text-muted-foreground">{user.bio}</span>}
            </span>
          </span>
        </span>
      )}
    </span>
  );
}
