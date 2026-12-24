import { delivered } from "./threads-page.drafts";
import { useEffect, useRef, useState } from "react";

import {
  createThreadMessage,
  fetchThreadAttachmentBlob,
  fetchThreadReplyAttachmentBlob,
  fetchThreadReplyVoiceNote,
  fetchThreadVoiceNote,

} from "@/lib/threads-api";
import type { ChannelConversationSummary, DmConversationSummary, ThreadMessageSummary, ThreadReplySummary } from "@/types/threads";
import { getAttachmentKind, resolveAudioDuration } from "./threads-page.utils";

type RefreshConversationsResult = { nextDm: DmConversationSummary[]; nextChannels: ChannelConversationSummary[] };

type ThreadMediaParams = {
  activeConversationId: string | null;
  messages: ThreadMessageSummary[];
  replies: ThreadReplySummary[];
  setMessages: React.Dispatch<React.SetStateAction<ThreadMessageSummary[]>>;
  refreshConversations: () => Promise<RefreshConversationsResult>;
  setSendError: React.Dispatch<React.SetStateAction<string | null>>;
};

type ThreadMediaState = {
  recording: boolean;
  sendingVoice: boolean;
  recordingStream: MediaStream | null;
  recordingDuration: number;
  startRecording: () => void;
  stopRecording: (action?: "pause" | "resume") => void;
  cancelRecording: () => void;
  voiceUrls: Record<string, string>;
  attachmentPreviewUrls: Record<string, string>;
};

