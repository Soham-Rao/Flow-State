import { useEffect, useMemo, useState } from "react";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";
import type { PresenceState, PresenceStatus } from "@/types/presence";

const presenceClasses: Record<PresenceState, string> = {
  online: "bg-fs-success",
  afk: "bg-fs-warning",
  offline: "bg-fs-muted"
};

const menuOptions: { label: string; value: PresenceStatus }[] = [
  { label: "Show online", value: "online" },
  { label: "Show AFK", value: "afk" }
];

function formatRelativeTime(timestamp: number, nowMs: number): string {
  const diffMs = Math.max(0, nowMs - timestamp);
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export interface PresenceIndicatorProps {
  status: PresenceState;
  lastSeenAt?: number;
  isSelf?: boolean;
  onSetStatus?: (status: PresenceStatus) => void;
  className?: string;
  size?: "sm" | "md";
}

export function PresenceIndicator({
  status,
  lastSeenAt,
  isSelf = false,
  onSetStatus,
  className,
  size = "md"
}: PresenceIndicatorProps): JSX.Element {
  const [nowTick, setNowTick] = useState(() => Date.now());

  const label = useMemo(() => {
    if (status === "online") return "Currently online";
    if (status === "afk") return "Away from keyboard";
    if (lastSeenAt) {
      return `Last online ${formatRelativeTime(lastSeenAt, nowTick)} ago`;
    }
    return "Offline";
  }, [lastSeenAt, nowTick, status]);

  useEffect(() => {
    if (status !== "offline" || !lastSeenAt) return;
    const interval = window.setInterval(() => {
      setNowTick(Date.now());
    }, 60 * 1000);
    return () => window.clearInterval(interval);
  }, [lastSeenAt, status]);

  const sizeClass = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";
  const dot = <span className={cn("block rounded-full border-2 border-fs-reading", sizeClass, presenceClasses[status])}/>;
  if (!isSelf) return <span className={className} role="img" aria-label={label} title={label}>{dot}</span>;

  return (
    <Menu.Root>
      <Menu.Trigger aria-label={label} title={label}
        onClick={event => event.stopPropagation()}
        onKeyDown={event => event.stopPropagation()}
        className={cn("fs-focus grid h-8 w-8 -m-2.5 place-items-center rounded-full", className)}>
        {dot}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content data-fs-surface="floating" className="fs-popup" collisionPadding={8} sideOffset={4}
          onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
          <Menu.RadioGroup value={status} onValueChange={value => {
            if (value === "online" || value === "afk") onSetStatus?.(value);
          }}>
            {menuOptions.map(option => (
              <Menu.RadioItem key={option.value} value={option.value}
                aria-label={option.value === "online" ? "Show others that you're online" : "Show others that you're away from your keyboard"}>
                {option.label}<Menu.ItemIndicator className="ml-auto text-xs">Active</Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
