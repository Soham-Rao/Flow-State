import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

import { ThreadsPage } from "@/pages/threads-page";

const listDmUsers = vi.fn();
const listDmConversations = vi.fn();
const listChannelConversations = vi.fn();
const createChannel = vi.fn();
const updateChannel = vi.fn();
const leaveChannel = vi.fn();
const deleteChannel = vi.fn();
const listChannelMembers = vi.fn();
const addChannelMembers = vi.fn();
const updateChannelMemberOverrides = vi.fn();
const removeChannelMember = vi.fn();
const getOrCreateDmConversation = vi.fn();
const listThreadMessages = vi.fn();
const listThreadReplies = vi.fn();
const createThreadMessage = vi.fn();
const createThreadReply = vi.fn();
const createThreadMessageAttachments = vi.fn();
const createThreadReplyAttachments = vi.fn();
const createThreadVoiceNote = vi.fn();
const createThreadReplyVoiceNote = vi.fn();
const fetchThreadAttachmentBlob = vi.fn();
const fetchThreadReplyAttachmentBlob = vi.fn();
const fetchThreadVoiceNote = vi.fn();
const fetchThreadReplyVoiceNote = vi.fn();
const toggleThreadMessageReaction = vi.fn();
const toggleThreadReplyReaction = vi.fn();
const listThreadMessageReactionDetails = vi.fn();
const listThreadReplyReactionDetails = vi.fn();
const updateThreadMessage = vi.fn();
const updateThreadReply = vi.fn();
const deleteThreadMessage = vi.fn();
const deleteThreadReply = vi.fn();
const downloadThreadAttachment = vi.fn();
const downloadThreadReplyAttachment = vi.fn();

const getUnreadMentions = vi.fn();
const listUnreadThreadMentions = vi.fn();
const markThreadMessageMentionsSeen = vi.fn();
const markThreadReplyMentionIdsSeen = vi.fn();

vi.mock("@/lib/threads-api", () => ({
  listDmUsers: (...args: unknown[]) => listDmUsers(...args),
  listDmConversations: (...args: unknown[]) => listDmConversations(...args),
  listChannelConversations: (...args: unknown[]) => listChannelConversations(...args),
  createChannel: (...args: unknown[]) => createChannel(...args),
  updateChannel: (...args: unknown[]) => updateChannel(...args),
  leaveChannel: (...args: unknown[]) => leaveChannel(...args),
  deleteChannel: (...args: unknown[]) => deleteChannel(...args),
  listChannelMembers: (...args: unknown[]) => listChannelMembers(...args),
  addChannelMembers: (...args: unknown[]) => addChannelMembers(...args),
  updateChannelMemberOverrides: (...args: unknown[]) => updateChannelMemberOverrides(...args),
  removeChannelMember: (...args: unknown[]) => removeChannelMember(...args),
  getOrCreateDmConversation: (...args: unknown[]) => getOrCreateDmConversation(...args),
  listThreadMessages: (...args: unknown[]) => listThreadMessages(...args),
  listThreadReplies: (...args: unknown[]) => listThreadReplies(...args),
  createThreadMessage: (...args: unknown[]) => createThreadMessage(...args),
  createThreadReply: (...args: unknown[]) => createThreadReply(...args),
  createThreadMessageAttachments: (...args: unknown[]) => createThreadMessageAttachments(...args),
  createThreadReplyAttachments: (...args: unknown[]) => createThreadReplyAttachments(...args),
  createThreadVoiceNote: (...args: unknown[]) => createThreadVoiceNote(...args),
  createThreadReplyVoiceNote: (...args: unknown[]) => createThreadReplyVoiceNote(...args),
  fetchThreadAttachmentBlob: (...args: unknown[]) => fetchThreadAttachmentBlob(...args),
  fetchThreadReplyAttachmentBlob: (...args: unknown[]) => fetchThreadReplyAttachmentBlob(...args),
  fetchThreadVoiceNote: (...args: unknown[]) => fetchThreadVoiceNote(...args),
  fetchThreadReplyVoiceNote: (...args: unknown[]) => fetchThreadReplyVoiceNote(...args),
  toggleThreadMessageReaction: (...args: unknown[]) => toggleThreadMessageReaction(...args),
  toggleThreadReplyReaction: (...args: unknown[]) => toggleThreadReplyReaction(...args),
  listThreadMessageReactionDetails: (...args: unknown[]) => listThreadMessageReactionDetails(...args),
  listThreadReplyReactionDetails: (...args: unknown[]) => listThreadReplyReactionDetails(...args),
  updateThreadMessage: (...args: unknown[]) => updateThreadMessage(...args),
  updateThreadReply: (...args: unknown[]) => updateThreadReply(...args),
  deleteThreadMessage: (...args: unknown[]) => deleteThreadMessage(...args),
  deleteThreadReply: (...args: unknown[]) => deleteThreadReply(...args),
  downloadThreadAttachment: (...args: unknown[]) => downloadThreadAttachment(...args),
  downloadThreadReplyAttachment: (...args: unknown[]) => downloadThreadReplyAttachment(...args)
}));

