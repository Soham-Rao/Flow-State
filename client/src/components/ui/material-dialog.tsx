import * as Dialog from "@radix-ui/react-dialog";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import type { ConfirmDialogProps } from "./confirm-dialog";

interface EditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  trigger?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  overlayClassName?: string;
  onOpenAutoFocus?: (event: Event) => void;
}

export function EditorDialog({
  open, onOpenChange, title, description, trigger, children, footer,
  overlayClassName = "z-50", onOpenAutoFocus
}: EditorDialogProps) {
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay data-fs-surface="scrim"
          className={cn("fixed inset-0 grid place-items-center p-3 sm:p-6", overlayClassName)}
          onClick={(event) => event.stopPropagation()}>
          <Dialog.Content data-fs-surface="floating"
            onEscapeKeyDown={(event) => {
              // Radix listens during capture, before the mention field handles Escape.
              if (event.target instanceof Element && event.target.closest("[data-mentions-open]")) {
                event.preventDefault();
              }
            }}
            onOpenAutoFocus={(event) => {
              opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
              onOpenAutoFocus?.(event);
            }}
            onCloseAutoFocus={(event) => {
              if (!trigger && opener.current?.isConnected) {
                event.preventDefault();
                opener.current.focus({ preventScroll: true });
              }
            }}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-fs-panel border border-fs-divider">
            <div className="min-h-0 overflow-y-auto overscroll-contain p-5">
              <Dialog.Title className="break-words text-lg font-semibold">{title}</Dialog.Title>
              <Dialog.Description className="mt-1 break-words text-sm text-fs-muted">{description}</Dialog.Description>
              {children}
            </div>
            <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-fs-divider p-3">
              {footer}
            </footer>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Controlled callbacks own dismissal, just as in ConfirmDialog. Never also wrap them in Dialog.Close.
export function MaterialConfirmDialog({
  open, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel",
  confirmClassName, confirmVariant = "default", showCancel = true, showConfirm = true,
  overlayClassName, initialFocus = "confirm", onConfirm, onCancel
}: ConfirmDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  return (
    <EditorDialog open={open} title={title} description={description}
      overlayClassName={overlayClassName} onOpenChange={(next) => { if (!next) onCancel(); }}
      onOpenAutoFocus={(event) => {
        const target = initialFocus === "cancel" ? cancel.current ?? confirm.current : confirm.current ?? cancel.current;
        if (target) {
          event.preventDefault();
          target.focus();
        }
      }}
      footer={<>
        {showCancel && <Button material type="button" ref={cancel} variant="ghost" onClick={onCancel}>{cancelLabel}</Button>}
        {showConfirm && <Button material type="button" ref={confirm} variant={confirmVariant}
          className={confirmClassName} onClick={onConfirm}>{confirmLabel}</Button>}
      </>}>
      {null}
    </EditorDialog>
  );
}
