import { delivered, useDraftField } from "./threads-page.drafts";
import { useEffect, useRef, useState } from "react";

import { extractMentionIds } from "@/lib/mentions";
import { resolveAudioDuration } from "./threads-page.utils";
import {
  createThreadMessage,
  createThreadReply,
  getOrCreateDmConversation,

  listThreadMessageReactionDetails,
  listThreadReplyReactionDetails,
  listThreadReplies,
  toggleThreadMessageReaction,
  toggleThreadReplyReaction,
  updateThreadMessage,
  updateThreadReply,
  deleteThreadMessage,
  deleteThreadReply
} from "@/lib/threads-api";
import type { BoardMember } from "@/types/board";
import type { ChannelConversationSummary, DmConversationSummary, ThreadMessageSummary, ThreadReplySummary, ThreadUserSummary, ThreadReactionDetail } from "@/types/threads";
type ThreadConversationSummary = DmConversationSummary | ChannelConversationSummary;
type RefreshConversationsResult = { nextDm: DmConversationSummary[]; nextChannels: ChannelConversationSummary[] };

const REPLY_PAGE_SIZE = 30;
const MAX_REPLIES_IN_MEMORY = 200;
const REPLY_TOP_FETCH_THRESHOLD = 140;
const REPLY_BOTTOM_SCROLL_THRESHOLD = 140;
const THREAD_MESSAGE_CHARACTER_LIMIT = 5000;

function getThreadLengthError(length: number): string {
  return `Messages can be up to 5,000 characters. This draft is ${length - THREAD_MESSAGE_CHARACTER_LIMIT} characters over the limit.`;
}

const CompressionStreamImpl = "CompressionStream" in globalThis ? globalThis.CompressionStream : undefined;
const DecompressionStreamImpl = "DecompressionStream" in globalThis ? globalThis.DecompressionStream : undefined;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

type CompressedReplyPage =
  | { kind: "gzip"; data: Uint8Array<ArrayBuffer>; count: number }
  | { kind: "json"; data: string; count: number };

async function compressReplies(replies: ThreadReplySummary[]): Promise<CompressedReplyPage> {
  const payload = JSON.stringify(replies);
  if (!CompressionStreamImpl) {
    return { kind: "json", data: payload, count: replies.length };
  }
  const stream = new CompressionStreamImpl("gzip");
  const writer = stream.writable.getWriter();
  await writer.write(textEncoder.encode(payload));
  await writer.close();
  const buffer = await new Response(stream.readable).arrayBuffer();
  return { kind: "gzip", data: new Uint8Array(buffer), count: replies.length };
}

async function decompressReplies(page: CompressedReplyPage): Promise<ThreadReplySummary[]> {
  if (page.kind === "json") {
    return JSON.parse(page.data) as ThreadReplySummary[];
  }
  if (!DecompressionStreamImpl) {
    return [];
  }
  const stream = new DecompressionStreamImpl("gzip");
  const writer = stream.writable.getWriter();
  await writer.write(page.data);
  await writer.close();
  const buffer = await new Response(stream.readable).arrayBuffer();
  return JSON.parse(textDecoder.decode(buffer)) as ThreadReplySummary[];
}


function getReplyReactionSignature(reactions: ThreadReplySummary["reactions"] | undefined): string {
  return (reactions ?? [])
    .slice()
    .sort((a, b) => a.emoji.localeCompare(b.emoji))
    .map((reaction) => `${reaction.emoji}:${reaction.count}`)
    .join("|");
}
type ForwardTarget = { body: string | null };

type ThreadActionsParams = {
  activeConversation: ThreadConversationSummary | null;
  userId: string | null | undefined;
  messages: ThreadMessageSummary[];
  setMessages: React.Dispatch<React.SetStateAction<ThreadMessageSummary[]>>;
  setReplySeenCounts: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  refreshConversations: () => Promise<RefreshConversationsResult>;
  mentionMembers: BoardMember[];
  enablePolling: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
};

