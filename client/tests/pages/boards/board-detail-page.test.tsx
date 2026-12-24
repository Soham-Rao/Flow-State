import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BoardDetailPage } from "@/pages/boards/board-detail-page";
import type { BoardCard, BoardComment, BoardDetail, BoardLabel, BoardList, BoardMember } from "@/types/board";
import * as boardsApi from "@/lib/boards-api";

vi.mock("@/lib/boards-api", () => ({
  getBoardById: vi.fn(),
  createList: vi.fn(),
  deleteAttachment: vi.fn(),
  deleteBoard: vi.fn(),
  deleteList: vi.fn(),
  downloadAttachment: vi.fn(),
  reorderLists: vi.fn(),
  updateBoard: vi.fn(),
  updateList: vi.fn(),
  createAttachments: vi.fn(),
  createCard: vi.fn(),
  updateCard: vi.fn(),
  deleteCard: vi.fn(),
  moveCard: vi.fn(),
  createChecklist: vi.fn(),
  updateChecklist: vi.fn(),
  deleteChecklist: vi.fn(),
  createChecklistItem: vi.fn(),
  updateChecklistItem: vi.fn(),
  deleteChecklistItem: vi.fn(),
  createLabel: vi.fn(),
  updateLabel: vi.fn(),
  deleteLabel: vi.fn(),
  assignLabelToCard: vi.fn(),
  removeLabelFromCard: vi.fn(),
  assignMemberToCard: vi.fn(),
  removeMemberFromCard: vi.fn(),
  createBoardComment: vi.fn(),
  createListComment: vi.fn(),
  createCardComment: vi.fn(),
  toggleCommentReaction: vi.fn(),
  deleteComment: vi.fn(),
  getArchivedLists: vi.fn(),
  archiveBoard: vi.fn(),
  archiveList: vi.fn(),
  archiveCard: vi.fn(),
  restoreBoard: vi.fn(),
  restoreList: vi.fn(),
  restoreCard: vi.fn(),
  getWorkspaceUsers: vi.fn(),
  getBoardMembersWithOverrides: vi.fn(),
  addBoardMembers: vi.fn(),
  updateBoardMemberOverrides: vi.fn(),
  removeBoardMember: vi.fn()
}));

const getBoardByIdMock = vi.mocked(boardsApi.getBoardById);
const createListMock = vi.mocked(boardsApi.createList);
const deleteBoardMock = vi.mocked(boardsApi.deleteBoard);
const deleteListMock = vi.mocked(boardsApi.deleteList);
const reorderListsMock = vi.mocked(boardsApi.reorderLists);
const updateBoardMock = vi.mocked(boardsApi.updateBoard);
const updateListMock = vi.mocked(boardsApi.updateList);
const createCardMock = vi.mocked(boardsApi.createCard);
const updateCardMock = vi.mocked(boardsApi.updateCard);
const deleteCardMock = vi.mocked(boardsApi.deleteCard);
const moveCardMock = vi.mocked(boardsApi.moveCard);
const createChecklistMock = vi.mocked(boardsApi.createChecklist);
const updateChecklistMock = vi.mocked(boardsApi.updateChecklist);
const deleteChecklistMock = vi.mocked(boardsApi.deleteChecklist);
const createChecklistItemMock = vi.mocked(boardsApi.createChecklistItem);
const updateChecklistItemMock = vi.mocked(boardsApi.updateChecklistItem);
const deleteChecklistItemMock = vi.mocked(boardsApi.deleteChecklistItem);
const deleteLabelMock = vi.mocked(boardsApi.deleteLabel);
const createBoardCommentMock = vi.mocked(boardsApi.createBoardComment);
const createListCommentMock = vi.mocked(boardsApi.createListComment);
const createCardCommentMock = vi.mocked(boardsApi.createCardComment);
const toggleCommentReactionMock = vi.mocked(boardsApi.toggleCommentReaction);
const deleteCommentMock = vi.mocked(boardsApi.deleteComment);
const getArchivedListsMock = vi.mocked(boardsApi.getArchivedLists);
const archiveBoardMock = vi.mocked(boardsApi.archiveBoard);
const archiveListMock = vi.mocked(boardsApi.archiveList);
const archiveCardMock = vi.mocked(boardsApi.archiveCard);
const restoreBoardMock = vi.mocked(boardsApi.restoreBoard);
const restoreListMock = vi.mocked(boardsApi.restoreList);
const restoreCardMock = vi.mocked(boardsApi.restoreCard);
const getWorkspaceUsersMock = vi.mocked(boardsApi.getWorkspaceUsers);
const getBoardMembersWithOverridesMock = vi.mocked(boardsApi.getBoardMembersWithOverrides);

