import { useId, useRef, useState } from "react";
import { parseDate, parseDateTime } from "@internationalized/date";
import { Button as CalendarButton, Calendar, CalendarCell, CalendarGrid, Heading } from "react-aria-components";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";
import { TextField } from "./text-field";

interface DateControlProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  withTime?: boolean;
  onIncompleteChange: (incomplete: boolean) => void;
}

function parseDraft(text: string, withTime: boolean) {
  const pattern = withTime ? /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/;
  if (!pattern.test(text) || text.startsWith("0000")) return null;
  try {
    const date = withTime ? parseDateTime(text) : parseDate(text);
    // Reject local times skipped by a daylight-saving change instead of silently moving them.
    const local = date.toDate(Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (withTime && "hour" in date && (local.getHours() !== date.hour || local.getMinutes() !== date.minute)) return null;
    return date;
  } catch {
    return null;
  }
}

// Keep incomplete input local. Only the existing board handler converts a deadline to UTC.
export function DateControl({ label, value, withTime = false, onChange, onIncompleteChange }: DateControlProps) {
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const calendarId = useId();
  const current = draft ?? value;
  const parsed = parseDraft(current, withTime);
  const invalid = draft !== null && !parsed;
  const format = withTime ? "YYYY-MM-DD HH:mm" : "YYYY-MM-DD";
  const preview = parsed?.toDate("UTC").toLocaleString(undefined, {
    timeZone: "UTC", dateStyle: "medium", timeStyle: withTime ? "short" : undefined
  });

  function commit(next: string) {
    setDraft(null);
    onIncompleteChange(false);
    if (next !== value) onChange(next);
  }

  function edit(text: string) {
    const next = text.replace(/^(\d{4})\d+(-)/, "$1$2").replace(" ", "T");
    if (parseDraft(next, withTime)) commit(next);
    else {
      setDraft(next);
      onIncompleteChange(true);
    }
  }

  return (
    <div className="grid gap-2 text-sm">
      <TextField label={label} value={current.replace("T", " ")} autoComplete="off"
        placeholder={format} hint={preview ?? format} onChange={(event) => edit(event.target.value)}
        error={invalid ? "Enter a valid " + format + " or choose Clear." : undefined} />
      <div className="flex flex-wrap gap-1">
        <Button ref={trigger} type="button" material variant="secondary" aria-expanded={expanded}
          aria-controls={expanded ? calendarId : undefined}
          onClick={() => setExpanded(!expanded)}>{expanded ? "Hide calendar" : "Choose date"}</Button>
        <Button type="button" material variant="ghost" aria-label={"Clear " + label}
          onClick={() => { commit(""); setExpanded(false); }}>Clear</Button>
      </div>
      {expanded && (
        <Calendar id={calendarId} aria-label={label} value={value ? parseDate(value.slice(0, 10)) : null}
          onChange={(day) => {
            const time = current.split("T")[1] ?? value.split("T")[1] ?? "00:00";
            edit(day.toString() + (withTime ? "T" + time : ""));
            setExpanded(false);
            trigger.current?.focus();
          }}>
          <header className="flex items-center justify-between">
            <CalendarButton slot="previous" className="fs-focus p-3"><ChevronLeft size={18} /></CalendarButton>
            <Heading />
            <CalendarButton slot="next" className="fs-focus p-3"><ChevronRight size={18} /></CalendarButton>
          </header>
          <CalendarGrid className="w-full table-fixed">
            {(date) => <CalendarCell date={date}
              className="grid min-h-10 place-items-center rounded-fs-control tabular-nums data-[outside-month]:invisible data-[selected]:bg-fs-action data-[selected]:text-fs-on-action" />}
          </CalendarGrid>
        </Calendar>
      )}
    </div>
  );
}