type ThreadActionsState = {
  messageDraft: string;
  setMessageDraft: React.Dispatch<React.SetStateAction<string>>;
  pendingAttachments: File[];
  handlePickAttachments: () => void;
  handleAttachmentChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleRemoveAttachment: (index: number) => void;
  inlineReplyTarget: ThreadMessageSummary | null;
  setInlineReplyTarget: React.Dispatch<React.SetStateAction<ThreadMessageSummary | null>>;
  replyDraft: string;
  setReplyDraft: React.Dispatch<React.SetStateAction<string>>;
  replyInlineTarget: ThreadReplySummary | null;
  setReplyInlineTarget: React.Dispatch<React.SetStateAction<ThreadReplySummary | null>>;
  replyPendingAttachments: File[];
  replyFileInputRef: React.RefObject<HTMLInputElement>;
  handleReplyPickAttachments: () => void;
  handleReplyAttachmentChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleReplyRemoveAttachment: (index: number) => void;
  replyRecording: boolean;
  replyRecordingStream: MediaStream | null;
  replyRecordingDuration: number;
  startReplyRecording: () => void;
  stopReplyRecording: (action?: "pause" | "resume") => void;
  cancelReplyRecording: () => void;
  editingReplyId: string | null;
  editingReplyDraft: string;
  setEditingReplyDraft: React.Dispatch<React.SetStateAction<string>>;
  editingReplyError: string | null;
  startEditingReply: (reply: ThreadReplySummary) => void;
  cancelEditingReply: () => void;
  handleSaveReplyEdit: (reply: ThreadReplySummary) => Promise<void>;
  replyDeleteConfirm: { reply: ThreadReplySummary; scope: "me" | "all" } | null;
  setReplyDeleteConfirm: React.Dispatch<React.SetStateAction<{ reply: ThreadReplySummary; scope: "me" | "all" } | null>>;
  handleDeleteReply: (reply: ThreadReplySummary, scope: "me" | "all") => Promise<void>;
  replyTarget: ThreadMessageSummary | null;
  replyOpen: boolean;
  replyPreviewExpanded: boolean;
  setReplyPreviewExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  replyAttachmentOpen: boolean;
  setReplyAttachmentOpen: React.Dispatch<React.SetStateAction<boolean>>;
  replies: ThreadReplySummary[];
  replyListRef: React.RefObject<HTMLDivElement>;
  replyLoadingOlder: boolean;
  replyNewCount: number;
  handleReplyScroll: () => void;
  jumpToLatestReply: () => void;
  replyError: string | null;
  refreshReplies: () => Promise<void>;
  forwardTarget: ForwardTarget | null;
  forwardOpen: boolean;
  forwardSearch: string;
  setForwardSearch: React.Dispatch<React.SetStateAction<string>>;
  forwarding: boolean;
  forwardError: string | null;
  editingMessageId: string | null;
  editingDraft: string;
  setEditingDraft: React.Dispatch<React.SetStateAction<string>>;
  editingError: string | null;
  deleteConfirm: { message: ThreadMessageSummary; scope: "me" | "all" } | null;
  setDeleteConfirm: React.Dispatch<React.SetStateAction<{ message: ThreadMessageSummary; scope: "me" | "all" } | null>>;
  sending: boolean;
  sendingReply: boolean;
  sendError: string | null;
  setSendError: React.Dispatch<React.SetStateAction<string | null>>;
  reactionDetailsOpenId: string | null;
  reactionDetailsByMessageId: Record<string, ThreadReactionDetail[]>;
  reactionDetailsLoadingId: string | null;
  reactionDetailsTabByMessageId: Record<string, string>;
  setReactionDetailsTabByMessageId: React.Dispatch<React.SetStateAction<Record<string, string>>>;

  replyReactionDetailsOpenId: string | null;
  replyReactionDetailsByReplyId: Record<string, ThreadReactionDetail[]>;
  replyReactionDetailsLoadingId: string | null;
  replyReactionDetailsTabByReplyId: Record<string, string>;
  setReplyReactionDetailsTabByReplyId: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  openReplyThread: (message: ThreadMessageSummary, mentionId?: string) => Promise<void>;
  closeReplyThread: () => void;
  openInlineReply: (message: ThreadMessageSummary) => void;
  openInlineReplyForReply: (reply: ThreadReplySummary) => void;
  openForwardPicker: (message: ThreadMessageSummary) => void;
  openForwardPickerForReply: (reply: ThreadReplySummary) => void;
  closeForwardPicker: () => void;
  handleForwardToUser: (targetUser: ThreadUserSummary) => Promise<void>;
  handleForwardToChannel: (targetChannel: ChannelConversationSummary) => Promise<void>;
  startEditingMessage: (message: ThreadMessageSummary) => void;
  cancelEditingMessage: () => void;
  handleSaveEdit: (message: ThreadMessageSummary) => Promise<void>;
  handleDeleteMessage: (message: ThreadMessageSummary, scope: "me" | "all") => Promise<void>;
  handleSendMessage: () => Promise<void>;
  handleSendReply: () => Promise<void>;
  handleToggleMessageReaction: (messageId: string, emoji: string) => Promise<void>;
  handleToggleReplyReaction: (replyId: string, emoji: string) => Promise<void>;
  handleToggleReactionDetails: (messageId: string) => Promise<void>;
  handleToggleReplyReactionDetails: (replyId: string) => Promise<void>;
  handleMessageKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
  handleReplyKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
};