const baseAuthor: BoardMember = {
  id: "user-1",
  name: "Jane Doe",
  displayName: "Jane Doe",
  username: "jane",
  email: "jane@example.com",
  role: "admin",
  bio: null,
  createdAt: "2026-03-12T10:00:00.000Z"
};

const makeComment = (overrides: Partial<BoardComment>): BoardComment => ({
  id: "comment-1",
  boardId: "board-1",
  listId: null,
  cardId: null,
  author: baseAuthor,
  body: "Comment body",
  createdAt: "2026-03-12T10:00:00.000Z",
  updatedAt: "2026-03-12T10:00:00.000Z",
  reactions: [],
  mentions: [],
  ...overrides
});

const baseCard: BoardCard = {
  id: "card-1",
  listId: "list-1",
  title: "Initial card",
  description: "",
  priority: "medium",
  coverColor: "none",
  dueDate: "2026-03-20T10:00:00.000Z",
  position: 0,
  createdBy: "user-1",
  archivedAt: null,
  doneEnteredAt: null,
  createdAt: "2026-03-12T10:00:00.000Z",
  updatedAt: "2026-03-12T10:00:00.000Z",
  checklists: [],
  attachments: [],
  labels: [],
  assignees: [baseAuthor],
  comments: []
};

const listOne: BoardList = {
  id: "list-1",
  boardId: "board-1",
  name: "To Do",
  position: 0,
  isDoneList: false,
  archivedAt: null,
  createdAt: "2026-03-12T10:00:00.000Z",
  updatedAt: "2026-03-12T10:00:00.000Z",
  cards: [baseCard],
  comments: []
};

const listTwo: BoardList = {
  id: "list-2",
  boardId: "board-1",
  name: "Done",
  position: 1,
  isDoneList: true,
  archivedAt: null,
  createdAt: "2026-03-12T10:00:00.000Z",
  updatedAt: "2026-03-12T10:00:00.000Z",
  cards: [],
  comments: []
};

const baseBoard: BoardDetail = {
  id: "board-1",
  name: "Product Board",
  description: "",
  background: "teal-gradient",
  retentionMode: "card_and_attachments",
  retentionMinutes: 10080,
  archiveRetentionMinutes: 10080,
  archivedAt: null,
  createdBy: "user-1",
  createdAt: "2026-03-12T10:00:00.000Z",
  updatedAt: "2026-03-12T10:00:00.000Z",
  lists: [listOne, listTwo],
  labels: [],
  members: [baseAuthor],
  comments: []
};

const baseLabel: BoardLabel = {
  id: "label-1",
  boardId: "board-1",
  name: "Urgent label",
  color: "red",
  createdAt: "2026-03-12T10:00:00.000Z",
  updatedAt: "2026-03-12T10:00:00.000Z"
};

const baseBoardSummary = {
  id: baseBoard.id,
  name: baseBoard.name,
  description: baseBoard.description,
  background: baseBoard.background,
  retentionMode: baseBoard.retentionMode,
  retentionMinutes: baseBoard.retentionMinutes,
  archiveRetentionMinutes: baseBoard.archiveRetentionMinutes,
  archivedAt: baseBoard.archivedAt,
  createdBy: baseBoard.createdBy,
  createdAt: baseBoard.createdAt,
  updatedAt: baseBoard.updatedAt,
  listCount: baseBoard.lists.length
};

function cloneBoard(): BoardDetail {
  return JSON.parse(JSON.stringify(baseBoard)) as BoardDetail;
}

