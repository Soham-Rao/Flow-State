import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";

describe("ConfirmDialog baseline", () => {
  it("honors cancel-first focus, wraps Tab and restores the trigger after Escape", async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const view = (open: boolean) => (
      <>
        <button type="button">Archive board</button>
        <ConfirmDialog
          open={open}
          title="Archive this board?"
          description="The board will move to the archive."
          initialFocus="cancel"
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      </>
    );
    const { rerender } = render(view(false));
    const trigger = screen.getByRole("button", { name: "Archive board" });
    trigger.focus();
    rerender(view(true));
    const cancel = screen.getByRole("button", { name: "Cancel" });
    const confirm = screen.getByRole("button", { name: "Confirm" });
    await waitFor(() => expect(cancel).toHaveFocus());
    fireEvent.keyDown(cancel, { key: "Tab", shiftKey: true });
    expect(confirm).toHaveFocus();
    fireEvent.keyDown(confirm, { key: "Tab" });
    expect(cancel).toHaveFocus();
    fireEvent.keyDown(cancel, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    rerender(view(false));
    expect(trigger).toHaveFocus();
  });

  it("calls only the acknowledgement handler when cancel is hidden", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open title="Notice" description="Review the update."
        showCancel={false} confirmLabel="OK"
        onConfirm={onConfirm} onCancel={onCancel}
      />
    );
    const ok = screen.getByRole("button", { name: "OK" });
    await waitFor(() => expect(ok).toHaveFocus());
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    fireEvent.click(ok);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });
});