export function useThreadActions({
  activeConversation,
  userId,
  messages,
  setMessages,
  setReplySeenCounts,
  refreshConversations,
  mentionMembers,
  enablePolling,
  fileInputRef,
}: ThreadActionsParams): ThreadActionsState {
  const [replyTarget, setReplyTarget] = useState<ThreadMessageSummary | null>(null);
  const room = activeConversation?.id ?? "";
  const parent = replyTarget?.id ?? "";
  const [messageDraft,setMessageDraft] = useDraftField(room,"");
  const [pendingAttachments,setPendingAttachments] = useDraftField<File[]>(room,[]);
  const [inlineReplyTarget,setInlineReplyTarget] = useDraftField<ThreadMessageSummary|null>(room,null);
  const [replyDraft,setReplyDraft] = useDraftField(parent,"");
  const [replyInlineTarget,setReplyInlineTarget] = useDraftField<ThreadReplySummary|null>(parent,null);
  const [replyPendingAttachments,setReplyPendingAttachments] = useDraftField<File[]>(parent,[]);
  const currentRoom = useRef(room);
  const currentParent = useRef(parent);
  const sendingKeys = useRef(new Set<string>());
  useEffect(() => { currentRoom.current = room; }, [room]);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyPreviewExpanded, setReplyPreviewExpanded] = useState(false);
  const replyFileInputRef = useRef<HTMLInputElement | null>(null);
  const [replyAttachmentOpen, setReplyAttachmentOpen] = useState(false);
  const [replyRecording, setReplyRecording] = useState(false);
  const [replyRecordingDuration, setReplyRecordingDuration] = useState(0);
  const replyRecorderRef = useRef<MediaRecorder | null>(null);
  const replyRecorderStreamRef = useRef<MediaStream | null>(null);
  const replyRecorderChunksRef = useRef<Blob[]>([]);
  const replyRecordingTimerRef = useRef<number | null>(null);
  const replyRecordingDurationRef = useRef(0);
  const replyRecordingCanceledRef = useRef(false);
  const [replies, setReplies] = useState<ThreadReplySummary[]>([]);
  const [replyLoadingOlder, setReplyLoadingOlder] = useState(false);
  const [replyHasMore, setReplyHasMore] = useState(true);
  const [replyNewCount, setReplyNewCount] = useState(0);

  const replyListRef = useRef<HTMLDivElement | null>(null);
  const repliesRef = useRef<ThreadReplySummary[]>([]);
  const replyCompressedHistoryRef = useRef<CompressedReplyPage[]>([]);
  const replyUserAtBottomRef = useRef(true);
  const replyPendingScrollRef = useRef(false);
  const replyLastIdRef = useRef<string | null>(null);
  const replyPollingRef = useRef<number | null>(null);

  const [forwardTarget, setForwardTarget] = useState<ForwardTarget | null>(null);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [forwardSearch, setForwardSearch] = useState("");
  const [forwarding, setForwarding] = useState(false);
  const [forwardError, setForwardError] = useState<string | null>(null);
  const [sendingReply,setSendingReply] = useDraftField(parent,false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [editingError, setEditingError] = useState<string | null>(null);
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editingReplyDraft, setEditingReplyDraft] = useState("");
  const [editingReplyError, setEditingReplyError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ message: ThreadMessageSummary; scope: "me" | "all" } | null>(null);
  const [replyDeleteConfirm, setReplyDeleteConfirm] = useState<{ reply: ThreadReplySummary; scope: "me" | "all" } | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [reactionDetailsOpenId, setReactionDetailsOpenId] = useState<string | null>(null);
  const [reactionDetailsByMessageId, setReactionDetailsByMessageId] = useState<Record<string, ThreadReactionDetail[]>>({});
  const [reactionDetailsLoadingId, setReactionDetailsLoadingId] = useState<string | null>(null);
  const [reactionDetailsTabByMessageId, setReactionDetailsTabByMessageId] = useState<Record<string, string>>({});
  const [replyReactionDetailsOpenId, setReplyReactionDetailsOpenId] = useState<string | null>(null);
  const [replyReactionDetailsByReplyId, setReplyReactionDetailsByReplyId] = useState<Record<string, ThreadReactionDetail[]>>({});
  const [replyReactionDetailsLoadingId, setReplyReactionDetailsLoadingId] = useState<string | null>(null);
  const [replyReactionDetailsTabByReplyId, setReplyReactionDetailsTabByReplyId] = useState<Record<string, string>>({});


  const replyCloseTimer = useRef<number | null>(null);
  const reactionDetailsSignatureRef = useRef<Record<string, string>>({});
  const replyReactionDetailsSignatureRef = useRef<Record<string, string>>({});

  useEffect(() => {
    currentParent.current = "";
    if (replyCloseTimer.current) window.clearTimeout(replyCloseTimer.current);
    setSendError(null);
    setReplyTarget(null);
    setReplyOpen(false);
    setReplies([]);
    setReplyError(null);

    setForwardTarget(null);
    setForwardOpen(false);
    setForwardSearch("");
    setForwardError(null);
    setForwarding(false);
    setReactionDetailsOpenId(null);
    setReactionDetailsByMessageId({});
    setReactionDetailsLoadingId(null);
    setReactionDetailsTabByMessageId({});
    reactionDetailsSignatureRef.current = {};
    setReplyReactionDetailsOpenId(null);
    setReplyReactionDetailsByReplyId({});
    setReplyReactionDetailsLoadingId(null);
    setReplyReactionDetailsTabByReplyId({});
    replyReactionDetailsSignatureRef.current = {};
    setEditingMessageId(null);
    setEditingDraft("");
    setEditingError(null);
    setEditingReplyId(null);
    setEditingReplyDraft("");
    setEditingReplyError(null);
    setDeleteConfirm(null);
    setReplyDeleteConfirm(null);
    setReplyLoadingOlder(false);
    setReplyHasMore(true);
    setReplyNewCount(0);
    replyCompressedHistoryRef.current = [];
    replyUserAtBottomRef.current = true;
    replyPendingScrollRef.current = true;
    replyLastIdRef.current = null;
  }, [activeConversation?.id]);

  useEffect(() => {
    repliesRef.current = replies;
  }, [replies]);

  useEffect(() => {
    replyUserAtBottomRef.current = true;
    replyPendingScrollRef.current = true;
    replyLastIdRef.current = null;
    replyCompressedHistoryRef.current = [];
    setReplyHasMore(true);
    setReplyNewCount(0);
  }, [replyTarget?.id]);

  useEffect(() => {
    const lastId = replies[replies.length - 1]?.id ?? null;
    if (!lastId) {
      return;
    }
    const shouldScroll = replyPendingScrollRef.current || replyUserAtBottomRef.current;
    if (shouldScroll && lastId != replyLastIdRef.current) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!replyListRef.current?.querySelector("[data-revealed]")) scrollToReplyBottom("auto");
        });
      });
    }
    replyPendingScrollRef.current = false;
    replyLastIdRef.current = lastId;
  }, [replies]);

  useEffect(() => {
    if (!replyOpen || !replyTarget || !enablePolling) return;

    let cancelled = false;

    const poll = async () => {
      try {
        const latest = await listThreadReplies(replyTarget.id, { limit: REPLY_PAGE_SIZE });
        if (cancelled) return;
        if (currentParent.current === replyTarget.id) mergeLatestReplies(latest);
      } catch {
        // ignore
      }
    };

    poll();
    replyPollingRef.current = window.setInterval(poll, 3000);

    return () => {
      cancelled = true;
      if (replyPollingRef.current) {
        window.clearInterval(replyPollingRef.current);
      }
      replyPollingRef.current = null;
    };
  }, [replyOpen, replyTarget?.id, enablePolling]);

  const handlePickAttachments = () => {
    fileInputRef.current?.click();
  };

  const handleAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }
    if (pendingAttachments.length + files.length > 10 || files.some(file => file.size > 15 * 1024 * 1024)) {
      setSendError("Choose up to 10 files of 15 MB each.");
    } else {
      setSendError(null);
      setPendingAttachments(prev => [...prev, ...files]);
    }
    event.target.value = "";
  };

  const handleRemoveAttachment = (index: number) => {
    setPendingAttachments((prev) => prev.filter((_, current) => current !== index));
  };


  const handleReplyPickAttachments = () => {
    replyFileInputRef.current?.click();
  };

  const handleReplyAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }
    if (replyPendingAttachments.length + files.length > 10 || files.some(file => file.size > 15 * 1024 * 1024)) {
      setReplyError("Choose up to 10 files of 15 MB each.");
    } else {
      setReplyError(null);
      setReplyPendingAttachments(prev => [...prev, ...files]);
    }
    event.target.value = "";
  };

  const handleReplyRemoveAttachment = (index: number) => {
    setReplyPendingAttachments((prev) => prev.filter((_, current) => current !== index));
  };

  const queueReplyCompression = (chunk: ThreadReplySummary[]) => {
    if (chunk.length == 0) return;
    void compressReplies(chunk)
      .then((page) => {
        replyCompressedHistoryRef.current.push(page);
      })
      .catch(() => {
        // ignore compression failures
      });
  };

  const trimRepliesIfNeeded = (items: ThreadReplySummary[]) => {
    if (!replyUserAtBottomRef.current) return items;
    if (items.length <= MAX_REPLIES_IN_MEMORY) return items;
    const overflow = items.length - MAX_REPLIES_IN_MEMORY;
    const trimmed = items.slice(overflow);
    const dropped = items.slice(0, overflow);
    queueReplyCompression(dropped);
    return trimmed;
  };

  const prependReplies = (older: ThreadReplySummary[]) => {
    if (older.length == 0) return;
    const container = replyListRef.current;
    const prevHeight = container?.scrollHeight ?? 0;
    setReplies((prev) => {
      const existing = new Set(prev.map((reply) => reply.id));
      const filtered = older.filter((reply) => !existing.has(reply.id));
      if (filtered.length == 0) return prev;
      return [...filtered, ...prev];
    });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const nextContainer = replyListRef.current;
        if (!nextContainer) return;
        const nextHeight = nextContainer.scrollHeight;
        if (nextHeight > prevHeight) {
          nextContainer.scrollTop += nextHeight - prevHeight;
        }
      });
    });
  };

  const mergeLatestReplies = (latest: ThreadReplySummary[]) => {
    setReplies((prev) => {
      if (prev.length == 0) {
        if (replyUserAtBottomRef.current) {
          replyPendingScrollRef.current = true;
        }
        setReplyNewCount(0);
        return trimRepliesIfNeeded(latest);
      }
      const prevIds = new Set(prev.map((reply) => reply.id));
      const latestById = new Map(latest.map((reply) => [reply.id, reply]));
      let changed = false;
      const updated = prev.map((reply) => {
        const incoming = latestById.get(reply.id);
        if (!incoming) return reply;
        const updatedChanged =
          incoming.updatedAt !== reply.updatedAt ||
          incoming.body !== reply.body ||
          incoming.deletedAt !== reply.deletedAt ||
          (incoming.attachments?.length ?? 0) !== (reply.attachments?.length ?? 0) ||
          getReplyReactionSignature(incoming.reactions) !== getReplyReactionSignature(reply.reactions) ||
          (incoming.voiceNote?.id ?? null) !== (reply.voiceNote?.id ?? null);
        if (updatedChanged) {
          changed = true;
          return incoming;
        }
        return reply;
      });
      const newOnes = latest.filter((reply) => !prevIds.has(reply.id));
      if (newOnes.length > 0) {
        changed = true;
        updated.push(...newOnes);
        if (replyUserAtBottomRef.current) {
          replyPendingScrollRef.current = true;
          setReplyNewCount(0);
        } else {
          setReplyNewCount((count) => count + newOnes.length);
        }
      }
      if (!changed) return prev;
      return trimRepliesIfNeeded(updated);
    });
  };

  const refreshReplies = async (): Promise<void> => {
    if (!replyOpen || !replyTarget) return;
    try {
      const latest = await listThreadReplies(replyTarget.id, { limit: REPLY_PAGE_SIZE });
      if (currentParent.current === replyTarget.id) mergeLatestReplies(latest);
    } catch {
      // ignore
    }
  };


  const scrollToReplyBottom = (behavior: ScrollBehavior = "auto") => {
    const container = replyListRef.current;
    if (!container) return;
    if (container.scrollTo) container.scrollTo({ top: container.scrollHeight, behavior });
    else container.scrollTop = container.scrollHeight;
  };

  const jumpToLatestReply = () => {
    replyUserAtBottomRef.current = true;
    replyPendingScrollRef.current = true;
    scrollToReplyBottom("smooth");
    setReplyNewCount(0);
  };

  const loadOlderReplies = async () => {
    if (replyLoadingOlder) return;
    if (!replyTarget) return;
    if (replyCompressedHistoryRef.current.length == 0 && !replyHasMore) return;
    setReplyLoadingOlder(true);
    try {
      if (replyCompressedHistoryRef.current.length > 0) {
        const page = replyCompressedHistoryRef.current.pop();
        if (page) {
          const older = await decompressReplies(page);
          if (older.length > 0) {
            if (currentParent.current === replyTarget.id) prependReplies(older);
          }
        }
        return;
      }
      const current = repliesRef.current;
      const oldest = current[0];
      const cursor = oldest?.createdAt ? new Date(oldest.createdAt).getTime() : undefined;
      const data = await listThreadReplies(replyTarget.id, {
        limit: REPLY_PAGE_SIZE,
        cursor
      });
      if (currentParent.current !== replyTarget.id) return;
      if (data.length == 0) {
        setReplyHasMore(false);
        return;
      }
      if (data.length < REPLY_PAGE_SIZE) {
        setReplyHasMore(false);
      }
      prependReplies(data);
    } finally {
      setReplyLoadingOlder(false);
    }
  };

  const handleReplyScroll = () => {
    const container = replyListRef.current;
    if (!container) return;
    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    const atBottom = distanceFromBottom < REPLY_BOTTOM_SCROLL_THRESHOLD;
    replyUserAtBottomRef.current = atBottom;
    if (atBottom && replyNewCount > 0) {
      setReplyNewCount(0);
    }
    if (container.scrollTop <= REPLY_TOP_FETCH_THRESHOLD) {
      void loadOlderReplies();
    }
  };

  const stopReplyRecordingTimer = () => {
    if (replyRecordingTimerRef.current) {
      window.clearInterval(replyRecordingTimerRef.current);
      replyRecordingTimerRef.current = null;
    }
  };

  const cleanupReplyRecordingStream = () => {
    replyRecorderStreamRef.current?.getTracks().forEach((track) => track.stop());
    replyRecorderStreamRef.current = null;
    replyRecorderRef.current = null;
  };

  const startReplyRecordingTimer = () => {
    replyRecordingDurationRef.current = 0;
    setReplyRecordingDuration(0);
    replyRecordingTimerRef.current = window.setInterval(() => {
      if (replyRecorderRef.current?.state === "paused") return;
      replyRecordingDurationRef.current += 1;
      setReplyRecordingDuration(replyRecordingDurationRef.current);
    }, 1000);
  };

  const handleSendReplyVoiceNote = async (blob: Blob, durationSec: number) => {
    if (!replyTarget || !activeConversation || currentParent.current !== parent || sendingKeys.current.has(parent)) return;
    sendingKeys.current.add(parent);
    setSendingReply(true);
    try {
      const enriched = await createThreadReply(replyTarget.id, {
        body: "", hasVoiceNote: true
      }, { voice: blob, durationSec });
      if (!enriched.voiceNote) throw new Error("Voice note could not be saved.");
      if (currentParent.current !== parent) return;
      setReplies((prev) => {
        const next = delivered(prev,enriched);
        if (replyUserAtBottomRef.current) {
          replyPendingScrollRef.current = true;
          setReplyNewCount(0);
        } else {
          setReplyNewCount((count) => count + 1);
        }
        return trimRepliesIfNeeded(next);
      });
      setMessages((prev) => prev.map((message) => (message.id === replyTarget.id
        ? { ...message, replyCount: (message.replyCount ?? 0) + 1 }
        : message)));
      setReplyTarget((prev) => (prev?.id === replyTarget.id
        ? { ...prev, replyCount: (prev.replyCount ?? 0) + 1 }
        : prev));
      await refreshConversations();
    } catch (error) {
      if (currentParent.current === parent) setReplyError(error instanceof Error ? error.message : "Unable to send voice reply right now.");
    } finally {
      sendingKeys.current.delete(parent);
      setSendingReply(false);
    }
  };

  const startReplyRecording = async () => {
    if (replyRecording) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setReplyError("Voice recording isn't supported in this browser.");
      return;
    }
    setReplyError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (currentParent.current !== parent || replyRecorderRef.current) { stream.getTracks().forEach(track=>track.stop()); return; }
      replyRecorderStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      replyRecorderRef.current = recorder;
      replyRecorderChunksRef.current = [];
      replyRecordingCanceledRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          replyRecorderChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = () => {
        stopReplyRecordingTimer();
        cleanupReplyRecordingStream();
        setReplyRecording(false);
        const fallbackDuration = replyRecordingDurationRef.current;
        const chunks = replyRecorderChunksRef.current;
        replyRecorderChunksRef.current = [];
        if (replyRecordingCanceledRef.current) {
          replyRecordingCanceledRef.current = false;
          return;
        }
        if (chunks.length === 0) {
          setReplyError("No audio captured.");
          return;
        }
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        void resolveAudioDuration(blob, fallbackDuration).then((duration) => {
          void handleSendReplyVoiceNote(blob, duration);
        });
      };
      recorder.start();
      setReplyRecording(true);
      startReplyRecordingTimer();
    } catch {
      cleanupReplyRecordingStream();
      if (currentParent.current !== parent) return;
      setReplyError("Microphone access was blocked or recording is unavailable.");
    }
  };

  const stopReplyRecording = (action?: "pause" | "resume") => {
    const recorder = replyRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    if (action === "pause" && recorder.state === "recording") recorder.pause();
    else if (action === "resume" && recorder.state === "paused") recorder.resume();
    else if (!action) recorder.stop();
  };

  const cancelReplyRecording = () => {
    if (!replyRecorderRef.current || replyRecorderRef.current.state === "inactive") {
      setReplyRecording(false);
      stopReplyRecordingTimer();
      cleanupReplyRecordingStream();
      return;
    }
    replyRecordingCanceledRef.current = true;
    replyRecorderRef.current.stop();
  };

  useEffect(() => {
    if (!replyOpen) return;
    return () => {
      const recorder = replyRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      stopReplyRecordingTimer();
      cleanupReplyRecordingStream();
      setReplyRecording(false);
    };
  }, [replyOpen,parent]);

  const closeReplyThread = () => {
    currentParent.current = "";
    setReplyOpen(false);
    setReplyNewCount(0);
    setReplyHasMore(true);
    replyCompressedHistoryRef.current = [];
    replyUserAtBottomRef.current = true;
    replyPendingScrollRef.current = true;
    replyLastIdRef.current = null;
    if (replyCloseTimer.current) {
      window.clearTimeout(replyCloseTimer.current);
    }
    replyCloseTimer.current = window.setTimeout(() => {
      setReplyTarget(null);

      setReplies([]);
      setReplyError(null);
      setEditingReplyId(null);
      setEditingReplyDraft("");
      setEditingReplyError(null);
      setReplyDeleteConfirm(null);
    }, 200);
  };

  useEffect(() => {
    setReplyPreviewExpanded(false);
    setReplyAttachmentOpen(false);
  }, [replyTarget?.id]);


  const handleSendMessage = async () => {
    if (!activeConversation || sending || sendingKeys.current.has(room)) return;
    const trimmed = messageDraft.trim();
    const hasAttachments = pendingAttachments.length > 0;
    if (!trimmed && !hasAttachments) return;
    if (trimmed.length > THREAD_MESSAGE_CHARACTER_LIMIT) {
      setSendError(getThreadLengthError(trimmed.length));
      return;
    }
    sendingKeys.current.add(room);
    setSending(true);
    setSendError(null);
    try {
      const baseMentions = extractMentionIds(messageDraft, mentionMembers);
      const inlineMentionId = inlineReplyTarget?.author.id;
      const mentionSet = new Set(baseMentions);
      if (inlineMentionId) {
        mentionSet.add(inlineMentionId);
      }
      if (userId) {
        mentionSet.delete(userId);
      }
      const enriched = await createThreadMessage(activeConversation.id, {
        body: trimmed,
        mentions: Array.from(mentionSet),
        hasAttachments,
        hasVoiceNote: false,
        replyToMessageId: inlineReplyTarget?.id ?? undefined
      }, hasAttachments ? { files: pendingAttachments } : undefined);
      if (currentRoom.current === room) setMessages(prev=>delivered(prev,enriched));
      setMessageDraft(value=>value===messageDraft ? "" : value);
      setPendingAttachments(files=>files.filter(file=>!pendingAttachments.includes(file)));
      setInlineReplyTarget(value=>value===inlineReplyTarget ? null : value);
      await refreshConversations();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to send message right now.";
      if (currentRoom.current === room) setSendError(message);
    } finally {
      sendingKeys.current.delete(room);
      setSending(false);
    }
  };

  const openReplyThread = async (message: ThreadMessageSummary, mentionId?: string) => {
    if (replyCloseTimer.current) {
      window.clearTimeout(replyCloseTimer.current);
    }
    if (currentParent.current !== message.id) setReplies([]);
    currentParent.current = message.id;
    setReplyTarget(message);
    setReplyOpen(true);
    setReplyError(null);
    setEditingReplyId(null);
    setReplyPreviewExpanded(false);
    replyCompressedHistoryRef.current = [];
    replyUserAtBottomRef.current = true;
    replyLastIdRef.current = null;
    setReplyNewCount(0);
    replyPendingScrollRef.current = true;
    try {
      const data = await listThreadReplies(message.id, { limit: REPLY_PAGE_SIZE });
      if (currentParent.current !== message.id) return;
      setReplyHasMore(data.length === REPLY_PAGE_SIZE);
      mergeLatestReplies(data);
      if (mentionId) {
        replyUserAtBottomRef.current = false;
        replyPendingScrollRef.current = false;
        let page = data;
        // Use the same bounded history search as message mentions.
        for (let i = 0; i < 40 && page.length === REPLY_PAGE_SIZE; i++) {
          if (page.some(reply => reply.id === mentionId)) break;
          const cursor = new Date(page[0].createdAt).getTime();
          const older = await listThreadReplies(message.id, { limit: REPLY_PAGE_SIZE, cursor });
          if (currentParent.current !== message.id) return;
          setReplyHasMore(older.length === REPLY_PAGE_SIZE);
          if (!older.length || older[0].id === page[0].id) break;
          prependReplies(older);
          page = older;
        }
      }
    } catch (error) {
      if (currentParent.current === message.id) setReplyError(error instanceof Error ? error.message : "Unable to load replies.");
      return;
    }
    setReplySeenCounts((prev) => ({ ...prev, [message.id]: Math.max(prev[message.id] ?? 0, message.replyCount ?? 0) }));
  };

  const openInlineReply = (message: ThreadMessageSummary) => {
    setInlineReplyTarget(message);
  };

  const openInlineReplyForReply = (reply: ThreadReplySummary) => {
    setReplyInlineTarget(reply);
  };

  const openForwardPicker = (message: ThreadMessageSummary) => {
    setForwardTarget({ body: message.body ?? "" });
    setForwardOpen(true);
    setForwardSearch("");
    setForwardError(null);
  };

  const openForwardPickerForReply = (reply: ThreadReplySummary) => {
    setForwardTarget({ body: reply.body ?? "" });
    setForwardOpen(true);
    setForwardSearch("");
    setForwardError(null);
  };

  const closeForwardPicker = () => {
    setForwardOpen(false);
    setForwardTarget(null);
    setForwardSearch("");
    setForwardError(null);
    setForwarding(false);
  };

  const handleForwardToUser = async (targetUser: ThreadUserSummary) => {
    if (!forwardTarget || forwarding) return;
    const body = forwardTarget.body ?? "";
    if (!body) return;
    setForwarding(true);
    setForwardError(null);
    try {
      const conversation = await getOrCreateDmConversation(targetUser.id);
      const created = await createThreadMessage(conversation.id, { body, forwarded: true });
      if (currentRoom.current === conversation.id) {
        setMessages(prev => delivered(prev,created));
      }
      await refreshConversations();
      closeForwardPicker();
    } catch (error) {
      setForwardError(error instanceof Error ? error.message : "Unable to forward message right now.");
    } finally {
      setForwarding(false);
    }
  };
  const handleForwardToChannel = async (targetChannel: ChannelConversationSummary) => {
    if (!forwardTarget || forwarding) return;
    const body = forwardTarget.body ?? "";
    if (!body) return;
    setForwarding(true);
    setForwardError(null);
    try {
      const created = await createThreadMessage(targetChannel.id, { body, forwarded: true });
      if (currentRoom.current === targetChannel.id) {
        setMessages(prev => delivered(prev,created));
      }
      await refreshConversations();
      closeForwardPicker();
    } catch (error) {
      setForwardError(error instanceof Error ? error.message : "Unable to forward message right now.");
    } finally {
      setForwarding(false);
    }
  };
  const startEditingMessage = (message: ThreadMessageSummary) => {
    setEditingMessageId(message.id);
    setEditingDraft(message.body ?? "");
    setEditingError(null);
    setDeleteConfirm(null);
    setReplyDeleteConfirm(null);
  };

  const cancelEditingMessage = () => {
    setEditingMessageId(null);
    setEditingDraft("");
    setEditingError(null);
    setEditingReplyId(null);
    setEditingReplyDraft("");
    setEditingReplyError(null);
  };

  const handleSaveEdit = async (message: ThreadMessageSummary) => {
    const trimmed = editingDraft.trim();
    if (trimmed.length > THREAD_MESSAGE_CHARACTER_LIMIT) {
      setEditingError(getThreadLengthError(trimmed.length));
      return;
    }
    setEditingError(null);
    try {
      const updated = await updateThreadMessage(message.id, { body: editingDraft });
      setMessages((prev) => prev.map((item) => (item.id === message.id ? { ...item, ...updated } : item)));
      setEditingMessageId(null);
      setEditingDraft("");
      await refreshConversations();
    } catch (error) {
      setEditingError(error instanceof Error ? error.message : "Unable to update this message.");
    }
  };

  const startEditingReply = (reply: ThreadReplySummary) => {
    setEditingReplyId(reply.id);
    setEditingReplyDraft(reply.body ?? "");
    setEditingReplyError(null);
    setReplyDeleteConfirm(null);
  };

  const cancelEditingReply = () => {
    setEditingReplyId(null);
    setEditingReplyDraft("");
    setEditingReplyError(null);
  };

  const handleSaveReplyEdit = async (reply: ThreadReplySummary) => {
    const trimmed = editingReplyDraft.trim();
    const hasMedia = (reply.attachments?.length ?? 0) > 0 || Boolean(reply.voiceNote);
    if (!trimmed && !hasMedia) {
      setEditingReplyError("Message cannot be empty.");
      return;
    }
    if (trimmed.length > THREAD_MESSAGE_CHARACTER_LIMIT) {
      setEditingReplyError(getThreadLengthError(trimmed.length));
      return;
    }
    setEditingReplyError(null);
    try {
      const updated = await updateThreadReply(reply.id, { body: trimmed });
      setReplies((prev) => prev.map((item) => (item.id === reply.id ? { ...item, ...updated } : item)));
      setEditingReplyId(null);
      setEditingReplyDraft("");
      await refreshConversations();
    } catch (error) {
      setEditingReplyError(error instanceof Error ? error.message : "Unable to update this reply.");
    }
  };

  const handleDeleteReply = async (reply: ThreadReplySummary, scope: "me" | "all") => {
    try {
      await deleteThreadReply(reply.id, scope);
      if (scope === "me") {
        setReplies((prev) => prev.filter((item) => item.id !== reply.id));
      } else {
        const deletedAt = new Date().toISOString();
        setReplies((prev) => prev.map((item) => (
          item.id === reply.id
            ? {
                ...item,
                body: "This message was deleted.",
                deletedAt,
                attachments: [],
                voiceNote: null,
                reactions: []
              }
            : item
        )));
      }
      setMessages((prev) => prev.map((message) => (
        message.id === reply.parentMessageId
          ? { ...message, replyCount: Math.max(0, (message.replyCount ?? 0) - 1) }
          : message
      )));
      setReplyTarget((prev) => (prev && prev.id === reply.parentMessageId
        ? { ...prev, replyCount: Math.max(0, (prev.replyCount ?? 0) - 1) }
        : prev));
      if (editingReplyId === reply.id) {
        setEditingReplyId(null);
        setEditingReplyDraft("");
        setEditingReplyError(null);
      }
      setReplyDeleteConfirm(null);
      await refreshConversations();
    } catch (error) {
      setReplyError(error instanceof Error ? error.message : "Unable to delete this reply.");
    }
  };

  const handleDeleteMessage = async (message: ThreadMessageSummary, scope: "me" | "all") => {
    setSendError(null);
    setEditingError(null);
    try {
      const result = await deleteThreadMessage(message.id, scope);
      if (result.scope === "me") {
        setMessages((prev) => prev.filter((item) => item.id !== message.id));
      } else if (result.message) {
        setMessages((prev) => prev.map((item) => (item.id === message.id ? { ...item, ...result.message } : item)));
      }
      if (replyTarget?.id === message.id) {
        setReplyTarget(null);
        setReplyOpen(false);
      }
      if (inlineReplyTarget?.id === message.id) {
        setInlineReplyTarget(null);
      }
      setDeleteConfirm(null);
    setReplyDeleteConfirm(null);
      await refreshConversations();
    } catch (error) {
      const messageText = error instanceof Error ? error.message : "Unable to delete this message.";
      setSendError(messageText);
    }
  };

  const handleSendReply = async () => {
    if (!replyTarget || sendingKeys.current.has(parent)) return;
    const trimmed = replyDraft.trim();
    const hasAttachments = replyPendingAttachments.length > 0;
    if (!trimmed && !hasAttachments) return;
    if (trimmed.length > THREAD_MESSAGE_CHARACTER_LIMIT) {
      setReplyError(getThreadLengthError(trimmed.length));
      return;
    }
    sendingKeys.current.add(parent);
    setSendingReply(true);
    setReplyError(null);
    try {
      const baseMentions = extractMentionIds(replyDraft, mentionMembers);
      const inlineMentionId = replyInlineTarget?.author.id;
      const mentionSet = new Set(baseMentions);
      if (inlineMentionId) {
        mentionSet.add(inlineMentionId);
      }
      if (userId) {
        mentionSet.delete(userId);
      }
      const enriched = await createThreadReply(replyTarget.id, {
        body: trimmed,
        mentions: Array.from(mentionSet),
        hasAttachments,
        replyToReplyId: replyInlineTarget?.id ?? undefined
      }, hasAttachments ? { files: replyPendingAttachments } : undefined);
      if (currentParent.current === parent) setReplies((prev) => {
        const next = delivered(prev,enriched);
        if (replyUserAtBottomRef.current) {
          replyPendingScrollRef.current = true;
          setReplyNewCount(0);
        } else {
          setReplyNewCount((count) => count + 1);
        }
        return trimRepliesIfNeeded(next);
      });
      setMessages((prev) => prev.map((message) => (message.id === replyTarget.id
        ? { ...message, replyCount: (message.replyCount ?? 0) + 1 }
        : message)));
      setReplyTarget((prev) => (prev?.id === replyTarget.id
        ? { ...prev, replyCount: (prev.replyCount ?? 0) + 1 }
        : prev));
      setReplyDraft(value=>value===replyDraft ? "" : value);
      setReplyInlineTarget(value=>value===replyInlineTarget ? null : value);
      setReplyPendingAttachments(files=>files.filter(file=>!replyPendingAttachments.includes(file)));
    } catch (error) {
      if (currentParent.current === parent) setReplyError(error instanceof Error ? error.message : "Unable to send reply right now.");
    } finally {
      sendingKeys.current.delete(parent);
      setSendingReply(false);
    }
  };

  const handleToggleMessageReaction = async (messageId: string, emoji: string) => {
    try {
      const reactions = await toggleThreadMessageReaction(messageId, { emoji });
      setMessages((prev) => prev.map((message) => (message.id === messageId ? { ...message, reactions } : message)));
      setReplyTarget((prev) => (prev && prev.id === messageId ? { ...prev, reactions } : prev));
    } catch {
      // ignore for now
    }
  };

  const handleToggleReplyReaction = async (replyId: string, emoji: string) => {
    try {
      const reactions = await toggleThreadReplyReaction(replyId, { emoji });
      setReplies((prev) => prev.map((reply) => (reply.id === replyId ? { ...reply, reactions } : reply)));
    } catch {
      // ignore for now
    }
  };

  const handleToggleReactionDetails = async (messageId: string) => {
    if (reactionDetailsOpenId === messageId) {
      setReactionDetailsOpenId(null);
      return;
    }
    setReactionDetailsOpenId(messageId);
    const existing = reactionDetailsByMessageId[messageId];
    if (existing) {
      setReactionDetailsTabByMessageId((prev) => ({
        ...prev,
        [messageId]: prev[messageId] ?? existing[0]?.emoji ?? ""
      }));
      return;
    }
    setReactionDetailsLoadingId(messageId);
    try {
      const details = await listThreadMessageReactionDetails(messageId);
      setReactionDetailsByMessageId((prev) => ({ ...prev, [messageId]: details }));
      setReactionDetailsTabByMessageId((prev) => ({
        ...prev,
        [messageId]: prev[messageId] ?? details[0]?.emoji ?? ""
      }));
    } catch {
      // ignore
    } finally {
      setReactionDetailsLoadingId((current) => (current === messageId ? null : current));
    }
  };

  const handleToggleReplyReactionDetails = async (replyId: string) => {
    if (replyReactionDetailsOpenId === replyId) {
      setReplyReactionDetailsOpenId(null);
      return;
    }
    setReplyReactionDetailsOpenId(replyId);
    const existing = replyReactionDetailsByReplyId[replyId];
    if (existing) {
      setReplyReactionDetailsTabByReplyId((prev) => ({
        ...prev,
        [replyId]: prev[replyId] ?? existing[0]?.emoji ?? ""
      }));
      return;
    }
    setReplyReactionDetailsLoadingId(replyId);
    try {
      const details = await listThreadReplyReactionDetails(replyId);
      setReplyReactionDetailsByReplyId((prev) => ({ ...prev, [replyId]: details }));
      setReplyReactionDetailsTabByReplyId((prev) => ({
        ...prev,
        [replyId]: prev[replyId] ?? details[0]?.emoji ?? ""
      }));
    } catch {
      // ignore
    } finally {
      setReplyReactionDetailsLoadingId((current) => (current === replyId ? null : current));
    }
  };


  useEffect(() => {
    if (!reactionDetailsOpenId) return;
    const message = messages.find((item) => item.id === reactionDetailsOpenId);
    if (!message) return;
    const reactions = message.reactions ?? [];
    const signature = reactions
      .slice()
      .sort((a, b) => a.emoji.localeCompare(b.emoji))
      .map((reaction) => `${reaction.emoji}:${reaction.count}`)
      .join("|");
    if (reactionDetailsSignatureRef.current[reactionDetailsOpenId] === signature) {
      return;
    }
    reactionDetailsSignatureRef.current[reactionDetailsOpenId] = signature;
    const refreshReactionDetails = async () => {
      setReactionDetailsLoadingId(reactionDetailsOpenId);
      try {
        const details = await listThreadMessageReactionDetails(reactionDetailsOpenId);
        setReactionDetailsByMessageId((prev) => ({ ...prev, [reactionDetailsOpenId]: details }));
        setReactionDetailsTabByMessageId((prev) => ({
          ...prev,
          [reactionDetailsOpenId]: prev[reactionDetailsOpenId] ?? details[0]?.emoji ?? ""
        }));
      } catch {
        // ignore
      } finally {
        setReactionDetailsLoadingId((current) => (current === reactionDetailsOpenId ? null : current));
      }
    };
    void refreshReactionDetails();
  }, [messages, reactionDetailsOpenId]);

  useEffect(() => {
    if (!replyReactionDetailsOpenId) return;
    const reply = replies.find((item) => item.id === replyReactionDetailsOpenId);
    if (!reply) return;
    const reactions = reply.reactions ?? [];
    const signature = reactions
      .slice()
      .sort((a, b) => a.emoji.localeCompare(b.emoji))
      .map((reaction) => `${reaction.emoji}:${reaction.count}`)
      .join("|");
    if (replyReactionDetailsSignatureRef.current[replyReactionDetailsOpenId] === signature) {
      return;
    }
    replyReactionDetailsSignatureRef.current[replyReactionDetailsOpenId] = signature;
    const refreshReplyReactionDetails = async () => {
      setReplyReactionDetailsLoadingId(replyReactionDetailsOpenId);
      try {
        const details = await listThreadReplyReactionDetails(replyReactionDetailsOpenId);
        setReplyReactionDetailsByReplyId((prev) => ({ ...prev, [replyReactionDetailsOpenId]: details }));
        setReplyReactionDetailsTabByReplyId((prev) => ({
          ...prev,
          [replyReactionDetailsOpenId]: prev[replyReactionDetailsOpenId] ?? details[0]?.emoji ?? ""
        }));
      } catch {
        // ignore
      } finally {
        setReplyReactionDetailsLoadingId((current) => (current === replyReactionDetailsOpenId ? null : current));
      }
    };
    void refreshReplyReactionDetails();
  }, [replies, replyReactionDetailsOpenId]);

  const handleMessageKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      void handleSendMessage();
    }
  };

  const handleReplyKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      void handleSendReply();
    }
  };

  return {
    messageDraft,
    setMessageDraft,
    pendingAttachments,
    handlePickAttachments,
    handleAttachmentChange,
    handleRemoveAttachment,
    inlineReplyTarget,
    setInlineReplyTarget,
    replyDraft,
    setReplyDraft,
    replyInlineTarget,
    setReplyInlineTarget,
    replyPendingAttachments,
    replyFileInputRef,
    handleReplyPickAttachments,
    handleReplyAttachmentChange,
    handleReplyRemoveAttachment,
    replyRecording,
    replyRecordingStream: replyRecorderStreamRef.current,
    replyRecordingDuration,
    startReplyRecording,
    stopReplyRecording,
    cancelReplyRecording,
    editingReplyId,
    editingReplyDraft,
    setEditingReplyDraft,
    editingReplyError,
    startEditingReply,
    cancelEditingReply,
    handleSaveReplyEdit,
    replyDeleteConfirm,
    setReplyDeleteConfirm,
    handleDeleteReply,
    replyTarget,
    replyOpen,
    replyPreviewExpanded,
    setReplyPreviewExpanded,
    replyAttachmentOpen,
    setReplyAttachmentOpen,
    replies,
    replyListRef,
    replyLoadingOlder,
    replyNewCount,
    handleReplyScroll,
    jumpToLatestReply,
    replyError,
    refreshReplies,
    forwardTarget,
    forwardOpen,
    forwardSearch,
    setForwardSearch,
    forwarding,
    forwardError,
    editingMessageId,
    editingDraft,
    setEditingDraft,
    editingError,
    deleteConfirm,
    setDeleteConfirm,
    sending, sendingReply,
    sendError,
    setSendError,
    reactionDetailsOpenId,
    reactionDetailsByMessageId,
    reactionDetailsLoadingId,
    reactionDetailsTabByMessageId,
    setReactionDetailsTabByMessageId,
    replyReactionDetailsOpenId,
    replyReactionDetailsByReplyId,
    replyReactionDetailsLoadingId,
    replyReactionDetailsTabByReplyId,
    setReplyReactionDetailsTabByReplyId,
    openReplyThread,
    closeReplyThread,
    openInlineReply,
    openInlineReplyForReply,
    openForwardPicker,
    openForwardPickerForReply,
    closeForwardPicker,
    handleForwardToUser,
    handleForwardToChannel,
    startEditingMessage,
    cancelEditingMessage,
    handleSaveEdit,
    handleDeleteMessage,
    handleSendMessage,
    handleSendReply,
    handleToggleMessageReaction,
    handleToggleReplyReaction,
    handleToggleReactionDetails,
    handleToggleReplyReactionDetails,
    handleMessageKeyDown,
    handleReplyKeyDown
  };
}
