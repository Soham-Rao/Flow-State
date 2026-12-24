import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ChoiceField, ActionMenu, Hint } from "@/components/ui/choice-controls";
import { MaterialConfirmDialog, EditorDialog } from "@/components/ui/material-dialog";
import { StateNotice } from "@/components/ui/templates";
import { DateControl } from "@/components/ui/date-control";
import { MentionsField } from "@/components/mentions/mentions-input";
import { toIsoFromDateTimeInput, clampYearInDateInput } from "@/pages/boards/board-detail-page.utils";

function Trial() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [title, setTitle] = useState("Review notes");
  const [priority, setPriority] = useState("normal");
  const [date, setDate] = useState("2000-02-29");
  const [deadline, setDeadline] = useState("2026-03-21T16:45");
  const [invalidDate, setInvalidDate] = useState(false);
  const [invalidTime, setInvalidTime] = useState(false);
  const [mention, setMention] = useState("");
  const [counts, setCounts] = useState({ save: 0, close: 0, cancel: 0, remove: 0, menu: 0 });
  const increment = (key: keyof typeof counts) => setCounts((v) => ({ ...v, [key]: v[key] + 1 }));
  const invalid = invalidDate || invalidTime;

  return (
    <main data-fs-surface="canvas" className="min-h-[150vh] p-5">
      <EditorDialog open={open} title="Edit task" description="Review the draft before saving."
        trigger={<Button type="button" material>Edit task</Button>}
        onOpenChange={(next) => { setOpen(next); if (!next) increment("close"); }}
        footer={<>
          <Button material type="button" variant="ghost" onClick={() => setConfirm(true)}>Remove</Button>
          <Button material type="submit" form="editor" disabled={invalid}>Save</Button>
        </>}>
        <form id="editor" noValidate className="mt-4 grid min-w-0 gap-4"
          onSubmit={(e) => { e.preventDefault(); if (!invalid) increment("save"); }}>
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} hint="A short summary" />
          <ChoiceField label="Priority" value={priority} onChange={setPriority}
            options={[{ value: "normal", label: "Normal" }, { value: "high", label: "High" }]} />
          <DateControl label="Birth date" value={date} onChange={setDate} onIncompleteChange={setInvalidDate} />
          <DateControl label="Deadline" withTime value={deadline} onChange={setDeadline} onIncompleteChange={setInvalidTime} />
          <MentionsField placeholder="Mention a member" value={mention} onChange={setMention}
            members={[{ id: "m1", name: "Grace", username: "grace", role: "member",
              email: "grace@example.invalid", displayName: "Grace", bio: null, createdAt: "2026-03-12" }]} />
          <ActionMenu trigger={<Button type="button" material variant="secondary">Actions</Button>}
            actions={[{ label: "Copy title", onSelect: () => increment("menu") }]} />
          <Hint text="Changes stay local"><Button type="button" material variant="ghost">Details</Button></Hint>
          <StateNotice material title="Editing draft" />
          <div className="h-80" aria-hidden="true" />
        </form>
        <MaterialConfirmDialog open={confirm} title="Remove task?" description="This action cannot be undone."
          initialFocus="cancel" confirmLabel="Delete"
          onCancel={() => { increment("cancel"); setConfirm(false); }}
          onConfirm={() => { increment("remove"); setConfirm(false); }} />
      </EditorDialog>
      <output>{JSON.stringify({ ...counts, priority, title, date, deadline, mention, invalid,
        iso: toIsoFromDateTimeInput(deadline), clamped: clampYearInDateInput("20260-03-21T16:45") })}</output>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Trial />);
