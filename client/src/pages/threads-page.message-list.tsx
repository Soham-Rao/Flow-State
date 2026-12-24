import { AudioPlayer } from "@/components/ui/audio-player";
import { memo, useCallback, useLayoutEffect, useRef } from "react";
import { ActionMenu } from "@/components/ui/choice-controls";
import { ThreadReactions } from "./thread-reactions";
import { Ellipsis, Check, MessageSquareText, CornerUpLeft, Paperclip } from "lucide-react";
import type { Dispatch, RefObject, SetStateAction } from "react";

import { Button } from "@/components/ui/button";
import { UserHoverCard } from "@/components/users/user-hover-card";
import type { ThreadMessageSummary, ThreadReactionDetail } from "@/types/threads";
import type { ThreadBadgeMode } from "@/stores/thread-settings-store";

import { ThreadExpandableText } from "./threads-page.long-text";
import {
  formatDateHeading,
  formatTime,
  getAttachmentKind,
  getInitial
} from "./threads-page.utils";

type DeleteConfirmState = { message: ThreadMessageSummary; scope: "me" | "all" } | null;

type ThreadMessageListProps = {
  canWrite: boolean;
  messages: ThreadMessageSummary[];
  loadingMessages: boolean;
  loadingOlder: boolean;
  currentUserId: string | null | undefined;
  messageListRef: RefObject<HTMLDivElement>;
  threadBadgeMode: ThreadBadgeMode;
  selectionMode: boolean;
  selectedMessageIds: Set<string>;
  onToggleSelection: (messageId: string) => void;
  replySeenCounts: Record<string, number>;
  onScroll: () => void;
  reactionDetailsOpenId: string | null;
  reactionDetailsByMessageId: Record<string, ThreadReactionDetail[]>;
  reactionDetailsLoadingId: string | null;
  reactionDetailsTabByMessageId: Record<string, string>;
  setReactionDetailsTabByMessageId: Dispatch<SetStateAction<Record<string, string>>>;
  editingMessageId: string | null;
  editingDraft: string;
  setEditingDraft: Dispatch<SetStateAction<string>>;
  editingError: string | null;
  setDeleteConfirm: Dispatch<SetStateAction<DeleteConfirmState>>;
  voiceUrls: Record<string, string>;
  attachmentPreviewUrls: Record<string, string>;
  onOpenInlineReply: (message: ThreadMessageSummary) => void;
  onOpenReplyThread: (message: ThreadMessageSummary) => void;
  onOpenForwardPicker: (message: ThreadMessageSummary) => void;
  onStartEditingMessage: (message: ThreadMessageSummary) => void;
  onCancelEditingMessage: () => void;
  onSaveEdit: (message: ThreadMessageSummary) => void;
  onToggleMessageReaction: (messageId: string, emoji: string) => void | Promise<void>;
  onToggleReactionDetails: (messageId: string) => void | Promise<void>;
  onSetImagePreview: (preview: { url: string; name: string } | null) => void;
  onSetVideoPreview: (preview: { url: string; name: string } | null) => void;
  onDownloadAttachment: (attachmentId: string, name: string) => void;
};

// The controller recreates handlers when a draft changes. Keep each event bound
// to the latest committed controller without invalidating every message row.
function useFeedHandler<Args extends unknown[], Result>(handler: (...args: Args) => Result) {
  const current = useRef(handler);
  useLayoutEffect(() => { current.current = handler; }, [handler]);
  return useCallback((...args: Args) => current.current(...args), []);
}

export function ThreadMessageList(props: ThreadMessageListProps) {
  return <MessageFeed {...props}
    onScroll={useFeedHandler(props.onScroll)}
    onToggleSelection={useFeedHandler(props.onToggleSelection)}
    onOpenInlineReply={useFeedHandler(props.onOpenInlineReply)}
    onOpenReplyThread={useFeedHandler(props.onOpenReplyThread)}
    onOpenForwardPicker={useFeedHandler(props.onOpenForwardPicker)}
    onStartEditingMessage={useFeedHandler(props.onStartEditingMessage)}
    onCancelEditingMessage={useFeedHandler(props.onCancelEditingMessage)}
    onSaveEdit={useFeedHandler(props.onSaveEdit)}
    onToggleMessageReaction={useFeedHandler(props.onToggleMessageReaction)}
    onToggleReactionDetails={useFeedHandler(props.onToggleReactionDetails)}
  />;
}

