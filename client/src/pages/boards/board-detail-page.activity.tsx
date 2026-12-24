import { useEffect, useMemo, useState } from "react";
import { Activity } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BoardPanel } from "./board-panel";
import type { ActivityLogEntry } from "@/types/activity";
import { formatActivityLabel, formatActivityTime, getActivitySnippet } from "@/lib/activity-utils";
import { useActivityStore } from "@/stores/activity-store";

interface BoardActivityPanelProps {
  boardId: string;
}

const EMPTY_ACTIVITY_EVENTS: ActivityLogEntry[] = [];
const POLL_INTERVAL_MS = 1200;
const MAX_VISIBLE_EVENTS = 36;

type ActivitySectionKey = "comments" | "mentions" | "checklists" | "movement" | "deletions" | "updates" | "other";

const SECTION_TITLES: Record<ActivitySectionKey, string> = {
  comments: "Comments",
  mentions: "Mentions",
  checklists: "Checklists",
  movement: "Movement",
  deletions: "Deletions",
  updates: "Updates",
  other: "Other"
};

function getSectionKey(type: string): ActivitySectionKey {
  if (type.startsWith("comment.")) return "comments";
  if (type.startsWith("mention.")) return "mentions";
  if (type.startsWith("checklist.")) return "checklists";
  if (type === "card.moved" || type === "list.reordered") return "movement";
  if (type.endsWith(".deleted")) return "deletions";
  if (type.endsWith(".created") || type.endsWith(".updated") || type.endsWith(".archived") || type.endsWith(".restored")) {
    return "updates";
  }
  return "other";
}

function buildSections(entries: ActivityLogEntry[]): Array<{ key: ActivitySectionKey; title: string; entries: ActivityLogEntry[] }> {
  const buckets = new Map<ActivitySectionKey, ActivityLogEntry[]>();
  entries.forEach((entry) => {
    const key = getSectionKey(entry.type);
    const list = buckets.get(key) ?? [];
    list.push(entry);
    buckets.set(key, list);
  });

  const ordered: ActivitySectionKey[] = ["comments", "mentions", "checklists", "movement", "deletions", "updates", "other"];
  return ordered
    .map((key) => {
      const list = buckets.get(key);
      if (!list || list.length === 0) return null;
      return { key, title: SECTION_TITLES[key], entries: list };
    })
    .filter((section): section is { key: ActivitySectionKey; title: string; entries: ActivityLogEntry[] } => Boolean(section));
}

export function BoardActivityPanel({ boardId }: BoardActivityPanelProps): JSX.Element {
  const events = useActivityStore((state) => state.board[boardId] ?? EMPTY_ACTIVITY_EVENTS);
  const loadBoardActivity = useActivityStore((state) => state.loadBoard);
  const status = useActivityStore((state) => state.boardStatus[boardId] ?? "idle");

  const visibleEvents = useMemo(() => events.slice(0, MAX_VISIBLE_EVENTS), [events]);
  const sections = useMemo(() => buildSections(visibleEvents), [visibleEvents]);

  useEffect(() => {
    if (!boardId) return;
    void loadBoardActivity(boardId);
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      void loadBoardActivity(boardId);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [boardId, loadBoardActivity]);

  const [open,setOpen] = useState(false);
  return <>
    <Button material type="button" variant="ghost" aria-label="Show board activity" className="gap-2 px-2" onClick={()=>setOpen(true)}>
      <Activity size={16}/> Activity
    </Button>
    {open && <BoardPanel title="Board activity" subtitle="Recent updates and mentions" onClose={()=>setOpen(false)}
      actions={<Button material variant="ghost" onClick={()=>setOpen(false)}>Close</Button>}>
              {status === "loading" && events.length === 0 ? (
                <p className="text-xs text-muted-foreground">Loading activity...</p>
              ) : sections.length === 0 ? (
                <p className="text-xs text-muted-foreground">No activity yet.</p>
              ) : (
                sections.map((section) => (
                  <div key={section.key} className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      <span>{section.title}</span>
                <span className="rounded-full bg-fs-canvas px-2 py-1 text-xs">
                        {section.entries.length}
                      </span>
                    </div>
                    {section.entries.map((entry) => {
                      const label = formatActivityLabel(entry);
                      const time = formatActivityTime(entry);
                      const snippet = getActivitySnippet(entry);
                      return (
                    <div key={entry.id} className="border-b border-fs-divider py-3">
                          <p className="text-xs font-semibold text-foreground">{label}</p>
                          {snippet && <p className="mt-1 text-xs text-muted-foreground">{snippet}</p>}
                          <p className="mt-1 text-[10px] text-muted-foreground">{time}</p>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
    </BoardPanel>}
  </>;
}
