import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardCardSummary } from "@/types/dashboard";
import { glassCardClass } from "./home-page.styles";

const dayLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "full" });
const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export function DueCalendar({ cards, now }: {cards: DashboardCardSummary[]; now: number}) {
  const today = new Date(now);
  const [selection, select] = useState<Date | null>(null);
  const selected = selection ?? today;
  const year = selected.getFullYear();
  const month = selected.getMonth();
  const last = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const byDay = new Map<number, DashboardCardSummary[]>();
  for (const card of new Map(cards.map(item => [item.id, item])).values()) {
    if (!card.dueDate) continue;
    const due = new Date(card.dueDate);
    if (due.getFullYear() !== year || due.getMonth() !== month) continue;
    const day = due.getDate();
    byDay.set(day, [...(byDay.get(day) ?? []), card]);
  }
  const items = byDay.get(selected.getDate()) ?? [];
  function move(delta: number) {
    const limit = new Date(year, month + delta + 1, 0).getDate();
    select(new Date(year, month + delta, Math.min(selected.getDate(), limit)));
  }
  return (
    <Card className={glassCardClass}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><CalendarDays size={17} className="text-fs-action"/>Due dates</CardTitle>
        <p className="text-sm text-fs-muted">Cards assigned to you or created by you.</p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-1">
          <span className="text-sm font-semibold" aria-live="polite">{monthLabel.format(selected)}</span>
          <button className="fs-tool text-fs-action" onClick={() => select(null)}>Today</button>
          <button className="fs-tool" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={16}/></button>
          <button className="fs-tool" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={16}/></button>
        </div>
        <div className="grid grid-cols-7 text-center text-sm tabular-nums">
          {["Mo","Tu","We","Th","Fr","Sa","Su"].map(label => <span className="py-2 text-xs text-fs-muted" key={label}>{label}</span>)}
          {Array.from({length:last}, (_, i) => {
            const day = i + 1;
            const date = new Date(year,month,day);
            const count = byDay.get(day)?.length ?? 0;
            return <button key={day} style={i === 0 ? {gridColumnStart:offset+1} : undefined}
              aria-label={dayLabel.format(date) + ", " + count + " due"}
              aria-pressed={day === selected.getDate()} aria-current={date.toDateString() === today.toDateString() ? "date" : undefined}
              className="fs-focus relative min-h-10 rounded-lg hover:bg-fs-action/10 aria-[current=date]:font-bold aria-pressed:bg-fs-action aria-pressed:text-fs-on-action"
              onClick={() => select(date)}>
              {day}{count > 0 && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-current"/>}
            </button>;
          })}
        </div>
        <div className="mt-3 max-h-52 overflow-y-auto border-t border-fs-divider pt-3 text-sm" aria-live="polite">
          <p className="mb-1 font-medium">{dayLabel.format(selected)}</p>
          {!items.length && <p className="text-fs-muted">No cards due.</p>}
          {items.sort((a,b) => Date.parse(a.dueDate!) - Date.parse(b.dueDate!)).map(card =>
            <Link className="fs-focus flex min-h-11 items-center justify-between gap-2 text-fs-action hover:underline"
              key={card.id} to={`/boards/${card.boardId}#card-${card.id}`}>
              {card.title}<time className="shrink-0 text-xs text-fs-muted" dateTime={card.dueDate!}>{time.format(new Date(card.dueDate!))}</time>
            </Link>)}
        </div>
      </CardContent>
    </Card>
  );
}