const MessageFeed = memo(function MessageFeed({
  canWrite,
  messages,
  loadingMessages,
  loadingOlder,
  currentUserId,
  messageListRef,
  threadBadgeMode,
  selectionMode,
  selectedMessageIds,
  onToggleSelection,
  replySeenCounts,
  onScroll,
  reactionDetailsOpenId,
  reactionDetailsByMessageId,
  reactionDetailsLoadingId,
  reactionDetailsTabByMessageId,
  setReactionDetailsTabByMessageId,
  editingMessageId,
  editingDraft,
  setEditingDraft,
  editingError,
  setDeleteConfirm,
  voiceUrls,
  attachmentPreviewUrls,
  onOpenInlineReply,
  onOpenReplyThread,
  onOpenForwardPicker,
  onStartEditingMessage,
  onCancelEditingMessage,
  onSaveEdit,
  onToggleMessageReaction,
  onToggleReactionDetails,
  onSetImagePreview,
  onSetVideoPreview,
  onDownloadAttachment
}: ThreadMessageListProps): JSX.Element {
  return (
    <div
      className="thread-feed min-h-0 flex-1 overflow-y-auto pr-2"
      ref={messageListRef}
      onScroll={onScroll}
    >
      {loadingMessages && (
        <div className="text-xs text-muted-foreground">Loading messages...</div>
      )}
      {loadingOlder && (
        <div role="status" className="absolute inset-x-0 top-0 text-center text-xs text-fs-muted">Loading older messages...</div>
      )}
      {!loadingMessages && messages.length === 0 && (
        <div className="text-xs text-muted-foreground">No messages yet. Say hello!</div>
      )}
      {!loadingMessages &&
        messages.map((message, index) => {
          const previous = messages[index - 1];
          const messageDateKey = message.createdAt ? new Date(message.createdAt).toDateString() : "";
          const previousDateKey = previous?.createdAt ? new Date(previous.createdAt).toDateString() : "";
          const showDate = messageDateKey != previousDateKey;
          const isMine = message.author.id === currentUserId;
          const showAvatar = !previous || previous.author.id !== message.author.id;
          const initial = getInitial(
            message.author.displayName ?? message.author.username ?? message.author.name
          );
          const avatar = (
            <UserHoverCard user={message.author}>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent text-sm font-semibold">
                {initial}
              </div>
            </UserHoverCard>
          );
          const leadingAvatar = !isMine ? (showAvatar ? avatar : <div className="h-9 w-9" />) : null;
          const isDeleted = Boolean(message.deletedAt);
          const isSelected = selectedMessageIds.has(message.id);
          const canSelectMessage = !isDeleted;
          const isEditing = editingMessageId === message.id;
          const isEdited = !isDeleted && new Date(message.updatedAt).getTime() > new Date(message.createdAt).getTime();
          const canEdit = isMine && !message.isForwarded && !isDeleted && Date.now() - new Date(message.createdAt).getTime() <= 15 * 60 * 1000;
          const canDeleteForAll = isMine && !isDeleted;
          const messageBodyText = isDeleted
            ? message.body && message.body.trim().length > 0
              ? message.body
              : "This message was deleted."
            : message.body;
          const hasReactions = message.reactions.length > 0;
          const hasUnreadReplyMentions = (message.unreadReplyMentions ?? 0) > 0;
          const seenReplyCount = replySeenCounts[message.id] ?? 0;
          const hasUnreadReplies = message.replyCount > seenReplyCount;
          const showReplyMentionBadge = threadBadgeMode === "all"
            ? hasUnreadReplies
            : threadBadgeMode === "mentions"
              ? hasUnreadReplyMentions
              : false;
          const voiceNote = message.voiceNote;
          const voiceUrl = voiceNote ? voiceUrls[voiceNote.id] : null;
          const voicePlayer = voiceNote ? (
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-border/60 bg-background/70 px-2 py-1">
              {voiceUrl ? (
                <AudioPlayer key={voiceUrl} src={voiceUrl} duration={voiceNote.durationSec} />
              ) : (
                <div className="text-[11px] text-muted-foreground">Loading voice message…</div>
              )}
              {isEdited && (
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Edited
                </p>
              )}
            </div>
          ) : null;
          const attachments = message.attachments ?? [];
          const attachmentList = attachments.length > 0 ? (
            <div className={`mt-2 flex w-full flex-col gap-2 ${isMine ? "items-end" : "items-start"} ${isSelected ? "ring-2 ring-primary/40" : ""}`}>
              {attachments.map((attachment) => {
                const kind = getAttachmentKind(attachment.mimeType, attachment.originalName);
                const previewUrl = attachmentPreviewUrls[attachment.id];
                if (kind === "image") {
                  return previewUrl ? (
                    <div key={attachment.id} className={`w-fit max-w-full rounded-lg border border-border/60 bg-background/70 p-2 ${isMine ? "ml-auto" : ""} ${isSelected ? "ring-2 ring-primary/40" : ""}`}>
                      <img
                        src={previewUrl}
                        alt={attachment.originalName}
                        className="h-48 w-64 max-w-full rounded-md object-cover block"
                        role="button" tabIndex={0} onKeyDown={e=>{if (e.key==="Enter" || e.key===" ") { e.preventDefault(); e.currentTarget.click(); }}} onClick={() => onSetImagePreview({ url: previewUrl, name: attachment.originalName })}
                      />
                    </div>
                  ) : (
                    <div key={attachment.id} className={`w-fit max-w-full rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-[11px] text-muted-foreground ${isMine ? "ml-auto text-right" : ""} ${isSelected ? "ring-2 ring-primary/40" : ""}`}>
                      Loading image preview...
                    </div>
                  );
                }
                if (kind === "video") {
                  return previewUrl ? (
                    <div key={attachment.id} className={`rounded-lg border border-border/60 bg-background/70 p-2 w-full max-w-full ${isMine ? "" : ""} ${isSelected ? "ring-2 ring-primary/40" : ""}`}>
                      <video
                        src={previewUrl}
                        className="h-48 w-full rounded-md object-cover"
                        onClick={(event) => {
                          const video = event.currentTarget;
                          if (video.paused) {
                            void video.play();
                          } else {
                            video.pause();
                          }
                        } }
                        onDoubleClick={() => onSetVideoPreview({ url: previewUrl, name: attachment.originalName })}
                      />
                      <button type="button" className="fs-tool text-xs" onClick={()=>onSetVideoPreview({url:previewUrl,name:attachment.originalName})}>Expand video</button>
                    </div>
                  ) : (
                    <div key={attachment.id} className={`rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-[11px] text-muted-foreground w-full max-w-full ${isMine ? "" : ""} ${isSelected ? "ring-2 ring-primary/40" : ""}`}>
                      Loading video...
                    </div>
                  );
                }
                if (kind === "audio") {
                  return previewUrl ? (
                    <div key={attachment.id} className="w-full rounded-lg border border-border/60 bg-background/70 px-2 py-1">
                      <AudioPlayer key={previewUrl} src={previewUrl} />
                    </div>
                  ) : (
                    <div key={attachment.id} className="w-full rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-[11px] text-muted-foreground">
                      Loading audio...
                    </div>
                  );
                }
                return (
                  <button
                    key={attachment.id}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-md border border-border/60 bg-background/80 px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                    onClick={() => onDownloadAttachment(attachment.id, attachment.originalName)}
                  >
                    <Paperclip className="h-3 w-3" />
                    <span className="max-w-[200px] truncate">{attachment.originalName}</span>
                  </button>
                );
              })}
            </div>
          ) : null;
          const replyContext = message.replyContext;
          const replyAuthorLabel = replyContext
            ? replyContext.author.displayName ?? replyContext.author.username ?? replyContext.author.name
            : "";
          const replyPreview = replyContext?.body?.trim()
            ? replyContext.body
            : replyContext
              ? "Attachment"
              : "";
          const replyBlock = replyContext ? (
            <div
              className={`mb-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-[11px] text-muted-foreground ${isMine ? "text-right" : "text-left"} ${isSelected ? "ring-2 ring-primary/40" : ""}`}
            >
              <div className={`flex items-center gap-1 ${isMine ? "justify-end" : "justify-start"}`}>
                <CornerUpLeft className="h-3 w-3" />
                <span>Replying to {replyAuthorLabel}</span>
              </div>
              <p className="mt-1 text-[12px] text-foreground/80">{replyPreview}</p>
            </div>
          ) : null;
          const selectionControl = selectionMode ? (
            <button
              type="button"
              aria-pressed={isSelected}
              disabled={!canSelectMessage}
              onClick={(event) => {
                event.stopPropagation();
                if (!canSelectMessage) return;
                onToggleSelection(message.id);
              }}
              className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] transition ${isSelected ? "border-primary/60 bg-primary/10 text-primary" : "border-border/60 text-muted-foreground"} ${canSelectMessage ? "hover:border-primary/40" : "cursor-not-allowed opacity-50"} ${isSelected ? "ring-2 ring-primary/40" : ""}`}
            >
              {isSelected && <Check className="h-3 w-3" />}
            </button>
          ) : null;
          const bubble = (
            <div
              data-mine={isMine} className={`thread-bubble min-w-0 flex-1 rounded-2xl border px-4 py-3 ${
                isMine
                  ? "border-sky-400/40 bg-sky-500/15"
                  : "border-emerald-400/40 bg-emerald-500/15"
              } ${isSelected ? "ring-2 ring-primary/40" : ""}`}
            >
              <div className="thread-byline"><strong>{isMine ? "You" : message.author.displayName || message.author.name}</strong><time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time></div>
                {replyBlock}
              {message.isForwarded && (
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Forwarded
                </p>
              )}
              {isEdited && (
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Edited
                </p>
              )}
              {voicePlayer}
              {isEditing ? (
                <div className="space-y-2">
                  <textarea
                    className="w-full rounded-lg border border-border/60 bg-background/80 px-3 py-2 text-sm text-foreground outline-none"
                    rows={3}
                    value={editingDraft}
                    onChange={(event) => setEditingDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.nativeEvent.isComposing && !event.shiftKey) {
                        event.preventDefault();
                        void onSaveEdit(message);
                      }
                    } }
                  />
                  {editingError && (
                    <p className="text-[11px] text-rose-500">{editingError}</p>
                  )}
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => onSaveEdit(message)}>
                      Save
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onCancelEditingMessage}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                messageBodyText ? (
                  <ThreadExpandableText text={messageBodyText} className="whitespace-pre-line text-[15px] text-foreground" />
                ) : null
              )}
              {attachmentList}
              <div className="thread-meta flex items-center">
                {!isDeleted && !isEditing && !selectionMode && <ThreadReactions onPick={emoji=>void onToggleMessageReaction(message.id,emoji)}/>}
                {!isEditing && !selectionMode && (
                  <div className="flex shrink-0 items-center gap-2">
                    {!isDeleted && (
                      <>
                        <button
                          type="button"
                          className="rounded-full border border-border/60 px-2 py-0.5 text-xs text-muted-foreground hover:text-primary"
                          onClick={() => onOpenInlineReply(message)}
                          hidden={!canWrite} aria-label="Reply inline"
                        >
                          <CornerUpLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="flex items-center gap-1 rounded-full border border-border/60 px-2 py-0.5 text-xs text-muted-foreground hover:text-primary"
                          onClick={() => onOpenReplyThread(message)}
                          aria-label="Open reply thread"
                        >
                          <MessageSquareText className="h-4 w-4" />
                          {message.replyCount > 0 && (
                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${showReplyMentionBadge ? "bg-rose-500/20 text-rose-600" : "bg-sky-500/20 text-sky-500"} ${isSelected ? "ring-2 ring-primary/40" : ""}`}>
                              +{message.replyCount}
                            </span>
                          )}
                        </button>
                      <ActionMenu trigger={<button type="button" aria-label="More message actions"><Ellipsis size={16}/></button>}
                        actions={[
                          {label:"Forward", onSelect:()=>onOpenForwardPicker(message)},
                          ...(canWrite && isMine && !message.isForwarded ? [{label:canEdit ? "Edit" : "Edit expired (15 minutes)", disabled:!canEdit, onSelect:()=>onStartEditingMessage(message)}] : []),
                          ...(canWrite ? [{label:"Delete for me",onSelect:()=>setDeleteConfirm({message,scope:"me"})}] : []),
                          ...(canWrite && canDeleteForAll ? [{label:"Delete for all",onSelect:()=>setDeleteConfirm({message,scope:"all"})}] : [])
                        ]}/>
                    </>
                  )}
                </div>
              )}
            </div>
            </div>
          );

          const reactionStrip = hasReactions ? (
            <div className={`mt-0.5 flex flex-wrap gap-1 ${isMine ? "justify-end self-end" : "justify-start self-start"} ${isSelected ? "ring-2 ring-primary/40" : ""}`}>
              {message.reactions.map((reaction) => {
                const label = `${reaction.emoji} ${reaction.count}`;
                return (
                  <button
                    key={`${message.id}-${reaction.emoji}`}
                    type="button"
                    className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] text-primary"
                    onClick={(event) => {
                      event.stopPropagation();
                      void onToggleMessageReaction(message.id, reaction.emoji);
                    } }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : null;

          const reactionDetails = reactionDetailsByMessageId[message.id];
          const reactionDetailsOpen = reactionDetailsOpenId === message.id;
          const reactionDetailsToggle = hasReactions ? (
            <button
              type="button"
              className="mt-1 text-[11px] font-semibold text-primary/80 hover:text-primary"
              onClick={() => void onToggleReactionDetails(message.id)}
            >
              {reactionDetailsOpen ? "Hide reactions" : "View reactions"}
            </button>
          ) : null;
          const selectedReactionTab = reactionDetailsTabByMessageId[message.id] ?? reactionDetails?.[0]?.emoji ?? "";
          const activeReactionDetail = reactionDetails?.find((detail) => detail.emoji === selectedReactionTab) ?? reactionDetails?.[0];
          const reactionTabs = reactionDetails?.map((detail) => {
            const isActive = detail.emoji === selectedReactionTab;
            return (
              <button
                key={`${message.id}-${detail.emoji}-tab`}
                type="button"
                className={`rounded-full border px-2 py-0.5 text-[10px] ${isActive ? "border-primary/60 bg-primary/15 text-primary" : "border-border/60 text-muted-foreground hover:text-primary"} ${isSelected ? "ring-2 ring-primary/40" : ""}`}
                onClick={() => setReactionDetailsTabByMessageId((prev) => ({ ...prev, [message.id]: detail.emoji }))}
              >
                {detail.emoji} {detail.users.length}
              </button>
            );
          });
          const reactionDetailsPanel = reactionDetailsOpen ? (
            <div className="thread-reaction-details mt-2 space-y-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-[11px] text-muted-foreground">
              {reactionDetailsLoadingId === message.id && (
                <p>Loading reactions...</p>
              )}
              {reactionDetailsLoadingId !== message.id && (reactionDetails?.length ?? 0) === 0 && (
                <p>No reactions yet.</p>
              )}
              {reactionDetailsLoadingId !== message.id && (reactionDetails?.length ?? 0) > 0 && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {reactionTabs}
                  </div>
                  {activeReactionDetail && (
                    <div className="max-h-28 space-y-1 overflow-y-auto">
                      {activeReactionDetail.users.map((reactor) => (
                        <div key={`${message.id}-${activeReactionDetail.emoji}-${reactor.id}`} className="rounded-md border border-border/60 bg-background/80 px-2 py-1 text-[10px] text-foreground">
                          {reactor.displayName ?? reactor.username ?? reactor.name}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : null;

          const messageBody = (
            <div className={`thread-stack flex min-w-0 flex-col ${isMine ? "items-end self-end" : "items-start self-start"}`}>
              <div className={`inline-flex items-center gap-2 ${isMine ? "flex-row-reverse" : ""}`}>
                {selectionControl}
                <div className="inline-flex items-center gap-2">
                  {bubble}
                </div>
              </div>
              {reactionStrip || reactionDetailsToggle || reactionDetailsPanel ? (
                <div className={`mt-1 flex w-full flex-col ${isMine ? "items-end" : "items-start"}`}>
                  {reactionStrip}
                  {reactionDetailsToggle}
                  {reactionDetailsPanel}
                </div>
              ) : null}
            </div>
          );

          return (
            <div key={message.id} className="space-y-2" data-message-id={message.id} id={`message-${message.id}`}>
              {showDate && (
                <div className="flex justify-center">
                  <span className="rounded-full border border-border/60 bg-background/70 px-3 py-1 text-[11px] text-muted-foreground">{formatDateHeading(message.createdAt)}</span>
                </div>
              )}
              <div
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}

              >
                <div className={`flex items-start gap-4 ${isMine ? "justify-end" : ""}`}>
                  {leadingAvatar}
                  {messageBody}
                </div>
              </div>
            </div>
          );
        })}
    </div>
  );
});
