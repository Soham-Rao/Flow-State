import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EditorDialog } from "@/components/ui/material-dialog";
import { useWorkspaceStore } from "@/stores/workspace-store";

export function RoleColor({value,onChange}:{value:string;onChange:(value:string)=>void}) {
  return <div className="flex flex-wrap items-center gap-1">
    {["#64748b","#0f766e","#2563eb","#7c3aed","#c2410c"].map(color=>
      <button type="button" key={color} aria-label={"Use "+color} aria-pressed={value===color}
        className="grid h-10 w-10 place-items-center rounded-full aria-pressed:ring-2 aria-pressed:ring-fs-action" onClick={()=>onChange(color)}>
        <span className="h-6 w-6 rounded-full" style={{backgroundColor:color}}/>
      </button>)}
    <label className="settings-link flex items-center gap-2">
      <span className="h-4 w-4 rounded-full" style={{backgroundColor:/^#[0-9a-f]{6}$/i.test(value)?value:"transparent"}}/>
      <input className="w-24 bg-transparent" aria-label="Custom role color" maxLength={7} value={value} onChange={e=>onChange(e.target.value)}/>
    </label>
  </div>;
}

import type { PermissionItem } from "./general-page.constants";

export function SettingsModal({
  open,
  title,
  description,
  onClose,
  error,
  action,
  busy = false,
  children
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  error?: string | null;
  action?: ReactNode;
  busy?: boolean;
  children: ReactNode;
}): JSX.Element | null {
  const workspace = useWorkspaceStore(state=>state.active?.name);
  return <EditorDialog open={open} title={title} description={(workspace ?? "Workspace")+" · "+description}
    overlayClassName="settings-overlay z-50" onOpenChange={next=>{if (!next && !busy) onClose();}}
    footer={<>
      {error && <p role="alert" className="mr-auto w-full break-words text-sm text-destructive">{error}</p>}
      <Button material type="button" variant="secondary" disabled={busy} onClick={onClose}>Close</Button>
      {action}
    </>}>
    <fieldset disabled={busy} className="role-editor mt-4 min-w-0 space-y-4">{children}</fieldset>
  </EditorDialog>;
}

export function PermissionToggleRow({
  item,
  enabled,
  disabled,
  onToggle
}: {
  item: PermissionItem;
  enabled: boolean;
  disabled?: boolean;
  onToggle: () => void;
}): JSX.Element {
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-card/80 p-3 ${
        disabled ? "opacity-60" : ""
      }`}
    >
      <div className="space-y-1">
        <p className="text-sm font-semibold">{item.title}</p>
        <p className="text-xs font-medium text-fs-muted">
          {enabled ? item.enabledLabel : item.disabledLabel}
        </p>
        <p className="text-xs text-muted-foreground">{item.description}</p>
      </div>
      <button
        type="button"
        role="switch" aria-label={item.title}
        aria-checked={enabled}
        disabled={disabled}
        onClick={onToggle}
        className={`flex h-7 w-12 shrink-0 items-center rounded-full px-1 transition-colors ${enabled ? "justify-end bg-fs-action" : "justify-start bg-fs-muted"}`}
      >
        <span className="h-5 w-5 rounded-full bg-white transition-transform" />
      </button>
    </div>
  );
}
