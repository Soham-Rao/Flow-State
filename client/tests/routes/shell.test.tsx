import { BoardMentionsCard, ThreadMentionsCard } from "@/pages/home/home-page.sections";
import { PresenceIndicator } from "@/components/users/presence-indicator";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/app-shell";
import { AppErrorBoundary } from "@/components/layout/app-error-boundary";
import { DueReminderToasts } from "@/components/reminders/due-reminder-toast";
import { UserHoverCard } from "@/components/users/user-hover-card";
import { useAppFeedbackStore } from "@/stores/app-feedback-store";
import { useAuthStore } from "@/stores/auth-store";
import { useSocketStore } from "@/stores/socket-store";
import { useMentionStore } from "@/stores/mentions-store";

vi.mock("@/lib/threads-api", () => ({
  listChannelConversations: async () => [],
  listDmConversations: async () => []
}));

const user = { id: "sam", name: "Sam", displayName: "Sam", username: "sam", email: "sam@example.org" };
const auth = useAuthStore.getState();
const socket = useSocketStore.getState();
const mentions = useMentionStore.getState();

afterEach(() => {
  useAuthStore.setState(auth);
  useSocketStore.setState(socket);
  useMentionStore.setState(mentions);
  useAppFeedbackStore.getState().clearDialog();
  localStorage.clear();
  vi.restoreAllMocks();
});

it("keeps one subscription and the actionable notice through resize and a later error", async () => {
  const connect = vi.fn(), disconnect = vi.fn(), unsubscribe = vi.fn();
  const subscribeThreadEvents = vi.fn(() => unsubscribe);
  useSocketStore.setState({ connect, disconnect, subscribeThreadEvents });
  useAuthStore.setState({ user: { ...user, permissions: ["dm_read"], role: "member" } as typeof auth.user,
    status: "authenticated", refreshCurrentUser: async () => {} });
  useMentionStore.setState({ refresh: async () => {} });
  const { openDialog } = useAppFeedbackStore.getState();
  const onConfirm = vi.fn(() => openDialog({ title: "Next", description: "Done" }));
  const { unmount } = render(<MemoryRouter initialEntries={["/threads?tab=dms"]}><AppShell>Page</AppShell></MemoryRouter>);
  expect(screen.getByText("DMs").closest("a")).toHaveAttribute("aria-current","page");
  expect(screen.queryByText("Channels")).toBeNull();
  act(() => {
    openDialog({title:"Sign in again", description:"Expired", onConfirm});
    window.dispatchEvent(new Event("resize"));
    openDialog({title:"Network",description:"Offline"});
  });
  expect(screen.getByText("Sign in again")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"OK"}));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Next")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"OK"}));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(connect).toHaveBeenCalledTimes(1);
  expect(subscribeThreadEvents).toHaveBeenCalledTimes(1);
  expect(unsubscribe).not.toHaveBeenCalled();
  unmount();
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  expect(disconnect).toHaveBeenCalledTimes(1);
});

it("keeps card deep links and dismisses individual and grouped reminders", () => {
  const items = ["a","b","c"].map(id => ({id, title:id, boardId:"board", boardName:"Work", listName:"Plan",
    priority:"high" as const, dueDate:new Date(0).toISOString(), assignee:user, isAssignedToViewer:true}));
  render(<MemoryRouter><DueReminderToasts nowMs={Date.now()} items={items} currentUserId="sam" surface="board"/></MemoryRouter>);
  expect(screen.getAllByRole("link")[0]).toHaveAttribute("href","/boards/board#card-a");
  fireEvent.click(screen.getAllByText("Dismiss")[0]);
  expect(screen.getAllByRole("link")).toHaveLength(2);
  fireEvent.click(screen.getByText("Dismiss all"));
  expect(screen.queryByRole("region")).toBeNull();
});

it("shows user information by focus or tap and dismisses on Escape", () => {
  render(<UserHoverCard user={user}>Author</UserHoverCard>);
  const author = screen.getByText("Author");
  fireEvent.focus(author);
  expect(screen.getByRole("tooltip")).toHaveTextContent("@sam");
  fireEvent.keyDown(author,{key:"Escape"});
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.click(author);
  expect(screen.getByRole("tooltip")).toBeInTheDocument();
});

it("recovers a failed route with Try Again", () => {
  vi.spyOn(console,"error").mockImplementation(() => {});
  let fail = true;
  function Page() {
    if (fail) throw new Error("fixture");
    return <p>Recovered</p>;
  }
  render(<AppErrorBoundary><Page/></AppErrorBoundary>);
  fail = false;
  fireEvent.click(screen.getByText("Try Again"));
  expect(screen.getByText("Recovered")).toBeInTheDocument();
});

it("selects presence with the keyboard without activating the surrounding DM", async () => {
  const change = vi.fn(), dm = vi.fn();
  render(<div onKeyDown={dm} onClick={dm}><PresenceIndicator status="online" isSelf onSetStatus={change}/></div>);
  fireEvent.keyDown(screen.getByRole("button"), {key:"Enter"});
  const away = await screen.findByRole("menuitemradio",{name:/away/});
  fireEvent.keyDown(away,{key:"Enter"});
  expect(change).toHaveBeenCalledWith("afk");
  expect(dm).not.toHaveBeenCalled();
});

it("retains board comment and thread reply mention targets", () => {
  render(<MemoryRouter>
    <BoardMentionsCard isLoading={false} mentions={[{commentId:"c",boardId:"b",boardName:"Work",listId:null,
      listName:null,cardId:null,cardTitle:null,body:"Hello",createdAt:1}]}/>
    <ThreadMentionsCard isLoading={false} mentions={[{id:"t",mentionType:"reply",conversationType:"channel",
      conversationId:"design",conversationLabel:"Design",messageId:"m",replyId:"r",body:"Hi",createdAt:1}]}/>
  </MemoryRouter>);
  expect(screen.getByRole("link",{name:/Work/})).toHaveAttribute("href","/boards/b#comment-c");
  expect(screen.getByRole("link",{name:/Design/})).toHaveAttribute("href","/threads?tab=channels&channel=design&reply=m&replyMention=r");
});
