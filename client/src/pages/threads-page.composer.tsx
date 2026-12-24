import { VoiceMeter } from "@/components/ui/voice-meter";
import { AlertCircle, Mic, Paperclip, Send } from "lucide-react";
import { useState, type RefObject } from "react";

import { MentionsField } from "@/components/mentions/mentions-input";
import { Button } from "@/components/ui/button";
import type { BoardMember } from "@/types/board";
import type { ThreadMessageSummary, ThreadReplySummary } from "@/types/threads";
import { formatDuration } from "./threads-page.utils";

const THREAD_MESSAGE_CHARACTER_LIMIT = 5000;

type ThreadComposerProps = {
  reply?: boolean;
  inlineReplyTarget: ThreadMessageSummary | ThreadReplySummary | null;
  onCancelInlineReply: () => void;
  messageDraft: string;
  onMessageDraftChange: (value: string) => void;
  mentionMembers: BoardMember[];
  onMessageKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
  pendingAttachments: File[];
  onRemoveAttachment: (index: number) => void;
  fileInputRef: RefObject<HTMLInputElement>;
  onAttachmentChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onPickAttachments: () => void;
  sendError: string | null;
  recording: boolean;
  recordingStream: MediaStream | null;
  recordingDuration: number;
  onCancelRecording: () => void;
  onStopRecording: (action?: "pause" | "resume") => void;
  onStartRecording: () => void;
  sending: boolean;
  onSendMessage: () => void;
};

function isLengthError(message: string | null): boolean {
  if (!message) return false;
  const normalized = message.toLowerCase();
  return normalized.includes("5000") || normalized.includes("5,000") || normalized.includes("at most");
}

export function ThreadComposer({
  inlineReplyTarget,
  onCancelInlineReply,
  reply = false,
  messageDraft,
  onMessageDraftChange,
  mentionMembers,
  onMessageKeyDown,
  pendingAttachments,
  onRemoveAttachment,
  fileInputRef,
  onAttachmentChange,
  onPickAttachments,
  sendError,
  recording,
  recordingStream,
  recordingDuration,
  onCancelRecording,
  onStopRecording,
  onStartRecording,
  sending,
  onSendMessage
}: ThreadComposerProps): JSX.Element {
  const normalizedLength = messageDraft.trim().length;
  const remainingCharacters = THREAD_MESSAGE_CHARACTER_LIMIT - normalizedLength;
  const overLimitBy = Math.max(0, normalizedLength - THREAD_MESSAGE_CHARACTER_LIMIT);
  const isOverLimit = overLimitBy > 0;
  const visibleError = isOverLimit
    ? `This message is ${overLimitBy} characters over the 5,000-character limit. Break it into smaller parts before sending.`
    : isLengthError(sendError)
      ? null
      : sendError;

  const [paused, setPaused] = useState(false);
  if (recording) return (
    <div className="thread-compose voice-controls" data-reply={reply}>
      <span role="timer" className="tabular-nums">
        <span className={paused ? "voice-dot" : "voice-dot active"} />
        {paused ? "Paused" : "Recording"} {formatDuration(recordingDuration)}
        <VoiceMeter stream={recordingStream} paused={paused}/>
      </span>
      <div className="flex flex-wrap items-center gap-1">
        <Button material variant="ghost" type="button" onClick={onCancelRecording}>Discard</Button>
        <Button material variant="secondary" type="button" onClick={() => {
          onStopRecording(paused ? "resume" : "pause");
          setPaused(!paused);
        }}>{paused ? "Resume" : "Pause"}</Button>
        <Button material type="button" onClick={() => onStopRecording()}><Send size={15}/> Send voice</Button>
      </div>
    </div>
  );

  return (
    <div className="thread-compose" data-reply={reply}>
      {inlineReplyTarget && (
        <div className="mb-2 flex items-center justify-between rounded-md border border-border/70 bg-card/70 px-2.5 py-1 text-xs text-muted-foreground">
          <span>
            Replying to{" "}
            <span className="font-semibold text-foreground">
              {inlineReplyTarget.author.displayName ??
                inlineReplyTarget.author.username ??
                inlineReplyTarget.author.name}
            </span>
          </span>
          <button
            type="button"
            className="text-[11px] text-muted-foreground hover:text-foreground"
            onClick={onCancelInlineReply}
          >
            Cancel
          </button>
        </div>
      )}
      <MentionsField
        multiline
        rows={2}
        value={messageDraft}
        onChange={onMessageDraftChange}
        members={mentionMembers}
        placeholder={reply ? "Write a reply..." : "Write a message..."}
        dropdownPlacement="top"
        onKeyDown={onMessageKeyDown}
      />
      {pendingAttachments.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {pendingAttachments.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center gap-2 rounded-md border border-border/60 bg-background/80 px-2 py-1 text-[11px] text-muted-foreground"
            >
              <span className="max-w-[200px] truncate">{file.name}</span>
              <button
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground"
                  aria-label={"Remove " + file.name}
                onClick={() => onRemoveAttachment(index)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
      <input
        ref={fileInputRef}
        aria-label={reply ? "Attach reply files" : "Attach message files"}
        type="file"
        multiple
        className="hidden"
        onChange={onAttachmentChange}
      />
      {visibleError && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Message needs attention</p>
            <p className="mt-0.5 leading-relaxed">{visibleError}</p>
          </div>
        </div>
      )}
      <div className="thread-tools flex flex-wrap items-center justify-between gap-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <button
            type="button"
            className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={onPickAttachments}
          >
            <Paperclip className="h-4 w-4" />
            Attachments
          </button>
          <button type="button" disabled={sending}
            className="inline-flex items-center gap-2 disabled:opacity-50"
            onClick={() => { setPaused(false); onStartRecording(); }}>
            <Mic className="h-4 w-4" /> Voice
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs ${isOverLimit ? "font-semibold text-rose-500" : remainingCharacters <= 500 ? "text-amber-500" : "text-muted-foreground"}`}>
            {normalizedLength} / {THREAD_MESSAGE_CHARACTER_LIMIT}
          </span>
          <Button material size="sm" onClick={onSendMessage} disabled={sending || isOverLimit || (!normalizedLength && !pendingAttachments.length)}>
            <Send className="mr-2 h-4 w-4" />
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
