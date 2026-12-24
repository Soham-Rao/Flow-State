import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

import { DueCalendar } from "@/pages/home/due-calendar";
import { HomePage } from "@/pages/home-page";
import { useAuthStore } from "@/stores/auth-store";

const getDashboardSummary = vi.fn();
const deleteAnnouncements = vi.fn();
const createAnnouncement = vi.fn();
const getAnnouncementCapabilities = vi.fn();
const listAnnouncementAudienceOptions = vi.fn();
const markAnnouncementsSeen = vi.fn();
const listInvites = vi.fn();
const createInvite = vi.fn();
const revokeInvite = vi.fn();
const listActivityLogs = vi.fn();

vi.mock("@/lib/dashboard-api", () => ({
  getDashboardSummary: (...args: unknown[]) => getDashboardSummary(...args)
}));

vi.mock("@/lib/announcements-api", () => ({
  deleteAnnouncements: (...args: unknown[]) => deleteAnnouncements(...args),
  createAnnouncement: (...args: unknown[]) => createAnnouncement(...args),
  getAnnouncementCapabilities: (...args: unknown[]) => getAnnouncementCapabilities(...args),
  listAnnouncementAudienceOptions: (...args: unknown[]) => listAnnouncementAudienceOptions(...args),
  markAnnouncementsSeen: (...args: unknown[]) => markAnnouncementsSeen(...args)
}));

vi.mock("@/lib/invites-api", () => ({
  listInvites: (...args: unknown[]) => listInvites(...args),
  createInvite: (...args: unknown[]) => createInvite(...args),
  revokeInvite: (...args: unknown[]) => revokeInvite(...args)
}));

vi.mock("@/lib/activity-api", () => ({
  listActivityLogs: (...args: unknown[]) => listActivityLogs(...args)
}));