vi.mock("@/lib/mentions-api", () => ({
  getUnreadMentions: (...args: unknown[]) => getUnreadMentions(...args),
  listUnreadThreadMentions: (...args: unknown[]) => listUnreadThreadMentions(...args),
  markThreadMessageMentionsSeen: (...args: unknown[]) => markThreadMessageMentionsSeen(...args),
  markThreadReplyMentionIdsSeen: (...args: unknown[]) => markThreadReplyMentionIdsSeen(...args),
  markCommentMentionsSeen: vi.fn()
}));

describe("ThreadsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listDmUsers.mockResolvedValue([
      {
        id: "user-1",
        name: "Ada Lovelace",
        displayName: "Ada",
        username: "ada",
        email: "ada@example.com",
        role: "member"
      },
      {
        id: "user-2",
        name: "Grace Hopper",
        displayName: "Grace",
        username: "grace",
        email: "grace@example.com",
        role: "member"
      }
    ]);

    listChannelConversations.mockResolvedValue([]);

    listDmConversations.mockResolvedValue([
      {
        id: "conv-1",
        type: "dm",
        otherUser: {
          id: "user-2",
          name: "Grace Hopper",
          displayName: "Grace",
          username: "grace",
          email: "grace@example.com",
          role: "member"
        },
        lastMessageAt: new Date().toISOString(),
        lastMessagePreview: "Hello",
        unreadMentions: 2
      }
    ]);

    getOrCreateDmConversation.mockResolvedValue({
      id: "conv-1",
      type: "dm",
      otherUser: {
        id: "user-2",
        name: "Grace Hopper",
        displayName: "Grace",
        username: "grace",
        email: "grace@example.com",
        role: "member"
      },
      lastMessageAt: new Date().toISOString(),
      lastMessagePreview: "Hello",
      unreadMentions: 2
    });

    listThreadMessages.mockResolvedValue([
      {
        id: "msg-1",
        conversationId: "conv-1",
        author: {
          id: "user-2",
          name: "Grace Hopper",
          displayName: "Grace",
          username: "grace",
          email: "grace@example.com",
          role: "member"
        },
        body: "Hello Ada",
        isForwarded: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
        reactions: [],
        replyCount: 0,
        attachments: [],
        voiceNote: null
      }
    ]);

    listThreadReplies.mockResolvedValue([]);
    createThreadMessage.mockResolvedValue(null);
    createThreadReply.mockResolvedValue(null);
    getUnreadMentions.mockResolvedValue({ total: 2, threads: 2, comments: 0 });
    listUnreadThreadMentions.mockResolvedValue([
      {
        id: "mention-1",
        mentionType: "message",
        conversationId: "conv-1",
        conversationType: "dm",
        conversationLabel: "Grace",
        messageId: "msg-1",
        replyId: null,
        body: "Hello Ada",
        createdAt: Date.now()
      }
    ]);
    markThreadMessageMentionsSeen.mockResolvedValue(null);
    markThreadReplyMentionIdsSeen.mockResolvedValue(null);
  });

  it("renders dm list and opens a conversation", async () => {
    render(
      <MemoryRouter>
        <ThreadsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Grace")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Grace/i }));

    expect(await screen.findByText("Hello Ada")).toBeInTheDocument();
    await waitFor(() => {
      expect(markThreadMessageMentionsSeen).toHaveBeenCalledWith(["msg-1"]);
    });
  });

  const open = async () => {
    render(<MemoryRouter initialEntries={["/threads?tab=dms&dm=conv-1"]}>
      <Link to="/threads?tab=channels&channel=c2">Switch room</Link>
      <Link to="/threads?tab=dms&dm=conv-1">Return</Link>
      <ThreadsPage/>
    </MemoryRouter>);
    await screen.findByText("Hello Ada");
    return screen.getByPlaceholderText("Write a message...");
  };
  const type = (field:HTMLElement,value:string)=>fireEvent.change(field,{target:{value}});
  const enter = (field:HTMLElement)=>fireEvent.keyDown(field,{key:"Enter"});
  const delivered = async (id:string,body:string) => {
    const [sample] = await listThreadMessages();
    return {...sample,id,body};
  };
  const openReply = async () => {
    fireEvent.click(screen.getByLabelText("Open reply thread"));
    return screen.findByPlaceholderText("Write a reply...");
  };

  it.each(["main","reply"])("protects %s composition, modified Enter and duplicate submissions",async kind=>{
    const main = await open();
    const field=kind==="main"?main:await openReply();
    const send=kind==="main"?createThreadMessage:createThreadReply;
    type(field,"Intended");
    for(const modifier of [{shiftKey:true},{ctrlKey:true},{metaKey:true},{isComposing:true},{keyCode:229}]){
      fireEvent.keyDown(field,{key:"Enter",...modifier});
    }
    expect(send).not.toHaveBeenCalled();
    let finish!: (value:unknown)=>void;
    send.mockReturnValueOnce(new Promise(resolve=>{finish=resolve;}));
    enter(field);
    enter(field);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(kind==="main"?"conv-1":"msg-1",expect.objectContaining({body:"Intended"}),undefined);
    type(field,"Next draft");
    await act(async()=>finish(await delivered("sent","Intended")));
    expect(field).toHaveValue("Next draft");
  });

  it.each(["main","reply"])("retries a rejected %s file without creating a second post",async kind=>{
    const main=await open();
    const field=kind==="main"?main:await openReply();
    const send=kind==="main"?createThreadMessage:createThreadReply;
    const upload=kind==="main"?createThreadMessageAttachments:createThreadReplyAttachments;
    const file=new File(["test"],"sample.txt",{type:"text/plain"});
    const picker=screen.getByLabelText(kind==="main"?"Attach message files":"Attach reply files");
    fireEvent.change(picker,{target:{files:[file]}});
    fireEvent.click(screen.getByLabelText("Remove sample.txt"));
    expect(screen.queryByText("sample.txt")).toBeNull();
    fireEvent.change(picker,{target:{files:[file]}});
    type(field,"With file");
    send.mockRejectedValueOnce(new Error("Upload refused"))
      .mockResolvedValueOnce(await delivered("delivered","With file"));
    enter(field);
    expect(await screen.findByText("Upload refused")).toBeInTheDocument();
    expect(field).toHaveValue("With file");
    enter(field);
    await waitFor(()=>expect(field).toHaveValue(""));
    expect(send).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenLastCalledWith(kind==="main"?"conv-1":"msg-1",expect.objectContaining({body:"With file"}),{files:[file]});
    expect(upload).not.toHaveBeenCalled();
  });

  it("does not copy drafts or a late response into a different channel",async()=>{
    listChannelConversations.mockResolvedValue([{id:"c2",name:"Design",type:"channel",memberCount:1}]);
    listChannelMembers.mockResolvedValue([]);
    const main=await open();
    let finish!: (value:unknown)=>void;
    createThreadMessage.mockReturnValueOnce(new Promise(resolve=>{finish=resolve;}));
    type(main,"Late post");
    enter(main);
    type(main,"DM draft");
    fireEvent.click(screen.getByText("Switch room"));
    await screen.findByPlaceholderText("Search channels");
    const channel=await screen.findByPlaceholderText("Write a message...");
    expect(channel).toHaveValue("");
    type(channel,"Channel draft");
    await act(async()=>finish(await delivered("late","Late post")));
    expect(screen.queryByText("Late post")).toBeNull();
    expect(channel).toHaveValue("Channel draft");
    fireEvent.click(screen.getByText("Return"));
    await screen.findByPlaceholderText("Search teammates");
    expect(await screen.findByPlaceholderText("Write a message...")).toHaveValue("DM draft");
  });
});