function renderBoardPage(): void {
  render(
    <MemoryRouter initialEntries={["/boards/board-1"]}>
      <Routes>
        <Route path="/boards/:boardId" element={<BoardDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();

  getBoardByIdMock.mockResolvedValue(cloneBoard());
  getWorkspaceUsersMock.mockResolvedValue([{
    id: baseAuthor.id,
    name: baseAuthor.name,
    displayName: baseAuthor.displayName,
    username: baseAuthor.username ?? "jane",
    email: baseAuthor.email
  }]);
  getBoardMembersWithOverridesMock.mockResolvedValue([{
    user: {
      id: baseAuthor.id,
      name: baseAuthor.name,
      displayName: baseAuthor.displayName,
      username: baseAuthor.username ?? "jane",
      email: baseAuthor.email,
      role: baseAuthor.role
    },
    overrides: [],
    effectivePermissions: {}
  }]);

  createListMock.mockResolvedValue({
    id: "list-3",
    boardId: "board-1",
    name: "New List",
    position: 2,
    isDoneList: false,
    archivedAt: null,
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z",
    cards: [],
    comments: []
  });

  deleteBoardMock.mockResolvedValue({ message: "Board deleted" });
  deleteListMock.mockResolvedValue({ message: "List deleted" });
  reorderListsMock.mockResolvedValue([listOne, listTwo]);
  updateBoardMock.mockResolvedValue(cloneBoard());
  updateListMock.mockResolvedValue({
    ...listOne,
    cards: [],
    comments: []
  });
  createCardMock.mockResolvedValue({
    ...baseCard,
    id: "card-2",
    title: "Created card",
    position: 1
  });
  updateCardMock.mockResolvedValue(baseCard);
  deleteCardMock.mockResolvedValue({ message: "Card deleted" });
  createChecklistMock.mockResolvedValue({
    id: "checklist-1",
    cardId: baseCard.id,
    title: "Checklist",
    position: 0,
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z",
    items: []
  });
  updateChecklistMock.mockResolvedValue({
    id: "checklist-1",
    cardId: baseCard.id,
    title: "Checklist",
    position: 0,
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z",
    items: []
  });
  deleteChecklistMock.mockResolvedValue({ message: "Checklist deleted" });
  createChecklistItemMock.mockResolvedValue({
    id: "item-1",
    checklistId: "checklist-1",
    title: "Checklist item",
    isDone: false,
    position: 0,
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z"
  });
  updateChecklistItemMock.mockResolvedValue({
    id: "item-1",
    checklistId: "checklist-1",
    title: "Checklist item",
    isDone: false,
    position: 0,
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z"
  });
  deleteChecklistItemMock.mockResolvedValue({ message: "Checklist item deleted" });
  deleteLabelMock.mockResolvedValue({ message: "Label deleted" });
  moveCardMock.mockResolvedValue({
    sourceListId: "list-1",
    destinationListId: "list-1",
    sourceCards: [baseCard],
    destinationCards: [baseCard]
  });
  createBoardCommentMock.mockResolvedValue({
    id: "comment-1",
    boardId: baseBoard.id,
    listId: null,
    cardId: null,
    author: { ...baseAuthor },
    body: "Board note",
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z",
    reactions: [],
    mentions: []
  });
  createListCommentMock.mockResolvedValue({
    id: "comment-2",
    boardId: baseBoard.id,
    listId: listOne.id,
    cardId: null,
    author: { ...baseAuthor },
    body: "List note",
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z",
    reactions: [],
    mentions: []
  });
  createCardCommentMock.mockResolvedValue({
    id: "comment-3",
    boardId: baseBoard.id,
    listId: null,
    cardId: baseCard.id,
    author: { ...baseAuthor },
    body: "Card note",
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z",
    reactions: [],
    mentions: []
  });
  toggleCommentReactionMock.mockResolvedValue({
    id: "comment-3",
    boardId: baseBoard.id,
    listId: null,
    cardId: baseCard.id,
    author: { ...baseAuthor },
    body: "Card note",
    createdAt: "2026-03-12T10:00:00.000Z",
    updatedAt: "2026-03-12T10:00:00.000Z",
    reactions: [{ emoji: "👍", count: 1 }],
    mentions: []
  });
  deleteCommentMock.mockResolvedValue({ message: "Comment deleted" });
  getArchivedListsMock.mockResolvedValue([]);
  archiveBoardMock.mockResolvedValue(baseBoardSummary);
  archiveListMock.mockResolvedValue({ message: "List archived" });
  archiveCardMock.mockResolvedValue(baseCard);
  restoreBoardMock.mockResolvedValue(baseBoardSummary);
  restoreListMock.mockResolvedValue(baseBoard);
  restoreCardMock.mockResolvedValue(baseCard);
});

describe("BoardDetailPage cards", () => {
  it("creates a card in a list", async () => {
    createCardMock.mockResolvedValue({
      ...baseCard,
      id: "card-2",
      title: "New card from form",
      position: 1
    });

    renderBoardPage();

    await waitFor(() => {
      expect(getBoardByIdMock).toHaveBeenCalledWith("board-1");
    });

    const list = await screen.findByTestId("list-list-1");
    const listScope = within(list);

    fireEvent.click(listScope.getByText("Add card"));
    fireEvent.change(listScope.getByPlaceholderText("New card title"), {
      target: { value: "New card from form" }
    });
    fireEvent.change(listScope.getByLabelText("Card due date"), {
      target: { value: "2026-03-20T10:00" }
    });
    expect(listScope.getByRole("combobox", { name: "Card assignee" }).textContent).toContain("Jane Doe");
    fireEvent.click(listScope.getByRole("button", { name: "Add Card" }));

    await waitFor(() => {
      expect(createCardMock).toHaveBeenCalledWith("list-1", expect.objectContaining({
        title: "New card from form",
        dueDate: expect.any(String),
        assigneeIds: ["user-1"]
      }));
    });

    expect(await screen.findByText("New card from form")).toBeInTheDocument();
  });

  it("opens card modal and saves card updates", async () => {
    updateCardMock.mockResolvedValue({
      ...baseCard,
      title: "Updated card title",
      updatedAt: "2026-03-12T10:05:00.000Z"
    });

    renderBoardPage();

    const existingCard = await screen.findByText("Initial card");
    fireEvent.click(existingCard);

    expect(await screen.findByText("Edit Card")).toBeInTheDocument();

    vi.useFakeTimers();

    fireEvent.change(screen.getByPlaceholderText("Card title"), {
      target: { value: "Updated card title" }
    });

    await vi.advanceTimersByTimeAsync(2100);

    expect(updateCardMock).toHaveBeenCalledWith(
      "card-1",
      expect.objectContaining({
        title: "Updated card title"
      })
    );

    vi.useRealTimers();

    expect(await screen.findByText("Updated card title")).toBeInTheDocument();
  });

  it("creates a checklist from the card modal", async () => {
    createChecklistMock.mockResolvedValue({
      id: "checklist-1",
      cardId: baseCard.id,
      title: "Launch checklist",
      position: 0,
      createdAt: "2026-03-12T10:00:00.000Z",
      updatedAt: "2026-03-12T10:00:00.000Z",
      items: []
    });

    renderBoardPage();

    fireEvent.click(await screen.findByText("Initial card"));

    const input = await screen.findByPlaceholderText("New checklist title");
    fireEvent.change(input, { target: { value: "Launch checklist" } });
    fireEvent.click(screen.getByRole("button", { name: "Add checklist" }));

    await waitFor(() => {
      expect(createChecklistMock).toHaveBeenCalledWith("card-1", { title: "Launch checklist" });
    });

    expect(await screen.findByDisplayValue("Launch checklist")).toBeInTheDocument();
  });

  it("deletes a card after confirmation", async () => {
    renderBoardPage();

    fireEvent.click(await screen.findByText("Initial card"));
    fireEvent.click(await screen.findByRole("button", { name: "Delete card" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(deleteCardMock).toHaveBeenCalledWith("card-1");
    });

    await waitFor(() => {
      expect(screen.queryByText("Initial card")).not.toBeInTheDocument();
    });
  });
});

describe("BoardDetailPage labels", () => {
  it("deletes a board label after confirmation", async () => {
    const boardWithLabel = cloneBoard();
    boardWithLabel.labels = [baseLabel];
    boardWithLabel.lists[0].cards[0].labels = [baseLabel];
    getBoardByIdMock.mockResolvedValue(boardWithLabel);

    renderBoardPage();

    fireEvent.click(await screen.findByRole("button", { name: "Show" }));
    expect(await screen.findByDisplayValue("Urgent label")).toBeInTheDocument();

    fireEvent.click(screen.getByTitle("Delete label"));
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(deleteLabelMock).toHaveBeenCalledWith("label-1");
    });

    await waitFor(() => {
      expect(screen.queryByDisplayValue("Urgent label")).not.toBeInTheDocument();
    });
  });
});


