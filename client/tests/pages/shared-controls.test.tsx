import { createRef } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { DateControl } from "@/components/ui/date-control";
import { TextField } from "@/components/ui/text-field";
import { MaterialConfirmDialog } from "@/components/ui/material-dialog";

describe("shared control contracts", () => {
  it("forwards refs, preserves submit and suppresses a second intent while pending", () => {
    const ref = createRef<HTMLButtonElement>();
    const submit = vi.fn((event) => event.preventDefault());
    const form = (pending: boolean) => (
      <form onSubmit={submit}>
        <Button ref={ref} pending={pending}>Save</Button>
        <Button type="button">Back</Button>
        <Button disabled>Disabled</Button>
      </form>
    );
    const { rerender } = render(form(false));
    expect(ref.current).toHaveProperty("type", "submit");
    fireEvent.click(screen.getByText("Back"));
    fireEvent.click(screen.getByText("Disabled"));
    fireEvent.click(ref.current!);
    rerender(form(true));
    expect(ref.current).toBeDisabled();
    expect(ref.current).toHaveAttribute("aria-busy", "true");
    fireEvent.click(ref.current!);
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("associates hints and errors while retaining the draft and ref", () => {
    const ref = createRef<HTMLInputElement>();
    const field = (error?: string) => <TextField ref={ref} label="Name" hint="Short title" error={error} />;
    const { rerender } = render(field());
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Draft" } });
    rerender(field("Already taken"));
    expect(ref.current).toHaveValue("Draft");
    expect(ref.current).toHaveAccessibleDescription("Short title Already taken");
    expect(ref.current).toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    [true, true, "confirm", "Confirm"],
    [true, true, "cancel", "Cancel"],
    [false, true, "cancel", "Confirm"],
    [true, false, "confirm", "Cancel"]
  ] as const)("focuses the requested visible action (%s, %s, %s)", async (showCancel, showConfirm, initialFocus, name) => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<MaterialConfirmDialog open title="Notice" description="Review this change"
      {...{ showCancel, showConfirm, initialFocus, onConfirm, onCancel }} />);
    const action = screen.getByRole("button", { name });
    await waitFor(() => expect(action).toHaveFocus());
    fireEvent.click(action);
    expect(onConfirm).toHaveBeenCalledTimes(Number(name === "Confirm"));
    expect(onCancel).toHaveBeenCalledTimes(Number(name === "Cancel"));
  });
});

describe("calendar draft contract", () => {
  it("keeps invalid leap days local until corrected or explicitly cleared", () => {
    const change = vi.fn();
    const incomplete = vi.fn();
    render(<DateControl label="Birth date" value="2000-02-29" onChange={change} onIncompleteChange={incomplete} />);
    const input = screen.getByLabelText("Birth date");
    fireEvent.change(input, { target: { value: "2001-02-29" } });
    fireEvent.blur(input);
    expect(change).not.toHaveBeenCalled();
    expect(incomplete).toHaveBeenLastCalledWith(true);
    expect(input).toHaveValue("2001-02-29");
    expect(input).toHaveAccessibleDescription(/valid YYYY-MM-DD/);
    fireEvent.change(input, { target: { value: "2004-02-29" } });
    expect(change).toHaveBeenCalledWith("2004-02-29");
    expect(incomplete).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Clear Birth date" }));
    expect(change).toHaveBeenLastCalledWith("");
    expect(change).toHaveBeenCalledTimes(2);
  });

  it("never sends an intermediate year or invalid minute to board autosave", () => {
    const change = vi.fn();
    render(<DateControl label="Deadline" withTime value="2026-03-21T16:45" onChange={change} onIncompleteChange={vi.fn()} />);
    const input = screen.getByLabelText("Deadline");
    for (const value of ["20-03-21 16:45", "2026-03-21 16:60", ""]) {
      fireEvent.change(input, { target: { value } });
      expect(change).not.toHaveBeenCalled();
    }
    fireEvent.change(input, { target: { value: "20260-03-21 00:01" } });
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith("2026-03-21T00:01");
  });
});
