import { PermissionFields } from "@/components/ui/permission-fields";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, MessageSquareText, Users, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MaterialConfirmDialog as ConfirmDialog } from "@/components/ui/material-dialog";
import { PresenceIndicator } from "@/components/users/presence-indicator";
import { ThreadComposer } from "./threads-page.composer";
import { ThreadsForwardModal } from "./threads-page.forward-modal";
import { ThreadMediaPreviews } from "./threads-page.media-previews";
import { ThreadMessageList } from "./threads-page.message-list";
import { ThreadsReplyDrawer } from "./threads-page.reply-drawer";
import { ThreadsSidebar } from "./threads-page.sidebar";
import { useThreadsController } from "./threads-page.controller";
import { formatTimestamp, getInitial } from "./threads-page.utils";

type ChannelPermissionKey =
  | "channel_read"
  | "channel_write"
  | "channel_edit"
  | "channel_members_add"
  | "channel_members_remove"
  | "channel_manage_overrides"
  | "channel_delete";

export function ThreadsPage(): JSX.Element {
  const {
    user,
    searchParams,
    setSearchParams,
    activeTab,
    dmBadgeCount,
    channelBadgeCount,
    threadBadgeMode,
    searchTerm,
    setSearchTerm,
    loading,
    filteredDmUsers,
    filteredChannels,
    dmUsers,
    channelDraft,
    setChannelDraft,
    creatingChannel,
    handleCreateChannel,
    handleSelectChannel,
    channelNameDraft,
    setChannelNameDraft,
    channelDescriptionDraft,
    setChannelDescriptionDraft,
    channelSaveState,
    canRead, canWrite, memberError, retryMembers, checked, sendingReply,
    canManageChannel,
    canEditChannel,
    canAddChannelMembers,
    canRemoveChannelMembers,
    canManageChannelOverrides,
    canDeleteChannel,
    handleLeaveChannel,
    handleDeleteChannel,
    leavingChannel,
    deletingChannel,
    channelMembers,
    handleAddChannelMember,
    handleToggleChannelOverride,
    handleClearChannelOverride,
    handleRemoveChannelMember,
    pinnedUserIds,
    canPinThreads,
    togglePinUser,
    conversationByUserId,
    presenceByUserId,
    lastSeenByUserId,
    setPresenceStatus,
    activeConversation,
    handleSelectUser,
    messages,
    loadingMessages,
    loadingOlder,
    newMessageCount,
    offscreenMentionCount,
    mentionJumpLoading,
    isAtBottom,
    jumpToLatest,
    jumpToNextMention,
    messageListRef,
    handleMessageScroll,
    replySeenCounts,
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
    editingMessageId,
    editingDraft,
    setEditingDraft,
    editingError,
    setDeleteConfirm,
    voiceUrls,
    attachmentPreviewUrls,
    openInlineReply,
    openReplyThread,
    openForwardPicker,
    startEditingMessage,
    cancelEditingMessage,
    handleSaveEdit,
    handleToggleMessageReaction,
    handleToggleReactionDetails,
    handleToggleReplyReactionDetails,
    setImagePreview,
    setVideoPreview,
    downloadThreadAttachment,
    downloadThreadReplyAttachment,
    inlineReplyTarget,
    setInlineReplyTarget,
    replyInlineTarget,
    setReplyInlineTarget,
    messageDraft,
    setMessageDraft,
    mentionMembers,
    handleMessageKeyDown,
    pendingAttachments,
    handleRemoveAttachment,
    fileInputRef,
    handleAttachmentChange,
    handlePickAttachments,
    sendError,
    recording,
    recordingStream,
    recordingDuration,
    cancelRecording,
    stopRecording,
    startRecording,
    sending,
    handleSendMessage,
    deleteConfirm,
    handleDeleteMessage,
    videoPreview,
    imagePreview,
    forwardOpen,
    forwardTarget,
    forwardSearch,
    setForwardSearch,
    filteredForwardUsers,
    filteredForwardChannels,
    forwarding,
    forwardError,
    closeForwardPicker,
    handleForwardToUser,
    handleForwardToChannel,
    showReplyPanel,
    replyOpen,
    replyTarget,
    replyPreviewExpanded,
    setReplyPreviewExpanded,
    replyAttachmentOpen,
    setReplyAttachmentOpen,
    replies,
    replyListRef,
    replyLoadingOlder,
    replyNewCount,
    replyMentionNewCount,
    handleReplyScroll,
    jumpToNextReplyMention,
    jumpToLatestReply,
    handleToggleReplyReaction,
    replyDraft,
    setReplyDraft,
    replyPendingAttachments,
    replyFileInputRef,
    handleReplyPickAttachments,
    handleReplyAttachmentChange,
    handleReplyRemoveAttachment,
    replyRecording,
    replyRecordingStream,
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
    openInlineReplyForReply,
    openForwardPickerForReply,
    handleReplyKeyDown,
    replyError,
    handleSendReply,
    closeReplyThread
  } = useThreadsController();

  const [removing, setRemoving] = useState<{id:string; name:string} | null>(null);
  const [showChannelSettings, setShowChannelSettings] = useState(false);
  useEffect(() => {
    if (!canWrite) {
      setMessageSelectionMode(false);
      setBulkDeleteOpen(false);
      setDeleteConfirm(null);
      setReplyDeleteConfirm(null);
      if (recording) cancelRecording();
      if (replyRecording) cancelReplyRecording();
      if (editingMessageId) cancelEditingMessage();
      if (editingReplyId) cancelEditingReply();
    }
    if (!canRead) {
      if (replyOpen) closeReplyThread();
      if (forwardOpen) closeForwardPicker();
      setImagePreview(null);
      setVideoPreview(null);
      setDeleteConfirm(null);
      setReplyDeleteConfirm(null);
      setBulkDeleteOpen(false);
    }
  }, [canWrite, canRead, recording, replyRecording, editingMessageId, editingReplyId]);

  const [permissionsOpenFor, setPermissionsOpenFor] = useState<string | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [deleteChannelConfirmOpen, setDeleteChannelConfirmOpen] = useState(false);
  const [messageSelectionMode, setMessageSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);



  const isDm = activeConversation?.type === "dm";
  const isChannel = activeConversation?.type === "channel";

  const selectedMessageSet = useMemo(() => new Set(selectedMessageIds), [selectedMessageIds]);
  const selectedMessageCount = selectedMessageIds.length;
  const selectableMessageCount = messages.filter((message) => !message.deletedAt).length;
  const canSelectMessages = canWrite && selectableMessageCount > 0;
  const channelSaveStatus =
    !canEditChannel
      ? "Read-only"
      : channelSaveState === "saving"
        ? "Saving changes..."
        : channelSaveState === "saved"
          ? "All changes saved"
          : channelSaveState === "error"
            ? "Unable to save changes"
            : "Autosave on";
  const channelSaveTone =
    !canEditChannel
      ? "text-muted-foreground"
      : channelSaveState === "error"
        ? "text-rose-500"
        : channelSaveState === "saved"
          ? "text-emerald-600"
          : "text-muted-foreground";

  const channelMemberIds = new Set(channelMembers.map((member) => member.user.id));
  const availableChannelUsers = dmUsers.filter((member) => !channelMemberIds.has(member.id));
  const toggleMessageSelection = (messageId: string) => {
    setSelectedMessageIds((prev) => (
      prev.includes(messageId) ? prev.filter((id) => id !== messageId) : [...prev, messageId]
    ));
  };

  const clearMessageSelection = () => {
    setSelectedMessageIds([]);
    setMessageSelectionMode(false);
    setBulkDeleteOpen(false);
  };

  const handleBulkDeleteMessages = async () => {
    if (selectedMessageCount === 0) return;
    const targets = messages.filter((message) => selectedMessageSet.has(message.id) && !message.deletedAt);
    for (const message of targets) {
      await handleDeleteMessage(message, "me");
    }
    setSelectedMessageIds([]);
    setMessageSelectionMode(false);
    setBulkDeleteOpen(false);
  };

  const handleTabChange = (tab: "dms" | "channels") => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tab);
      next.delete("mention");
      next.delete("reply");
      next.delete("replyMention");
      next.delete("view");
      if (tab === "dms") {
        next.delete("channel");
      } else {
        next.delete("dm");
      }
      return next;
    });
  };

  useEffect(() => {
    clearMessageSelection();
  }, [activeConversation?.id, activeTab]);

  useEffect(() => {
    if (!isChannel || activeTab !== "channels") {
      setShowChannelSettings(false);
      return;
    }
    const view = searchParams.get("view");
    setShowChannelSettings(view === "manage");
  }, [activeTab, isChannel, activeConversation?.id, searchParams]);

  useEffect(() => {
    setPermissionsOpenFor(null);
    setRemoving(null);
    setLeaveConfirmOpen(false);
    setDeleteChannelConfirmOpen(false);
  }, [activeConversation?.id]);

  useEffect(() => {
    if (!permissionsOpenFor) return;
    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      const root = document.querySelector(`[data-permissions-root="${permissionsOpenFor}"]`);
      if (root?.contains(target) || target.closest('[role="listbox"],[role="option"]')) return;
      setPermissionsOpenFor(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[role="listbox"]')) {
        setPermissionsOpenFor(null);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [permissionsOpenFor]);

  return (
    <div data-fs-surface="canvas" className="thread-work" data-selected={Boolean(activeConversation)}>
      <div className="thread-index" data-fs-surface="glass">
        <ThreadsSidebar
          activeTab={activeTab}
          dmBadgeCount={dmBadgeCount}
          channelBadgeCount={channelBadgeCount}
          threadBadgeMode={threadBadgeMode}
          onTabChange={handleTabChange}
          searchTerm={searchTerm}
          onSearchTermChange={setSearchTerm}
          loading={loading}
          filteredDmUsers={filteredDmUsers}
          filteredChannels={filteredChannels}
          pinnedUserIds={pinnedUserIds}
          canPinThreads={canPinThreads}
          onTogglePinUser={togglePinUser}
          conversationByUserId={conversationByUserId}
          presenceByUserId={presenceByUserId}
          lastSeenByUserId={lastSeenByUserId}
          currentUserId={user?.id ?? null}
          onSetPresenceStatus={setPresenceStatus}
          activeConversation={activeConversation}
          onSelectUser={handleSelectUser}
          onSelectChannel={handleSelectChannel}
          channelDraft={channelDraft}
          onChannelDraftChange={setChannelDraft}
          creatingChannel={creatingChannel}
          onCreateChannel={handleCreateChannel}
        />
      </div>

      <section data-fs-surface="reading" className="thread-room relative flex min-h-0 flex-1 overflow-hidden">
        {activeConversation && <button type="button" className="thread-back" aria-label="Back to conversations"
          onClick={() => setSearchParams({tab:activeTab})}><ArrowLeft size={19}/></button>}
        {activeTab === "dms" && !isDm && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
            <Users className="h-10 w-10 text-muted-foreground" />
            Pick a teammate on the left to start a DM.
          </div>
        )}

        {activeTab === "channels" && !isChannel && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
            <MessageSquareText className="h-10 w-10 text-muted-foreground" />
            Pick or create a channel to start collaborating.
          </div>
        )}

        {isDm && activeTab === "dms" && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="thread-heading sticky top-0 z-0 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-card/95 pl-12 pr-4 py-2.5 backdrop-blur">
              <div className="text-sm">
                <span className="uppercase tracking-[0.2em] text-[10px] text-muted-foreground">Direct message</span>
                <span className="mx-2 text-xs text-muted-foreground">•</span>
                <span className="font-semibold">
                  {activeConversation.otherUser.displayName ?? activeConversation.otherUser.name}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">
                  @{activeConversation.otherUser.username ?? "username"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MessageSquareText className="h-4 w-4" />
                  {activeConversation.lastMessageAt
                    ? `Last message ${formatTimestamp(activeConversation.lastMessageAt)}`
                    : "No activity yet"}
                </div>
                <div className="flex items-center gap-2">
                  {messageSelectionMode ? (
                    <>
                      <Button type="button" size="sm" variant="ghost" onClick={clearMessageSelection}>
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="bg-amber-500/90 text-white hover:bg-amber-500 disabled:opacity-60"
                        disabled={selectedMessageCount === 0}
                        onClick={() => setBulkDeleteOpen(true)}
                      >
                        Delete {selectedMessageCount > 0 ? `(${selectedMessageCount})` : ""}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!canSelectMessages}
                      onClick={() => setMessageSelectionMode(true)}
                    >
                      Select
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="thread-body relative flex min-h-0 flex-1 flex-col">
              <ThreadMessageList canWrite={canWrite}
                messages={messages}
                loadingMessages={loadingMessages}
                loadingOlder={loadingOlder}
                currentUserId={user?.id}
                messageListRef={messageListRef}
                threadBadgeMode={threadBadgeMode}
                selectionMode={messageSelectionMode}
                selectedMessageIds={selectedMessageSet}
                onToggleSelection={toggleMessageSelection}
                replySeenCounts={replySeenCounts}
                onScroll={handleMessageScroll}
                reactionDetailsOpenId={reactionDetailsOpenId}
                reactionDetailsByMessageId={reactionDetailsByMessageId}
                reactionDetailsLoadingId={reactionDetailsLoadingId}
                reactionDetailsTabByMessageId={reactionDetailsTabByMessageId}
                setReactionDetailsTabByMessageId={setReactionDetailsTabByMessageId}
                editingMessageId={editingMessageId}
                editingDraft={editingDraft}
                setEditingDraft={setEditingDraft}
                editingError={editingError}
                setDeleteConfirm={setDeleteConfirm}
                voiceUrls={voiceUrls}
                attachmentPreviewUrls={attachmentPreviewUrls}
                onOpenInlineReply={openInlineReply}
                onOpenReplyThread={openReplyThread}
                onOpenForwardPicker={openForwardPicker}
                onStartEditingMessage={startEditingMessage}
                onCancelEditingMessage={cancelEditingMessage}
                onSaveEdit={handleSaveEdit}
                onToggleMessageReaction={handleToggleMessageReaction}
                onToggleReactionDetails={handleToggleReactionDetails}
                onSetImagePreview={setImagePreview}
                onSetVideoPreview={setVideoPreview}
                onDownloadAttachment={downloadThreadAttachment}
              />

              {offscreenMentionCount > 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
                  <button
                    type="button"
                    className="pointer-events-auto rounded-full bg-rose-500/90 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-70"
                    onClick={() => void jumpToNextMention()}
                    disabled={mentionJumpLoading}
                  >
                    {mentionJumpLoading ? "Loading mentions..." : `+${offscreenMentionCount} new mentions`}
                  </button>
                </div>
              )}

              {!isAtBottom && (
                <div className="pointer-events-none absolute inset-x-0 bottom-24 flex justify-center">
                  <button
                    type="button"
                    className="pointer-events-auto flex items-center gap-2 rounded-full border border-border/70 bg-muted/80 px-3 py-1 text-xs font-semibold text-muted-foreground shadow-sm transition hover:bg-muted"
                    onClick={jumpToLatest}
                  >
                    <ArrowDown className="h-4 w-4" />
                    Latest
                  </button>
                </div>
              )}

              {newMessageCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="rounded-full bg-emerald-500/90 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-emerald-500"
                    onClick={jumpToLatest}
                  >
                    +{newMessageCount} new messages
                  </button>
                </div>
              )}

              <ThreadComposer
                inlineReplyTarget={inlineReplyTarget}
                onCancelInlineReply={() => setInlineReplyTarget(null)}
                messageDraft={messageDraft}
                onMessageDraftChange={setMessageDraft}
                mentionMembers={mentionMembers}
                onMessageKeyDown={handleMessageKeyDown}
                pendingAttachments={pendingAttachments}
                onRemoveAttachment={handleRemoveAttachment}
                fileInputRef={fileInputRef}
                onAttachmentChange={handleAttachmentChange}
                onPickAttachments={handlePickAttachments}
                sendError={sendError}
                recording={recording}
                recordingStream={recordingStream} recordingDuration={recordingDuration}
                onCancelRecording={cancelRecording}
                onStopRecording={stopRecording}
                onStartRecording={startRecording}
                sending={sending}
                onSendMessage={handleSendMessage}
              />
            </div>
          </div>
        )}

        {!canRead && <p role="status" className="m-auto text-fs-muted">
          {memberError ? "Could not verify channel access." : checked ? "Channel access changed." : "Checking channel access…"}
          {memberError && <button type="button" className="ml-2 rounded-md border border-fs-divider p-2" onClick={retryMembers}>Retry</button>}
        </p>}
        {canRead && isChannel && activeTab === "channels" && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="thread-heading sticky top-0 z-0 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-card/95 pl-12 pr-4 py-2.5 backdrop-blur">
              <div className="text-sm">
                <span className="uppercase tracking-[0.2em] text-[10px] text-muted-foreground">Channel</span>
                <span className="mx-2 text-xs text-muted-foreground">•</span>
                <button
                  type="button"
                  aria-expanded={showChannelSettings}
                  onClick={() => setSearchParams(previous => {
                    const next = new URLSearchParams(previous);
                    if (showChannelSettings) next.delete("view");
                    else next.set("view","manage");
                    return next;
                  })}
                  className="font-semibold text-foreground transition hover:text-primary"
                >
                  #{activeConversation.name} <Settings2 size={15} className="inline" /> {showChannelSettings && "Back to messages"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MessageSquareText className="h-4 w-4" />
                  {activeConversation.lastMessageAt
                    ? `Last message ${formatTimestamp(activeConversation.lastMessageAt)}`
                    : "No activity yet"}
                </div>
                <div className="flex items-center gap-2">
                  {messageSelectionMode ? (
                    <>
                      <Button type="button" size="sm" variant="ghost" onClick={clearMessageSelection}>
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="bg-amber-500/90 text-white hover:bg-amber-500 disabled:opacity-60"
                        disabled={selectedMessageCount === 0}
                        onClick={() => setBulkDeleteOpen(true)}
                      >
                        Delete {selectedMessageCount > 0 ? `(${selectedMessageCount})` : ""}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!canSelectMessages}
                      onClick={() => setMessageSelectionMode(true)}
                    >
                      Select
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {showChannelSettings ? (
              <div className="flex min-h-0 flex-1 flex-col border-b border-border/60 bg-card/90">
                <div className="channel-admin flex-1 overflow-y-auto px-4 py-4 text-sm">
                  <div className="rounded-xl border border-border/60 bg-background/70 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Channel details</p>
                    {canEditChannel ? (
                      <div className="mt-3 grid gap-3">
                        <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">
                          Channel name
                          <input
                            className="h-9 rounded-lg border border-border/60 bg-background/80 px-3 text-sm text-foreground outline-none"
                            value={channelNameDraft}
                            onChange={(event) => setChannelNameDraft(event.target.value)}
                          />
                        </label>
                        <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">
                          Description
                          <textarea
                            className="min-h-[88px] rounded-lg border border-border/60 bg-background/80 px-3 py-2 text-sm text-foreground outline-none"
                            value={channelDescriptionDraft}
                            onChange={(event) => setChannelDescriptionDraft(event.target.value)}
                          />
                        </label>
                        <div className="flex items-center justify-between">
                          <p className={`text-[11px] ${channelSaveTone}`}>{channelSaveStatus}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-3 text-sm">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Channel name</p>
                          <p className="mt-1 font-semibold text-foreground">#{activeConversation.name}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Description</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {activeConversation.description?.trim() ? activeConversation.description : "No description yet."}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {canManageChannel ? (
                    <div className="mt-4 rounded-xl border border-border/60 bg-background/70 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Members & permissions</p>
                      <div className="mt-3 space-y-2">
                        {channelMembers.length === 0 && (
                          <p className="text-xs text-muted-foreground">No members yet.</p>
                        )}
                        {channelMembers.map((member) => {
                          const overridesByPermission = new Map(
                            member.overrides.map((override) => [override.permission, override.access])
                          );

                          const permissionOptions: {
                            key: ChannelPermissionKey;
                            label: string;
                            fallback: boolean;
                          }[] = [
                            { key: "channel_read", label: "View messages", fallback: member.effectivePermissions.channel_read },
                            { key: "channel_write", label: "Send messages", fallback: member.effectivePermissions.channel_write },
                            { key: "channel_edit", label: "Edit channel", fallback: member.effectivePermissions.channel_edit },
                            { key: "channel_members_add", label: "Add members", fallback: member.effectivePermissions.channel_members_add },
                            { key: "channel_members_remove", label: "Remove members", fallback: member.effectivePermissions.channel_members_remove },
                            { key: "channel_manage_overrides", label: "Manage overrides", fallback: member.effectivePermissions.channel_manage_overrides },
                            { key: "channel_delete", label: "Delete channel", fallback: member.effectivePermissions.channel_delete }
                          ];
                          const showOverrideControls = canManageChannelOverrides;
                          const showRemove = canRemoveChannelMembers && member.user.id !== user?.id && member.user.id !== activeConversation.createdById;
                          const presenceStatus = presenceByUserId.get(member.user.id) ?? "offline";
                          const lastSeenAt = lastSeenByUserId[member.user.id];
                          const isSelf = member.user.id === user?.id;
                          return (
                            <div
                              key={member.user.id}
                              data-permissions-root={member.user.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2"
                            >
                              <div className="flex items-center gap-3">
                                <div className="relative">
                                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent text-xs font-semibold">
                                    {getInitial(member.user.displayName ?? member.user.name ?? member.user.username ?? member.user.email)}
                                  </div>
                                  <PresenceIndicator
                                    status={presenceStatus}
                                    lastSeenAt={lastSeenAt}
                                    isSelf={isSelf}
                                    onSetStatus={setPresenceStatus}
                                    className="absolute -bottom-0.5 -right-0.5"
                                  />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold">
                                    {member.user.displayName ?? member.user.name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">@{member.user.username ?? "user"}</p>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {showOverrideControls ? (
                                  <Button material variant="secondary" type="button" aria-expanded={permissionsOpenFor === member.user.id}
                                    onClick={() => setPermissionsOpenFor(prev => prev === member.user.id ? null : member.user.id)}>
                                    Permissions
                                  </Button>
                                ) : (
                                  <div className="text-[11px] text-muted-foreground">
                                    <span className="font-semibold text-foreground">
                                      {member.role === "admin" ? "Admin" : "Member"}
                                    </span>
                                    <span className="mx-1 text-muted-foreground/70">•</span>
                                    {member.effectivePermissions.channel_read ? "Can view" : "No view"}
                                    <span className="mx-1 text-muted-foreground/70">•</span>
                                    {member.effectivePermissions.channel_write ? "Can send" : "View only"}
                                  </div>
                                )}
                                {showRemove && (
                                  <button
                                    type="button"
                              onClick={() => setRemoving({id:member.user.id, name:member.user.displayName ?? member.user.name})}
                                    className="rounded-full border border-border/60 px-2 py-1 text-[11px] text-muted-foreground transition hover:border-rose-400/60 hover:text-rose-500"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                              {showOverrideControls && permissionsOpenFor === member.user.id && (
                                <PermissionFields<ChannelPermissionKey> name={member.user.name} options={permissionOptions} overrides={overridesByPermission}
                                  onChange={(permission, access) => access === "none"
                                    ? handleClearChannelOverride(member.user.id, permission)
                                    : handleToggleChannelOverride(member.user.id, permission, access === "allow")} />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {canAddChannelMembers && (
                        <div className="mt-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Add member</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {availableChannelUsers.length === 0 && (
                              <span className="text-xs text-muted-foreground">Everyone is already in this channel.</span>
                            )}
                            {availableChannelUsers.map((member) => (
                              <button
                                key={member.id}
                                type="button"
                                onClick={() => handleAddChannelMember(member.id)}
                                className="rounded-full border border-border/60 bg-background/70 px-3 py-1 text-xs text-foreground transition hover:border-primary/40 hover:bg-primary/5"
                              >
                                + {member.displayName ?? member.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-border/60 bg-background/70 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Members</p>
                      <div className="mt-3 space-y-2">
                        {channelMembers.length === 0 && (
                          <p className="text-xs text-muted-foreground">No members yet.</p>
                        )}
                        {channelMembers.map((member) => {
                          const presenceStatus = presenceByUserId.get(member.user.id) ?? "offline";
                          const lastSeenAt = lastSeenByUserId[member.user.id];
                          const isSelf = member.user.id === user?.id;
                          return (
                            <div
                              key={member.user.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2"
                            >
                              <div className="flex items-center gap-3">
                                <div className="relative">
                                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent text-xs font-semibold">
                                    {getInitial(member.user.displayName ?? member.user.name ?? member.user.username ?? member.user.email)}
                                  </div>
                                  <PresenceIndicator
                                    status={presenceStatus}
                                    lastSeenAt={lastSeenAt}
                                    isSelf={isSelf}
                                    onSetStatus={setPresenceStatus}
                                    className="absolute -bottom-0.5 -right-0.5"
                                  />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold">
                                    {member.user.displayName ?? member.user.name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">@{member.user.username ?? "user"}</p>
                                </div>
                              </div>
                              <span className="rounded-full border border-border/60 px-2 py-0.5 text-[11px] text-muted-foreground">
                                {member.role === "admin" ? "Admin" : "Member"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 rounded-xl border border-rose-200/50 bg-rose-50/60 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-600">Leave channel</p>
                    <p className="mt-2 text-xs text-rose-700/80">You will lose access to this channel until someone adds you back.</p>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setLeaveConfirmOpen(true)}
                        disabled={leavingChannel}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          leavingChannel
                            ? "cursor-not-allowed border border-rose-200/50 bg-rose-100/40 text-rose-400"
                            : "border border-rose-300/70 bg-rose-100/70 text-rose-700 hover:bg-rose-200/70"
                        }`}
                      >
                        {leavingChannel ? "Leaving" : "Leave channel"}
                      </button>
                    </div>
                  </div>

                  {canDeleteChannel && (
                    <div className="mt-4 rounded-xl border border-rose-200/50 bg-rose-50/60 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-600">Delete channel</p>
                      <p className="mt-2 text-xs text-rose-700/80">Deleting will remove this channel and its history for everyone.</p>
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setDeleteChannelConfirmOpen(true)}
                          disabled={deletingChannel}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            deletingChannel
                              ? "cursor-not-allowed border border-rose-200/50 bg-rose-100/40 text-rose-400"
                              : "border border-rose-300/70 bg-rose-100/70 text-rose-700 hover:bg-rose-200/70"
                          }`}
                        >
                          {deletingChannel ? "Deleting" : "Delete channel"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="thread-body relative flex min-h-0 flex-1 flex-col">
                <ThreadMessageList canWrite={canWrite}
                  messages={messages}
                  loadingMessages={loadingMessages}
                  loadingOlder={loadingOlder}
                  currentUserId={user?.id}
                  messageListRef={messageListRef}
                  threadBadgeMode={threadBadgeMode}
                  selectionMode={messageSelectionMode}
                  selectedMessageIds={selectedMessageSet}
                  onToggleSelection={toggleMessageSelection}
                  replySeenCounts={replySeenCounts}
                  onScroll={handleMessageScroll}
                  reactionDetailsOpenId={reactionDetailsOpenId}
                  reactionDetailsByMessageId={reactionDetailsByMessageId}
                  reactionDetailsLoadingId={reactionDetailsLoadingId}
                  reactionDetailsTabByMessageId={reactionDetailsTabByMessageId}
                  setReactionDetailsTabByMessageId={setReactionDetailsTabByMessageId}
                  editingMessageId={editingMessageId}
                  editingDraft={editingDraft}
                  setEditingDraft={setEditingDraft}
                  editingError={editingError}
                  setDeleteConfirm={setDeleteConfirm}
                  voiceUrls={voiceUrls}
                  attachmentPreviewUrls={attachmentPreviewUrls}
                  onOpenInlineReply={openInlineReply}
                  onOpenReplyThread={openReplyThread}
                  onOpenForwardPicker={openForwardPicker}
                  onStartEditingMessage={startEditingMessage}
                  onCancelEditingMessage={cancelEditingMessage}
                  onSaveEdit={handleSaveEdit}
                  onToggleMessageReaction={handleToggleMessageReaction}
                  onToggleReactionDetails={handleToggleReactionDetails}
                  onSetImagePreview={setImagePreview}
                  onSetVideoPreview={setVideoPreview}
                  onDownloadAttachment={downloadThreadAttachment}
                />

              {offscreenMentionCount > 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
                  <button
                    type="button"
                    className="pointer-events-auto rounded-full bg-rose-500/90 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-70"
                    onClick={() => void jumpToNextMention()}
                    disabled={mentionJumpLoading}
                  >
                    {mentionJumpLoading ? "Loading mentions..." : `+${offscreenMentionCount} new mentions`}
                  </button>
                </div>
              )}

              {!isAtBottom && (
                <div className="pointer-events-none absolute inset-x-0 bottom-24 flex justify-center">
                  <button
                    type="button"
                    className="pointer-events-auto flex items-center gap-2 rounded-full border border-border/70 bg-muted/80 px-3 py-1 text-xs font-semibold text-muted-foreground shadow-sm transition hover:bg-muted"
                    onClick={jumpToLatest}
                  >
                    <ArrowDown className="h-4 w-4" />
                    Latest
                  </button>
                </div>
              )}


                {newMessageCount > 0 && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      className="rounded-full bg-emerald-500/90 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-emerald-500"
                      onClick={jumpToLatest}
                    >
                      +{newMessageCount} new messages
                    </button>
                  </div>
                )}

                {canWrite ? <ThreadComposer
                  inlineReplyTarget={inlineReplyTarget}
                  onCancelInlineReply={() => setInlineReplyTarget(null)}
                  messageDraft={messageDraft}
                  onMessageDraftChange={setMessageDraft}
                  mentionMembers={mentionMembers}
                  onMessageKeyDown={handleMessageKeyDown}
                  pendingAttachments={pendingAttachments}
                  onRemoveAttachment={handleRemoveAttachment}
                  fileInputRef={fileInputRef}
                  onAttachmentChange={handleAttachmentChange}
                  onPickAttachments={handlePickAttachments}
                  sendError={sendError}
                  recording={recording}
                  recordingStream={recordingStream} recordingDuration={recordingDuration}
                  onCancelRecording={cancelRecording}
                  onStopRecording={stopRecording}
                  onStartRecording={startRecording}
                  sending={sending}
                  onSendMessage={handleSendMessage}
                /> : <p className="p-3 text-center text-sm text-fs-muted">This channel is read-only.</p>}
              </div>
            )}
          </div>
        )}

        <ConfirmDialog open={!!removing} title="Remove member" confirmLabel="Remove" initialFocus="cancel"
          description={"Remove " + removing?.name + " from #" + (activeConversation?.type === "channel" ? activeConversation.name : "") + "?"}
          onCancel={()=>setRemoving(null)} onConfirm={()=>{
            if (removing && canRemoveChannelMembers) void handleRemoveChannelMember(removing.id);
            setRemoving(null);
          }}/>
        <ConfirmDialog overlayClassName="z-[95]" initialFocus="cancel"
          open={bulkDeleteOpen}
          title="Delete selected messages?"
          description="This will hide the selected messages only for you."
          confirmLabel={selectedMessageCount > 0 ? `Delete (${selectedMessageCount})` : "Delete"}
          confirmClassName="bg-amber-500/90 text-white hover:bg-amber-500"
          onConfirm={() => void handleBulkDeleteMessages()}
          onCancel={() => setBulkDeleteOpen(false)}
        />
        <ConfirmDialog overlayClassName="z-[95]" initialFocus="cancel"
          open={Boolean(deleteConfirm)}
          title={deleteConfirm?.scope === "all" ? "Delete for everyone?" : "Delete for you?"}
          description={
            deleteConfirm?.scope === "all"
              ? "This will remove the message for everyone if it hasn’t been seen yet."
              : "This will hide the message only for you."
          }
          confirmLabel={deleteConfirm?.scope === "all" ? "Delete for all" : "Delete for me"}
          confirmClassName={
            deleteConfirm?.scope === "all"
              ? "bg-rose-500/90 text-white hover:bg-rose-500"
              : "bg-amber-500/90 text-white hover:bg-amber-500"
          }
          onConfirm={() => {
            if (!deleteConfirm) return;
            void handleDeleteMessage(deleteConfirm.message, deleteConfirm.scope);
            setDeleteConfirm(null);
          }}
          onCancel={() => setDeleteConfirm(null)}
        />

        <ConfirmDialog overlayClassName="z-[95]" initialFocus="cancel"
          open={Boolean(replyDeleteConfirm)}
          title={replyDeleteConfirm?.scope === "all" ? "Delete reply for everyone?" : "Delete reply for you?"}
          description={
            replyDeleteConfirm?.scope === "all"
              ? "This will remove the reply for everyone."
              : "This will hide the reply only for you."
          }
          confirmLabel={replyDeleteConfirm?.scope === "all" ? "Delete reply for all" : "Delete reply for me"}
          confirmClassName={
            replyDeleteConfirm?.scope === "all"
              ? "bg-rose-500/90 text-white hover:bg-rose-500"
              : "bg-amber-500/90 text-white hover:bg-amber-500"
          }
          onConfirm={() => {
            if (!replyDeleteConfirm) return;
            void handleDeleteReply(replyDeleteConfirm.reply, replyDeleteConfirm.scope);
            setReplyDeleteConfirm(null);
          }}
          onCancel={() => setReplyDeleteConfirm(null)}
        />


        <ConfirmDialog overlayClassName="z-[95]" initialFocus="cancel"
          open={leaveConfirmOpen}
          title="Leave channel?"
          description={`Leave #${activeConversation?.type === "channel" ? activeConversation.name : ""}? A member will need to add you back.`}
          confirmLabel="Leave channel"
          confirmClassName="bg-rose-500/90 text-white hover:bg-rose-500"
          onConfirm={() => {
            setLeaveConfirmOpen(false);
            void handleLeaveChannel();
          }}
          onCancel={() => setLeaveConfirmOpen(false)}
        />

        
        <ConfirmDialog overlayClassName="z-[95]" initialFocus="cancel"
          open={deleteChannelConfirmOpen}
          title="Delete channel?"
          description={`Permanently remove #${activeConversation?.type === "channel" ? activeConversation.name : ""} and its history for everyone?`}
          confirmLabel="Delete channel"
          confirmClassName="bg-rose-500/90 text-white hover:bg-rose-500"
          onConfirm={() => {
            setDeleteChannelConfirmOpen(false);
            void handleDeleteChannel();
          }}
          onCancel={() => setDeleteChannelConfirmOpen(false)}
        />

        <ThreadMediaPreviews
          videoPreview={canRead ? videoPreview : null}
          imagePreview={canRead ? imagePreview : null}
          onCloseVideo={() => setVideoPreview(null)}
          onCloseImage={() => setImagePreview(null)}
        />

        <ThreadsForwardModal
          open={canRead && forwardOpen}
          forwardTarget={forwardTarget}
          forwardSearch={forwardSearch}
          onForwardSearchChange={setForwardSearch}
          filteredForwardUsers={filteredForwardUsers}
          filteredForwardChannels={filteredForwardChannels}
          forwarding={forwarding}
          forwardError={forwardError}
          onClose={closeForwardPicker}
          onSelectUser={handleForwardToUser}
          onSelectChannel={handleForwardToChannel}
        />

        <ThreadsReplyDrawer
          open={showReplyPanel && canRead} canWrite={canWrite} sendingReply={sendingReply}
          replyOpen={replyOpen}
          replyTarget={replyTarget}
          replyPreviewExpanded={replyPreviewExpanded}
          onToggleReplyPreview={() => setReplyPreviewExpanded((prev) => !prev)}
          replyAttachmentOpen={replyAttachmentOpen}
          onToggleReplyAttachments={() => setReplyAttachmentOpen((prev) => !prev)}
          replies={replies}
          replyListRef={replyListRef}
          replyLoadingOlder={replyLoadingOlder}
          replyNewCount={replyNewCount}
          mentionNewCount={replyMentionNewCount}
          onJumpToNextMention={jumpToNextReplyMention}
          onReplyScroll={handleReplyScroll}
          onJumpToLatestReply={jumpToLatestReply}
          currentUserId={user?.id}
          voiceUrls={voiceUrls}
          attachmentPreviewUrls={attachmentPreviewUrls}
          onSetImagePreview={setImagePreview}
          onSetVideoPreview={setVideoPreview}
          replyReactionDetailsOpenId={replyReactionDetailsOpenId}
          replyReactionDetailsByReplyId={replyReactionDetailsByReplyId}
          replyReactionDetailsLoadingId={replyReactionDetailsLoadingId}
          replyReactionDetailsTabByReplyId={replyReactionDetailsTabByReplyId}
          setReplyReactionDetailsTabByReplyId={setReplyReactionDetailsTabByReplyId}
          onToggleReplyReaction={handleToggleReplyReaction}
          onToggleReplyReactionDetails={handleToggleReplyReactionDetails}
          onDownloadReplyAttachment={downloadThreadReplyAttachment}
          onOpenInlineReply={openInlineReplyForReply}
          onOpenForwardPicker={openForwardPickerForReply}
          editingReplyId={editingReplyId}
          editingReplyDraft={editingReplyDraft}
          setEditingReplyDraft={setEditingReplyDraft}
          editingReplyError={editingReplyError}
          onStartEditingReply={startEditingReply}
          onCancelEditingReply={cancelEditingReply}
          onSaveReplyEdit={handleSaveReplyEdit}
          onRequestDeleteReply={setReplyDeleteConfirm}
          replyDraft={replyDraft}
          onReplyDraftChange={setReplyDraft}
          replyInlineTarget={replyInlineTarget}
          onCancelReplyInline={() => setReplyInlineTarget(null)}
          replyPendingAttachments={replyPendingAttachments}
          replyFileInputRef={replyFileInputRef}
          onReplyPickAttachments={handleReplyPickAttachments}
          onReplyAttachmentChange={handleReplyAttachmentChange}
          onReplyRemoveAttachment={handleReplyRemoveAttachment}
          replyRecording={replyRecording}
          replyRecordingStream={replyRecordingStream} replyRecordingDuration={replyRecordingDuration}
          onReplyStartRecording={startReplyRecording}
          onReplyStopRecording={stopReplyRecording}
          onReplyCancelRecording={cancelReplyRecording}
          mentionMembers={mentionMembers}
          onReplyKeyDown={handleReplyKeyDown}
          replyError={replyError}
          onSendReply={handleSendReply}
          onClose={closeReplyThread}
        />
      </section>
    </div>
  );
}
