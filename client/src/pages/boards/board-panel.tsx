import * as Dialog from "@radix-ui/react-dialog";
import { useRef, type ReactNode } from "react";

export function BoardPanel({title, subtitle, onClose, actions, children, fallbackId}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  actions: ReactNode;
  children: ReactNode;
  fallbackId?: string;
}) {
  const opener = useRef<HTMLElement | null>(null);
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay data-fs-surface="scrim" className="board-shade fixed inset-0 z-[65] grid place-items-center">
        <Dialog.Content data-fs-surface="floating" className="board-panel" onOpenAutoFocus={event => {
          opener.current = document.activeElement as HTMLElement;
          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
        }} onEscapeKeyDown={event => {
          if (event.target instanceof Element && event.target.closest("[data-mentions-open]")) {
            event.preventDefault();
            return;
          }
          const calendar = document.querySelector<HTMLButtonElement>(".board-panel button[aria-expanded=true][aria-controls]:not([role=combobox])");
          if (calendar) {
            event.preventDefault();
            calendar.click();
            calendar.focus();
          }
        }} onCloseAutoFocus={event => {
          event.preventDefault();
          const old = opener.current;
          const fallback = fallbackId && document.getElementById(fallbackId)?.querySelector<HTMLElement>("[aria-label^='Open card']");
          (old?.isConnected && old !== document.body ? old : fallback || document.querySelector<HTMLElement>(".lane-strip"))?.focus();
        }}>
          <header>
            <div className="min-w-0">
              <Dialog.Title className="font-semibold text-lg">{title}</Dialog.Title>
              <Dialog.Description className="truncate text-sm text-fs-muted">{subtitle}</Dialog.Description>
            </div>
            <div className="flex flex-wrap items-center gap-1">{actions}</div>
          </header>
          <div data-fs-surface="reading" className="board-panel-body">{children}</div>
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>;
}