describe("BoardDetailPage comments and archive", () => {
  it("creates a board note", async () => {
    renderBoardPage();

    const input = await screen.findByPlaceholderText("Add a board note");
    fireEvent.change(input, { target: { value: "Board note" } });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));

    await waitFor(() => {
      expect(createBoardCommentMock).toHaveBeenCalledWith("board-1", {
        body: "Board note",
        mentions: []
      });
    });
  });

  it("expands list comments", async () => {
    const boardWithComments = cloneBoard();
    boardWithComments.lists[0].comments = [
      makeComment({ id: "comment-1", boardId: boardWithComments.id, listId: boardWithComments.lists[0].id, body: "First list note" }),
      makeComment({ id: "comment-2", boardId: boardWithComments.id, listId: boardWithComments.lists[0].id, body: "Second list note" }),
      makeComment({ id: "comment-3", boardId: boardWithComments.id, listId: boardWithComments.lists[0].id, body: "Third list note" })
    ];
    getBoardByIdMock.mockResolvedValue(boardWithComments);

    renderBoardPage();

    const list = await screen.findByTestId("list-list-1");
    const listScope = within(list);

    expect(listScope.queryByText("Third list note")).not.toBeInTheDocument();
    fireEvent.click(listScope.getByRole("button", { name: /show all/i }));

    expect(await listScope.findByText("Third list note")).toBeInTheDocument();

    fireEvent.click(listScope.getByRole("button", { name: /show less/i }));
    expect(listScope.queryByText("Third list note")).not.toBeInTheDocument();
  });

  it("opens archived lists modal", async () => {
    renderBoardPage();

    fireEvent.click(await screen.findByRole("button", { name: "Archived lists" }));

    expect(await screen.findByRole("heading", { name: "Archived lists" })).toBeInTheDocument();
    expect(getArchivedListsMock).toHaveBeenCalledWith("board-1");
  });
});

