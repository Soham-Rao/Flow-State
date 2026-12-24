import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

import { FocusTimerAlarmManager } from "@/components/focus/focus-timer-alarm-manager";
import { FocusPage } from "@/pages/focus-page";
import { useAuthStore } from "@/stores/auth-store";

const seedUser = () => {
  useAuthStore.setState({
    user: {
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      role: "member",
      permissions: [],
      username: "tester",
      displayName: "Tester",
      bio: null,
      age: null,
      dateOfBirth: null,
      createdAt: new Date().toISOString()
    },
    status: "authenticated"
  });
};

describe("FocusPage", () => {
  beforeEach(() => {
    seedUser();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(["pause", "reset"])("handles %s before skipping without counting idle time", async action => {
    vi.useFakeTimers();
    render(<MemoryRouter><FocusPage /></MemoryRouter>);
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    click("Start");
    await act(async () => { await vi.advanceTimersByTimeAsync(17000); });
    click(action === "pause" ? "Pause" : "Reset");
    await act(async () => { await vi.advanceTimersByTimeAsync(9000); });
    click("Skip to Break");
    const stored = JSON.parse(localStorage.getItem("flowstate:focus:user-1")!);
    expect(stored.history.map((entry: {durationSeconds:number}) => entry.durationSeconds))
      .toEqual(action === "pause" ? [17] : []);
  });

  it("records partial focus time when skipped", async () => {
    vi.useFakeTimers();
    render(
      <MemoryRouter>
        <FocusTimerAlarmManager />
        <FocusPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Focus minutes"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(42000);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /skip to break/i }));
    });

    const recentSection = screen.getByText("Recent sessions").parentElement as HTMLElement;
    expect(within(recentSection).getAllByText(/focus/i).length).toBe(1);
    expect(within(recentSection).getByText("42s")).toBeInTheDocument();
  });

  it("does not duplicate completed sessions", async () => {
    vi.useFakeTimers();
    render(
      <MemoryRouter>
        <FocusTimerAlarmManager />
        <FocusPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Focus minutes"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });

    const recentSection = screen.getByText("Recent sessions").parentElement as HTMLElement;
    expect(within(recentSection).getAllByText(/focus/i).length).toBe(1);
  });

  it("accounts for a background jump and completes once with two observers", async () => {
    vi.useFakeTimers();
    const storage = vi.spyOn(Storage.prototype,"setItem");
    const key = "flowstate:focus:user-1";
    const read = () => JSON.parse(localStorage.getItem(key)!);
    render(<MemoryRouter><FocusTimerAlarmManager/><FocusTimerAlarmManager/><FocusPage/></MemoryRouter>);
    expect(localStorage.getItem(key)).toBeNull();
    fireEvent.change(screen.getByLabelText("Focus minutes"),{target:{value:"1"}});
    fireEvent.click(screen.getByText("Start"));
    await act(async()=>{await vi.advanceTimersByTimeAsync(11000);});
    fireEvent.click(screen.getByText("Pause"));
    expect(read().remainingSeconds).toBe(49);
    await act(async()=>{await vi.advanceTimersByTimeAsync(5000);});
    fireEvent.click(screen.getByText("Resume"));
    storage.mockClear();
    act(()=>{
      vi.setSystemTime(Date.now()+50000);
      window.dispatchEvent(new Event("resize"));
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    expect(storage.mock.calls.filter(([id])=>id===key)).toHaveLength(1);
    expect(read().history).toHaveLength(1);
    expect(read().history[0].durationSeconds).toBe(60);
    expect(read().mode).toBe("break");
    expect(screen.getAllByText("Dismiss alarm")).toHaveLength(1);
    fireEvent.click(screen.getByText("Dismiss alarm"));
    await act(async()=>{await vi.advanceTimersByTimeAsync(100);});
    fireEvent.click(screen.getByText("Start"));
    act(()=>{vi.setSystemTime(Date.now()+601000);window.dispatchEvent(new Event("focus"));});
    expect(read().history).toHaveLength(2);
    expect(read().mode).toBe("focus");
    storage.mockRestore();
  });
});