export function useThreadMedia({
  activeConversationId,
  messages,
  replies,
  setMessages,
  refreshConversations,
  setSendError
}: ThreadMediaParams): ThreadMediaState {
  const [recording, setRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [sendingVoice, setSendingVoice] = useState(false);
  const [voiceUrls, setVoiceUrls] = useState<Record<string, string>>({});
  const [attachmentPreviewUrls, setAttachmentPreviewUrls] = useState<Record<string, string>>({});

  const source = useRef(activeConversationId);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recorderStreamRef = useRef<MediaStream | null>(null);
  const recorderChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingDurationRef = useRef(0);
  const recordingCanceledRef = useRef(false);
  const voiceFetchRef = useRef<Set<string>>(new Set());
  const voiceUrlsRef = useRef<Record<string, string>>({});
  const attachmentPreviewUrlsRef = useRef<Record<string, string>>({});
  const attachmentPreviewFetchRef = useRef<Set<string>>(new Set());

  const setVoiceUrl = (voiceNoteId: string, url: string) => {
    const next = { ...voiceUrlsRef.current, [voiceNoteId]: url };
    voiceUrlsRef.current = next;
    setVoiceUrls(next);
  };

  const setAttachmentPreviewUrl = (attachmentId: string, url: string) => {
    const next = { ...attachmentPreviewUrlsRef.current, [attachmentId]: url };
    attachmentPreviewUrlsRef.current = next;
    setAttachmentPreviewUrls(next);
  };

  useEffect(() => {
    source.current = activeConversationId;
    voiceUrlsRef.current = {};
    voiceFetchRef.current = new Set();
    setVoiceUrls({});

    attachmentPreviewUrlsRef.current = {};
    attachmentPreviewFetchRef.current = new Set();
    setAttachmentPreviewUrls({});
    setRecording(false);
    setRecordingDuration(0);
    setSendError(null);
    setSendingVoice(false);
    return () => {
      source.current = null;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      stopRecordingTimer();
      cleanupRecordingStream();
      Object.values(voiceUrlsRef.current).forEach(url=>URL.revokeObjectURL(url));
      Object.values(attachmentPreviewUrlsRef.current).forEach(url=>URL.revokeObjectURL(url));
    };
  }, [activeConversationId, setSendError]);

  useEffect(() => {
    if (messages.length === 0) return;
    const requests = voiceFetchRef.current;
    const fetchMissing = async () => {
      const all = [...messages, ...replies];
      for (const message of all) {
        const voiceNote = message.voiceNote;
        const isReply = "parentMessageId" in message;
        if (!voiceNote) continue;
        if (voiceUrlsRef.current[voiceNote.id]) continue;
        if (voiceFetchRef.current.has(voiceNote.id)) continue;
        voiceFetchRef.current.add(voiceNote.id);
        try {
          const blob = isReply ? await fetchThreadReplyVoiceNote(voiceNote.id) : await fetchThreadVoiceNote(voiceNote.id);
          if (requests !== voiceFetchRef.current) return;
          const url = URL.createObjectURL(blob);
          setVoiceUrl(voiceNote.id, url);
        } catch {
          voiceFetchRef.current.delete(voiceNote.id);
        }
      }
    };
    void fetchMissing();

  }, [messages, replies]);

  useEffect(() => {
    if (messages.length === 0) return;
    const requests = attachmentPreviewFetchRef.current;
    const fetchAttachmentPreview = async () => {
      const all = [...messages, ...replies];
      for (const message of all) {
        const isReply = "parentMessageId" in message;
        for (const attachment of message.attachments ?? []) {
          const kind = getAttachmentKind(attachment.mimeType, attachment.originalName);
          if (kind === "file") continue;
          if (attachmentPreviewUrlsRef.current[attachment.id]) continue;
          if (attachmentPreviewFetchRef.current.has(attachment.id)) continue;
          attachmentPreviewFetchRef.current.add(attachment.id);
          try {
            const blob = isReply ? await fetchThreadReplyAttachmentBlob(attachment.id) : await fetchThreadAttachmentBlob(attachment.id);
            if (requests !== attachmentPreviewFetchRef.current) return;
            const url = URL.createObjectURL(blob);
            setAttachmentPreviewUrl(attachment.id, url);
          } catch {
            attachmentPreviewFetchRef.current.delete(attachment.id);
          }
        }
      }
    };
    void fetchAttachmentPreview();

  }, [messages, replies]);

  const stopRecordingTimer = () => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const cleanupRecordingStream = () => {
    recorderStreamRef.current?.getTracks().forEach((track) => track.stop());
    recorderStreamRef.current = null;
    recorderRef.current = null;
  };

  const startRecordingTimer = () => {
    recordingDurationRef.current = 0;
    setRecordingDuration(0);
    recordingTimerRef.current = window.setInterval(() => {
      if (recorderRef.current?.state === "paused") return;
      recordingDurationRef.current += 1;
      setRecordingDuration(recordingDurationRef.current);
    }, 1000);
  };

  const handleSendVoiceNote = async (blob: Blob, durationSec: number) => {
    if (!activeConversationId || source.current !== activeConversationId || sendingVoice) return;
    setSendingVoice(true);
    setSendError(null);
    try {
      const enriched = await createThreadMessage(activeConversationId, {
        body: "", hasVoiceNote: true
      }, { voice: blob, durationSec });
      if (!enriched.voiceNote) throw new Error("Voice note could not be saved.");
      if (source.current !== activeConversationId) return;
      setVoiceUrl(enriched.voiceNote.id, URL.createObjectURL(blob));
      setMessages(prev => delivered(prev,enriched));
      await refreshConversations();
    } catch (error) {
      if (source.current === activeConversationId) setSendError(error instanceof Error ? error.message : "Unable to send voice message right now.");
    } finally {
      setSendingVoice(false);
    }
  };

  const startRecording = async () => {
    if (recording || sendingVoice) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setSendError("Voice recording isn't supported in this browser.");
      return;
    }
    setSendError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (source.current !== activeConversationId || recorderRef.current) { stream.getTracks().forEach(track=>track.stop()); return; }
      recorderStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorderChunksRef.current = [];
      recordingCanceledRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recorderChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = () => {
        stopRecordingTimer();
        cleanupRecordingStream();
        setRecording(false);
        const fallbackDuration = recordingDurationRef.current;
        const chunks = recorderChunksRef.current;
        recorderChunksRef.current = [];
        if (recordingCanceledRef.current) {
          recordingCanceledRef.current = false;
          return;
        }
        if (chunks.length === 0) {
          setSendError("No audio captured.");
          return;
        }
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        void resolveAudioDuration(blob, fallbackDuration).then((duration) => {
          void handleSendVoiceNote(blob, duration);
        });
      };
      recorder.start();
      setRecording(true);
      startRecordingTimer();
    } catch {
      cleanupRecordingStream();
      if (source.current !== activeConversationId) return;
      setSendError("Microphone access was blocked or recording is unavailable.");
    }
  };

  const stopRecording = (action?: "pause" | "resume") => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    if (action === "pause" && recorder.state === "recording") recorder.pause();
    else if (action === "resume" && recorder.state === "paused") recorder.resume();
    else if (!action) recorder.stop();
  };

  const cancelRecording = () => {
    if (!recorderRef.current || recorderRef.current.state === "inactive") {
      setRecording(false);
      stopRecordingTimer();
      cleanupRecordingStream();
      return;
    }
    recordingCanceledRef.current = true;
    recorderRef.current.stop();
  };

  return {
    sendingVoice,
    recording,
    recordingStream: recorderStreamRef.current,
    recordingDuration,
    startRecording,
    stopRecording,
    cancelRecording,
    voiceUrls,
    attachmentPreviewUrls
  };
}