describe("HomePage", () => {
  const baseSummary = {
    assignedCards: [],
    createdCards: [],
    dueReminders: [],
    boardMentions: [],
    threadMentions: [],
    announcements: [],
    activityHighlights: [],
    newJoiners: [],
    metrics: {
      weekly: {
        cardsCompleted: 0,
        cardsArchived: 0,
        cardsDeleted: 0,
        newCards: 0,
        newLists: 0,
        newBoards: 0
      },
      monthly: {
        cardsCompleted: 0,
        cardsArchived: 0,
        cardsDeleted: 0,
        newCards: 0,
        newLists: 0,
        newBoards: 0
      }
    }
  };

  beforeEach(() => {
    useAuthStore.setState({
      hydrated: true,
      status: "unauthenticated",
      user: null,
      error: null
    });
    markAnnouncementsSeen.mockResolvedValue({ids:[]});
    getDashboardSummary.mockResolvedValue(baseSummary);
    getAnnouncementCapabilities.mockResolvedValue({ canSend: false });
    listAnnouncementAudienceOptions.mockResolvedValue({ roles: [], users: [] });
    listInvites.mockResolvedValue([]);
    listActivityLogs.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("renders dashboard heading", () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("shows announcements and marks them seen on open", async () => {
    useAuthStore.setState({
      hydrated: true,
      status: "authenticated",
      user: {
        id: "user-1",
        name: "Ada Lovelace",
        email: "ada@example.com",
        role: "admin",
        permissions: [],
        username: "ada",
        displayName: "Ada",
        bio: null,
        age: null,
        dateOfBirth: null,
        createdAt: new Date().toISOString()
      },
      error: null
    });

    getDashboardSummary.mockResolvedValue({
      ...baseSummary,
      announcements: [
        {
          id: "announcement-1",
          subject: "System update",
          body: "We shipped the new dashboard.",
          createdAt: Date.now(),
          author: {
            id: "user-1",
            name: "Ada Lovelace",
            displayName: "Ada",
            email: "ada@example.com"
          }
        }
      ]
    });
    getAnnouncementCapabilities.mockResolvedValue({ canSend: true });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(await screen.findByText("System update")).toBeInTheDocument();

    fireEvent.scroll(screen.getByText("System update"));
    expect(markAnnouncementsSeen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("System update"));

    expect(await screen.findByText(/From Ada/)).toBeInTheDocument();
    await waitFor(() => {
      expect(markAnnouncementsSeen).toHaveBeenCalledWith(["announcement-1"]);
    });
    fireEvent.click(screen.getByRole("button",{name:"Close"}));
    fireEvent.click(screen.getByText("System update"));
    fireEvent.click(screen.getByRole("button",{name:"Close"}));
    expect(markAnnouncementsSeen).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button",{name:"Delete"}));
    await waitFor(()=>expect(screen.queryByText("System update")).toBeNull());
    expect(deleteAnnouncements).toHaveBeenCalledWith(["announcement-1"]);
  });

  it("shows role alongside usernames in the audience list", async () => {
    useAuthStore.setState({
      hydrated: true,
      status: "authenticated",
      user: {
        id: "user-2",
        name: "Grace Hopper",
        email: "grace@example.com",
        role: "admin",
        permissions: [],
        username: "grace",
        displayName: "Grace",
        bio: null,
        age: null,
        dateOfBirth: null,
        createdAt: new Date().toISOString()
      },
      error: null
    });

    markAnnouncementsSeen.mockResolvedValue({ids:[]});
    getDashboardSummary.mockResolvedValue(baseSummary);
    getAnnouncementCapabilities.mockResolvedValue({ canSend: true });
    listAnnouncementAudienceOptions.mockResolvedValue({
      roles: [
        { id: "role-1", name: "Admin", color: "#ef4444" }
      ],
      users: [
        {
          id: "user-1",
          name: "Ada Lovelace",
          displayName: "Ada",
          username: "ada",
          email: "ada@example.com",
          role: "admin"
        }
      ]
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole("button", { name: "New announcement" }));

    const audienceEntries = await screen.findAllByText("@ada • admin");
    expect(audienceEntries.length).toBeGreaterThan(0);
    fireEvent.click(screen.getByLabelText(/Send to everyone/));
    fireEvent.click(screen.getAllByLabelText("Admin")[0]);
    fireEvent.change(screen.getByLabelText("Subject"),{target:{value:"Release"}});
    fireEvent.change(screen.getByLabelText("Body"),{target:{value:"Ready"}});
    fireEvent.click(screen.getByText("Send announcement"));
    await waitFor(()=>expect(createAnnouncement).toHaveBeenCalledWith({
      subject:"Release",body:"Ready",audience:{sendToAll:false,includeRoleIds:["role-1"],excludeRoleIds:[],includeUserIds:[],excludeUserIds:[]}
    }));
    expect(createAnnouncement).toHaveBeenCalledTimes(1);
  });

  it("deduplicates due work, clamps at leap day and retains a selection on refresh",()=>{
    const now = new Date(2024,0,31,12).getTime();
    const card = {id:"a",title:"Brief",priority:"low" as const,boardId:"b",boardName:"Studio",listName:"Todo",
      listId:"l",createdAt:"",dueDate:new Date(2024,1,29,14).toISOString()};
    const view = (title: string) => <MemoryRouter><DueCalendar now={now} cards={[card,{...card,title}]}/></MemoryRouter>;
    const {rerender} = render(view("Brief"));
    expect(screen.getByText("No cards due.")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Next month"));
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText("Brief")).toHaveAttribute("href","/boards/b#card-a");
    rerender(view("Changed"));
    expect(screen.getByText("Changed")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Previous month"));
    expect(screen.getByText("No cards due.")).toBeInTheDocument();
  });

  it("retains loaded data on a failed poll, retries and creates an invitation", async()=>{
    useAuthStore.setState({user:{id:"user-1",email:"admin@example.org",role:"admin",permissions:[],name:"Admin",username:null,displayName:null,bio:null,age:null,dateOfBirth:null,createdAt:new Date().toISOString()}});
    getDashboardSummary.mockResolvedValue({...baseSummary, assignedCards:[{id:"x",title:"Keep me",boardId:"b",priority:"low"}]});
    createInvite.mockResolvedValue({inviteUrl:"https://fixture.invalid/join"});
    vi.useFakeTimers();
    await act(async()=>{render(<MemoryRouter><HomePage/></MemoryRouter>);});
    const list = screen.getByText("Keep me").closest("a")!.parentElement!;
    list.scrollTop = 21;
    getDashboardSummary.mockRejectedValueOnce(new Error("Unavailable"));
    await act(async()=>{await vi.advanceTimersByTimeAsync(7000);});
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByText("Keep me")).toBeInTheDocument();
    await act(async()=>{fireEvent.click(screen.getByText("Retry"));});
    expect(screen.queryByText("Unavailable")).toBeNull();
    expect(screen.getByText("Keep me").closest("a")!.parentElement).toBe(list);
    expect(list.scrollTop).toBe(21);
    const email = screen.getByLabelText("Invitation email");
    fireEvent.change(email,{target:{value:"broken"}});
    fireEvent.click(screen.getByText("Create invite"));
    expect(createInvite).not.toHaveBeenCalled();
    fireEvent.change(email,{target:{value:"sam@example.org"}});
    await act(async()=>{fireEvent.click(screen.getByText("Create invite"));});
    expect(createInvite).toHaveBeenCalledWith({email:"sam@example.org"});
    listInvites.mockResolvedValue([{id:"inv",status:"pending",email:"sam@example.org",expiresAt:"2026-12-31",inviteUrl:"https://fixture.invalid/join"}]);
    await act(async()=>{fireEvent.click(screen.getByText("View invite status"));});
    await act(async()=>{fireEvent.click(screen.getByText("Revoke"));});
    expect(revokeInvite).toHaveBeenCalledWith("inv");
  });
});