describe("board editing boundaries", () => {
  afterEach(() => { vi.useRealTimers(); });
  const advance = (ms = 750) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  const change = (field: HTMLElement, value: string) => fireEvent.change(field, {target:{value}});

  it("retains a pending edit across close and reopen without patching unrelated fields",async()=>{
    renderBoardPage();
    const original = await screen.findByText("Initial card");
    fireEvent.click(original);
    vi.useFakeTimers();
    change(screen.getByPlaceholderText("Card title"), "Final");
    fireEvent.click(screen.getByText("Close"));
    fireEvent.click(original);
    expect(screen.getByPlaceholderText("Card title")).toHaveValue("Final");
    await advance(749);
    expect(updateCardMock).not.toHaveBeenCalled();
    await advance(1);
    expect(updateCardMock).toHaveBeenCalledWith("card-1",{title:"Final"});
  });

  it("keeps typing during a slow save and sends the last revision after it settles",async()=>{
    let resolve!: (value: BoardCard)=>void;
    updateCardMock.mockReturnValueOnce(new Promise(done=>{resolve=done;}));
    renderBoardPage();
    fireEvent.click(await screen.findByText("Initial card"));
    vi.useFakeTimers();
    const input = screen.getByPlaceholderText("Card title");
    change(input,"First");
    await advance();
    change(input,"Latest");
    await advance();
    expect(updateCardMock).toHaveBeenCalledTimes(1);
    updateCardMock.mockResolvedValueOnce({...baseCard,title:"Latest"});
    await act(async()=>resolve({...baseCard,title:"First"}));
    expect(input).toHaveValue("Latest");
    expect(updateCardMock).toHaveBeenLastCalledWith("card-1",{title:"Latest"});
  });

  it("keeps a failed draft visible and never claims it was saved",async()=>{
    updateCardMock.mockRejectedValueOnce(new Error("Refused"));
    renderBoardPage();
    fireEvent.click(await screen.findByText("Initial card"));
    vi.useFakeTimers();
    change(screen.getByPlaceholderText("Card title"),"Retry me");
    await advance();
    expect(screen.getByText("Unsaved")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Close"));
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByPlaceholderText("Card title")).toHaveValue("Retry me");
  });

  it("serializes the same local deadline in quick-add and the editor",async()=>{
    renderBoardPage();
    const list=within(await screen.findByTestId("list-list-1"));
    fireEvent.click(list.getByText("Add card"));
    change(list.getByPlaceholderText("New card title"),"Due");
    change(list.getByLabelText("Card due date"),"2028-02-29 09:45");
    fireEvent.click(list.getByRole("button",{name:"Add Card"}));
    await waitFor(()=>expect(createCardMock).toHaveBeenCalled());
    fireEvent.click(list.getByText("Initial card"));
    vi.useFakeTimers();
    change(screen.getByLabelText("Due date"),"2028-02-29 09:45");
    await advance();
    expect(updateCardMock).toHaveBeenCalledWith("card-1",{dueDate:createCardMock.mock.calls[0][1].dueDate});
    fireEvent.click(screen.getByLabelText("Clear Due date"));
    await advance();
    expect(updateCardMock).toHaveBeenLastCalledWith("card-1",{dueDate:null});
  });

  it("saves a list loaded from the server on Enter",async()=>{
    renderBoardPage();
    const list=within(await screen.findByTestId("list-list-1"));
    fireEvent.click(list.getByTitle("Edit list name"));
    const field=list.getByLabelText("Edit list name");
    change(field,"In review");
    fireEvent.keyDown(field,{key:"Enter"});
    await waitFor(()=>expect(updateListMock).toHaveBeenCalledWith("list-1",{name:"In review"}));
  });

  it("keeps a late rejection on the original card when another editor is open",async()=>{
    const board=cloneBoard();
    board.lists[0].cards.push({...baseCard,id:"second",title:"Second card",position:1});
    getBoardByIdMock.mockResolvedValue(board);
    let reject!: (reason:Error)=>void;
    updateCardMock.mockReturnValueOnce(new Promise((_,fail)=>{reject=fail;}));
    renderBoardPage();
    fireEvent.click(await screen.findByText("Initial card"));
    vi.useFakeTimers();
    change(screen.getByPlaceholderText("Card title"),"First draft");
    await advance();
    fireEvent.click(screen.getByText("Close"));
    fireEvent.click(screen.getByText("Second card"));
    await act(async()=>reject(new Error("Refused")));
    expect(screen.getByPlaceholderText("Card title")).toHaveValue("Second card");
    expect(screen.queryByText("Unsaved")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Close"));
    fireEvent.click(screen.getByText("Initial card"));
    expect(screen.getByPlaceholderText("Card title")).toHaveValue("First draft");
    expect(screen.getByText("Unsaved")).toBeInTheDocument();
  });

  it("isolates board timers across a route change",async()=>{
    const board=cloneBoard();
    board.labels=[baseLabel];
    getBoardByIdMock.mockImplementation(async id => id === "second" ? {...board,id,name:"Other board"} : board);
    render(<MemoryRouter initialEntries={["/boards/board-1"]}>
      <Link to="/boards/second">Switch</Link>
      <Routes><Route path="/boards/:boardId" element={<BoardDetailPage/>}/></Routes>
    </MemoryRouter>);
    fireEvent.click(await screen.findByText("Show"));
    vi.useFakeTimers();
    change(screen.getByDisplayValue("Urgent label"),"Pending");
    change(screen.getByLabelText("Board name"),"Pending rename");
    fireEvent.click(screen.getByText("Switch"));
    await advance(1500);
    expect(getBoardByIdMock).toHaveBeenCalledWith("second");
    expect(screen.getByText("Other board")).toBeInTheDocument();
    expect(boardsApi.updateLabel).not.toHaveBeenCalled();
    expect(updateBoardMock).not.toHaveBeenCalled();
  });

  it("serializes board revisions without overwriting the newer name",async()=>{
    let resolve!: (value:BoardDetail)=>void;
    updateBoardMock.mockReturnValueOnce(new Promise(done=>{resolve=done;}));
    renderBoardPage();
    fireEvent.click(await screen.findByText("Show"));
    vi.useFakeTimers();
    const name=screen.getByLabelText("Board name");
    change(name,"First");
    await advance();
    change(name,"Latest");
    await advance();
    expect(updateBoardMock).toHaveBeenCalledTimes(1);
    await act(async()=>resolve({...baseBoard,name:"First"}));
    expect(name).toHaveValue("Latest");
    expect(updateBoardMock).toHaveBeenLastCalledWith("board-1",{name:"Latest"});
  });

  it("does not restore an earlier label revision after a late response",async()=>{
    const board=cloneBoard();
    board.labels=[baseLabel];
    getBoardByIdMock.mockResolvedValue(board);
    const update=vi.mocked(boardsApi.updateLabel);
    let resolve!: (value:BoardLabel)=>void;
    update.mockReturnValueOnce(new Promise(done=>{resolve=done;}));
    update.mockResolvedValueOnce({...baseLabel,name:"Latest"});
    renderBoardPage();
    fireEvent.click(await screen.findByText("Show"));
    vi.useFakeTimers();
    const field=screen.getByDisplayValue("Urgent label");
    change(field,"First");
    await advance();
    change(field,"Latest");
    await act(async()=>resolve({...baseLabel,name:"First"}));
    expect(field).toHaveValue("Latest");
    await advance();
    expect(update).toHaveBeenLastCalledWith("label-1",expect.objectContaining({name:"Latest"}));
  });

  it("does not submit a pending label rename after confirmed deletion",async()=>{
    const board=cloneBoard();
    board.labels=[baseLabel];
    getBoardByIdMock.mockResolvedValue(board);
    renderBoardPage();
    fireEvent.click(await screen.findByText("Show"));
    vi.useFakeTimers();
    change(screen.getByDisplayValue("Urgent label"),"Pending");
    fireEvent.click(screen.getByTitle("Delete label"));
    fireEvent.click(screen.getByRole("button",{name:"Delete"}));
    await advance();
    expect(deleteLabelMock).toHaveBeenCalledWith("label-1");
    expect(boardsApi.updateLabel).not.toHaveBeenCalled();
  });

  it("debounces separately per label and cancels outstanding timers on unmount",async()=>{
    const board=cloneBoard();
    board.labels=[baseLabel,{...baseLabel,id:"other",name:"Planning"}];
    getBoardByIdMock.mockResolvedValue(board);
    const update=vi.mocked(boardsApi.updateLabel);
    update.mockImplementation(async(id,input)=>({...baseLabel,id,...input}));
    const view=render(<MemoryRouter initialEntries={["/boards/board-1"]}><Routes>
      <Route path="/boards/:boardId" element={<BoardDetailPage/>}/>
    </Routes></MemoryRouter>);
    fireEvent.click(await screen.findByText("Show"));
    vi.useFakeTimers();
    const a=screen.getByDisplayValue("Urgent label");
    change(a,"Earlier");
    change(screen.getByDisplayValue("Planning"),"Schedule");
    change(a,"Final");
    await advance();
    expect(update).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledWith("label-1",expect.objectContaining({name:"Final"}));
    expect(update).toHaveBeenCalledWith("other",expect.objectContaining({name:"Schedule"}));
    change(a,"Cancelled");
    change(screen.getByLabelText("Board name"),"Cancelled board");
    view.unmount();
    await advance();
    expect(update).toHaveBeenCalledTimes(2);
    expect(updateBoardMock).not.toHaveBeenCalled();
  });
});
