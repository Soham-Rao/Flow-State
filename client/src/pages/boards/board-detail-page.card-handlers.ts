import { useCallback, useEffect, useRef } from "react";
import type React from "react";
import {
  archiveCard,
  assignLabelToCard,
  assignMemberToCard,
  createAttachments,
  createCardComment,
  createChecklist,
  createChecklistItem,
  deleteAttachment,
  deleteCard,
  deleteChecklist,
  deleteChecklistItem,
  downloadAttachment,
  removeLabelFromCard,
  removeMemberFromCard,
  updateCard,
  updateChecklist,
  updateChecklistItem
} from "@/lib/boards-api";
import { extractMentionIds } from "@/lib/mentions";
import type {
  BoardAttachment,
  BoardCard,
  BoardDetail,
  BoardList,
  BoardMember,
  Checklist,
  ChecklistItem
} from "@/types/board";
import {
  buildCardDraft,
  isCardDraftEqual,
  sortAttachments,
  sortChecklistItems,
  sortChecklists,
  toIsoFromDateTimeInput,

  CardDraft,
  CARD_AUTO_SAVE_DELAY_MS
} from "@/pages/boards/board-detail-page.utils";

export interface BoardDetailCardHandlersParams {
  boardMembers: BoardMember[];
  selectedCardWithList: { card: BoardCard; list: BoardList } | null;
  cardDraft: CardDraft | null;
  cardToDelete: BoardCard | null;
  setBoard: React.Dispatch<React.SetStateAction<BoardDetail | null>>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  triggerSavedNotice: () => void;
  setSelectedCardId: React.Dispatch<React.SetStateAction<string | null>>;
  setCardDraft: React.Dispatch<React.SetStateAction<CardDraft | null>>;
  setCardSaveStatus: React.Dispatch<React.SetStateAction<"idle" | "saving" | "saved">>;
  setNewCardComment: React.Dispatch<React.SetStateAction<string>>;
  setNewChecklistTitle: React.Dispatch<React.SetStateAction<string>>;
  setNewChecklistItemTitles: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setChecklistTitleDrafts: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setChecklistItemTitleDrafts: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setChecklistToDelete: React.Dispatch<React.SetStateAction<Checklist | null>>;
  setChecklistItemToDelete: React.Dispatch<React.SetStateAction<{ item: ChecklistItem; cardId: string } | null>>;
  setAttachmentError: React.Dispatch<React.SetStateAction<string | null>>;
  setIsUploadingAttachments: React.Dispatch<React.SetStateAction<boolean>>;
  setScrollToChecklistId: React.Dispatch<React.SetStateAction<string | null>>;
  setCardToDelete: React.Dispatch<React.SetStateAction<BoardCard | null>>;

  checklistSectionRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  scrollToChecklistId: string | null;
  checklistTitleDrafts: Record<string, string>;
  checklistItemTitleDrafts: Record<string, string>;
  newChecklistItemTitles: Record<string, string>;
  newChecklistTitle: string;
  newCardComment: string;
  checklistToDelete: Checklist | null;
  checklistItemToDelete: { item: ChecklistItem; cardId: string } | null;
  isArchivedOpen: boolean;
  loadArchivedLists: () => Promise<void>;

}

export function useBoardDetailCardHandlers({
  boardMembers,
  selectedCardWithList,
  cardDraft,
  cardToDelete,
  setBoard,
  setError,
  triggerSavedNotice,
  setSelectedCardId,
  setCardDraft,
  setCardSaveStatus,
  setNewCardComment,
  setNewChecklistTitle,
  setNewChecklistItemTitles,
  setChecklistTitleDrafts,
  setChecklistItemTitleDrafts,
  setChecklistToDelete,
  setChecklistItemToDelete,
  setAttachmentError,
  setIsUploadingAttachments,
  setScrollToChecklistId,
  setCardToDelete,

  checklistSectionRefs,
  scrollToChecklistId,
  checklistTitleDrafts,
  checklistItemTitleDrafts,
  newChecklistItemTitles,
  newChecklistTitle,
  checklistToDelete,
  checklistItemToDelete,
  newCardComment,
  isArchivedOpen,
  loadArchivedLists,

}: BoardDetailCardHandlersParams): {
  openCardEditor: (card: BoardCard, checklistId?: string) => void;
  closeCardEditor: () => void;
  handleCardDraftChange: (updater: (current: CardDraft) => CardDraft) => void;
  onArchiveCard: () => Promise<void>;
  onDeleteCard: () => Promise<void>;
  onToggleCardLabel: (cardId: string, labelId: string, nextValue: boolean) => Promise<void>;
  onToggleAssignee: (cardId: string, userId: string, nextValue: boolean) => Promise<void>;
  onCreateCardComment: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onCreateChecklist: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onSaveChecklistTitle: (cardId: string, checklist: Checklist) => Promise<void>;
  onDeleteChecklist: () => Promise<void>;
  onCreateChecklistItem: (cardId: string, checklistId: string, event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onSaveChecklistItemTitle: (cardId: string, checklistId: string, item: ChecklistItem) => Promise<void>;
  onToggleChecklistItem: (cardId: string, checklistId: string, item: ChecklistItem, nextValue: boolean) => Promise<void>;
  onDeleteChecklistItem: () => Promise<void>;
  onUploadAttachments: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onDownloadAttachment: (attachment: BoardAttachment) => Promise<void>;
  onDownloadAllAttachments: (card: BoardCard) => Promise<void>;
  onDeleteAttachment: (attachmentId: string) => Promise<void>;
} {
  const updateCardInBoard = useCallback((cardId: string, updater: (card: BoardCard) => BoardCard): void => {
    setBoard((current) => {
      if (!current) return current;
      return {
        ...current,
        lists: current.lists.map((list) => ({
          ...list,
          cards: list.cards.map((card) => (card.id === cardId ? updater(card) : card))
        }))
      };
    });
  }, [setBoard]);

  const updateCardChecklists = useCallback(
    (cardId: string, updater: (checklists: Checklist[]) => Checklist[]): void => {
      updateCardInBoard(cardId, (card) => ({
        ...card,
        checklists: sortChecklists(updater(card.checklists ?? []))
      }));
    },
    [updateCardInBoard]
  );

  const updateChecklistInCard = useCallback(
    (cardId: string, checklistId: string, updater: (checklist: Checklist) => Checklist): void => {
      updateCardChecklists(cardId, (checklists) =>
        checklists.map((checklist) => (checklist.id === checklistId ? updater(checklist) : checklist))
      );
    },
    [updateCardChecklists]
  );

  const updateChecklistItemsInCard = useCallback(
    (cardId: string, checklistId: string, updater: (items: ChecklistItem[]) => ChecklistItem[]): void => {
      updateChecklistInCard(cardId, checklistId, (checklist) => ({
        ...checklist,
        items: sortChecklistItems(updater(checklist.items ?? []))
      }));
    },
    [updateChecklistInCard]
  );

  const updateCardAttachments = useCallback(
    (cardId: string, updater: (attachments: BoardAttachment[]) => BoardAttachment[]): void => {
      updateCardInBoard(cardId, (card) => ({
        ...card,
        attachments: sortAttachments(updater(card.attachments ?? []))
      }));
    },
    [updateCardInBoard]
  );

  const onToggleCardLabel = async (cardId: string, labelId: string, nextValue: boolean): Promise<void> => {
    try {
      const updated = nextValue
        ? await assignLabelToCard(cardId, labelId)
        : await removeLabelFromCard(cardId, labelId);
      updateCardInBoard(cardId, card => ({...card, labels:updated.labels}));
      setError(null);
      triggerSavedNotice();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "Failed to update label");
    }
  };

  const onToggleAssignee = async (cardId: string, userId: string, nextValue: boolean): Promise<void> => {
    try {
      const updated = nextValue
        ? await assignMemberToCard(cardId, userId)
        : await removeMemberFromCard(cardId, userId);
      updateCardInBoard(cardId, card => ({...card, assignees:updated.assignees}));
      setError(null);
      triggerSavedNotice();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "Failed to update assignees");
    }
  };

  const onCreateCardComment = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!selectedCardWithList) return;
    const body = newCardComment.trim();
    if (body.length < 1) return;
    try {
      const mentions = extractMentionIds(body, boardMembers);
      const created = await createCardComment(selectedCardWithList.card.id, { body, mentions });
      updateCardInBoard(selectedCardWithList.card.id, (card) => ({
        ...card,
        comments: [...(card.comments ?? []), created]
      }));
      setNewCardComment("");
      setError(null);
      triggerSavedNotice();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Failed to add comment");
    }
  };

  const onCreateChecklist = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!selectedCardWithList) return;
    const title = newChecklistTitle.trim();
    if (title.length < 1) { setError("Checklist title cannot be empty."); return; }
    try {
      const created = await createChecklist(selectedCardWithList.card.id, { title });
      updateCardChecklists(selectedCardWithList.card.id, (checklists) => [...checklists, created]);
      setNewChecklistTitle("");
      setError(null);
      triggerSavedNotice();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Failed to create checklist");
    }
  };

  const onSaveChecklistTitle = async (cardId: string, checklist: Checklist): Promise<void> => {
    const draft = checklistTitleDrafts[checklist.id] ?? checklist.title;
    const title = draft.trim();
    if (title.length < 1) {
      setChecklistTitleDrafts((current) => ({ ...current, [checklist.id]: checklist.title }));
      setError("Checklist title cannot be empty.");
      return;
    }
    if (title === checklist.title) return;
    try {
      const updated = await updateChecklist(checklist.id, { title });
      updateChecklistInCard(cardId, checklist.id, () => updated);
      setChecklistTitleDrafts((current) => ({ ...current, [checklist.id]: updated.title }));
      setError(null);
      triggerSavedNotice();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Failed to update checklist");
    }
  };

  const onDeleteChecklist = async (): Promise<void> => {
    if (!checklistToDelete) return;
    try {
      await deleteChecklist(checklistToDelete.id);
      updateCardChecklists(checklistToDelete.cardId, (checklists) =>
        checklists.filter((checklist) => checklist.id !== checklistToDelete.id)
      );
      setChecklistTitleDrafts((current) => {
        const next = { ...current };
        delete next[checklistToDelete.id];
        return next;
      });
      setChecklistItemTitleDrafts((current) => {
        const next = { ...current };
        checklistToDelete.items.forEach((item) => {
          delete next[item.id];
        });
        return next;
      });
      setNewChecklistItemTitles((current) => {
        const next = { ...current };
        delete next[checklistToDelete.id];
        return next;
      });
      setChecklistToDelete(null);
      setError(null);
      triggerSavedNotice();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete checklist");
    }
  };

  const onCreateChecklistItem = async (
    cardId: string,
    checklistId: string,
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    const title = (newChecklistItemTitles[checklistId] ?? "").trim();
    if (title.length < 1) { setError("Checklist item cannot be empty."); return; }
    try {
      const created = await createChecklistItem(checklistId, { title });
      updateChecklistItemsInCard(cardId, checklistId, (items) => [...items, created]);
      setNewChecklistItemTitles((current) => ({ ...current, [checklistId]: "" }));
      setError(null);
      triggerSavedNotice();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Failed to create checklist item");
    }
  };

  const onSaveChecklistItemTitle = async (
    cardId: string,
    checklistId: string,
    item: ChecklistItem
  ): Promise<void> => {
    const draft = checklistItemTitleDrafts[item.id] ?? item.title;
    const title = draft.trim();
    if (title.length < 1) {
      setChecklistItemTitleDrafts((current) => ({ ...current, [item.id]: item.title }));
      setError("Checklist item cannot be empty.");
      return;
    }
    if (title === item.title) return;
    try {
      const updated = await updateChecklistItem(item.id, { title });
      updateChecklistItemsInCard(cardId, checklistId, (items) =>
        items.map((entry) => (entry.id === item.id ? updated : entry))
      );
      setChecklistItemTitleDrafts((current) => ({ ...current, [item.id]: updated.title }));
      setError(null);
      triggerSavedNotice();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Failed to update checklist item");
    }
  };

  const onToggleChecklistItem = async (
    cardId: string,
    checklistId: string,
    item: ChecklistItem,
    nextValue: boolean
  ): Promise<void> => {
    try {
      const updated = await updateChecklistItem(item.id, { isDone: nextValue });
      updateChecklistItemsInCard(cardId, checklistId, (items) =>
        items.map((entry) => (entry.id === item.id ? updated : entry))
      );
      setError(null);
      triggerSavedNotice();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Failed to update checklist item");
    }
  };

  const onDeleteChecklistItem = async (): Promise<void> => {
    if (!checklistItemToDelete) return;
    const { item, cardId } = checklistItemToDelete;
    try {
      await deleteChecklistItem(item.id);
      updateChecklistItemsInCard(cardId, item.checklistId, (items) =>
        items.filter((entry) => entry.id !== item.id)
      );
      setChecklistItemTitleDrafts((current) => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
      setChecklistItemToDelete(null);
      setError(null);
      triggerSavedNotice();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete checklist item");
    }
  };

  const editing = useRef<string | null>(null);
  const onUploadAttachments = async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    if (!selectedCardWithList) return;
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setIsUploadingAttachments(true);
    setAttachmentError(null);
    try {
      const created = await createAttachments(selectedCardWithList.card.id, files);
      updateCardAttachments(selectedCardWithList.card.id, (current) => [...current, ...created]);
      triggerSavedNotice();
    } catch (uploadError) {
      if (editing.current === selectedCardWithList.card.id) setAttachmentError(uploadError instanceof Error ? uploadError.message : "Failed to upload attachments");
    } finally {
      if (editing.current === selectedCardWithList.card.id) setIsUploadingAttachments(false);
      event.target.value = "";
    }
  };

  const onDownloadAttachment = async (attachment: BoardAttachment): Promise<void> => {
    try {
      await downloadAttachment(attachment.id, attachment.originalName);
      setAttachmentError(null);
    } catch (downloadError) {
      setAttachmentError(downloadError instanceof Error ? downloadError.message : "Failed to download attachment");
    }
  };

  const onDownloadAllAttachments = useCallback(async (card: BoardCard): Promise<void> => {
    const attachments = sortAttachments(card.attachments ?? []);
    if (attachments.length === 0) return;
    try {
      for (const attachment of attachments) {
        await downloadAttachment(attachment.id, attachment.originalName);
      }
      setError(null);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Failed to download attachments");
    }
  }, [setError]);

  const onDeleteAttachment = async (attachmentId: string): Promise<void> => {
    if (!selectedCardWithList) return;
    try {
      await deleteAttachment(attachmentId);
      updateCardAttachments(selectedCardWithList.card.id, (current) =>
        current.filter((attachment) => attachment.id !== attachmentId)
      );
      setAttachmentError(null);
      triggerSavedNotice();
    } catch (deleteError) {
      setAttachmentError(deleteError instanceof Error ? deleteError.message : "Failed to delete attachment");
    }
  };

  // A timer belongs to its card, even after the editor closes. Only one PATCH
  // per card can be in flight. A newer draft stays queued behind that request.
  type Pending = { base: CardDraft; draft: CardDraft; timer?: number; saving?: boolean; failed?: boolean };
  const drafts = useRef(new Map<string, Pending>());
  const lastRendered = useRef<CardDraft | null>(null);
  const forget = useCallback((id: string) => {
    const entries = drafts.current;
    window.clearTimeout(entries.get(id)?.timer);
    entries.delete(id);
  }, []);
  useEffect(() => {
    const entries = drafts.current;
    return () => {
      entries.forEach(entry => window.clearTimeout(entry.timer));
      entries.clear();
    };
  }, []);

  const openCardEditor = (card: BoardCard, checklistId?: string): void => {
    editing.current = card.id;
    const pending = drafts.current.get(card.id);
    setSelectedCardId(card.id);
    lastRendered.current = pending?.draft ?? buildCardDraft(card);
    setCardDraft(lastRendered.current);
    setCardSaveStatus(pending?.failed ? "idle" : pending ? "saving" : "saved");
    setNewCardComment("");
    setNewChecklistTitle("");
    setNewChecklistItemTitles({});
    setChecklistTitleDrafts({});
    setChecklistItemTitleDrafts({});
    setChecklistToDelete(null);
    setChecklistItemToDelete(null);
    setAttachmentError(null);
    setIsUploadingAttachments(false);
    setScrollToChecklistId(checklistId ?? null);
  };

  const closeCardEditor = (): void => {
    setSelectedCardId(null);
    setCardDraft(null);
    setCardSaveStatus("idle");
    setNewCardComment("");
    if (editing.current && (drafts.current.get(editing.current)?.failed || !cardDraft?.title.trim())) forget(editing.current);
    editing.current = null;
    setNewChecklistTitle("");
    setNewChecklistItemTitles({});
    setChecklistTitleDrafts({});
    setChecklistItemTitleDrafts({});
    setChecklistToDelete(null);
    setChecklistItemToDelete(null);
    setAttachmentError(null);
    setIsUploadingAttachments(false);
    setScrollToChecklistId(null);
  };



  useEffect(() => {
    if (!scrollToChecklistId || !selectedCardWithList || !cardDraft) return;
    const target = checklistSectionRefs.current[scrollToChecklistId];
    if (!target) return;
    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    setScrollToChecklistId(null);
  }, [scrollToChecklistId, selectedCardWithList, cardDraft, checklistSectionRefs, setScrollToChecklistId]);

  const handleCardDraftChange = useCallback((updater: (current: CardDraft) => CardDraft): void => {
    setCardDraft((current) => (current ? updater(current) : current));
  }, [setCardDraft]);

  const save = useCallback(async function persist(id: string, entry: Pending): Promise<void> {
    if (entry.saving || drafts.current.get(id) !== entry) return;
    entry.timer = undefined;
    const { draft, base } = entry;
    if (!draft.title.trim() || (draft.dueDate && !toIsoFromDateTimeInput(draft.dueDate))) {
      entry.failed = true;
      if (editing.current === id) setCardSaveStatus("idle");
      return;
    }
    if (isCardDraftEqual(draft, base)) {
      forget(id);
      if (editing.current === id) setCardSaveStatus("saved");
      return;
    }
    const changes: Parameters<typeof updateCard>[1] = {};
    if (draft.title !== base.title) changes.title = draft.title.trim();
    if (draft.description !== base.description) changes.description = draft.description.trim();
    if (draft.priority !== base.priority) changes.priority = draft.priority;
    if (draft.coverColor !== base.coverColor) changes.coverColor = draft.coverColor;
    if (draft.dueDate !== base.dueDate) changes.dueDate = toIsoFromDateTimeInput(draft.dueDate);
    entry.saving = true;
    try {
      const updated = await updateCard(id, changes);
      if (drafts.current.get(id) !== entry) return;
      // Keep independently updated attachments, labels, comments and membership.
      updateCardInBoard(id, card => ({
        ...card,
        ...(changes.title !== undefined && {title:updated.title}),
        ...(changes.description !== undefined && {description:updated.description}),
        ...(changes.priority !== undefined && {priority:updated.priority}),
        ...(changes.coverColor !== undefined && {coverColor:updated.coverColor}),
        ...(changes.dueDate !== undefined && {dueDate:updated.dueDate}),
        updatedAt:updated.updatedAt
      }));
      entry.base = draft;
      if (entry.draft === draft) {
        forget(id);
        if (editing.current === id) setCardSaveStatus("saved");
        triggerSavedNotice();
      }
    } catch (error) {
      if (drafts.current.get(id) !== entry || entry.draft !== draft) return;
      entry.failed = true;
      if (editing.current === id) setCardSaveStatus("idle");
      setError(error instanceof Error ? error.message : "Failed to update card");
    } finally {
      entry.saving = false;
      if (entry.draft !== draft && entry.timer === undefined) void persist(id,entry);
    }
  }, [forget, setCardSaveStatus, setError, triggerSavedNotice, updateCardInBoard]);

  useEffect(() => {
    if (!selectedCardWithList || !cardDraft) return;
    const {card} = selectedCardWithList;
    const pending = drafts.current.get(card.id);
    if (pending?.draft === cardDraft) return;
    const base = buildCardDraft(card);
    if (!pending && lastRendered.current === cardDraft) {
      if (!isCardDraftEqual(cardDraft,base)) {
        lastRendered.current = base;
        setCardDraft(base);
      }
      return;
    }
    lastRendered.current = cardDraft;
    if (!pending && isCardDraftEqual(cardDraft,base)) return;
    const entry: Pending = pending ?? {base, draft:cardDraft};
    entry.draft = cardDraft;
    entry.failed = false;
    drafts.current.set(card.id,entry);
    window.clearTimeout(entry.timer);
    setCardSaveStatus("saving");
    entry.timer = window.setTimeout(() => {
      entry.timer = undefined;
      void save(card.id,entry);
    }, CARD_AUTO_SAVE_DELAY_MS);
  }, [cardDraft, selectedCardWithList, save, setCardSaveStatus, setCardDraft]);

  const onArchiveCard = useCallback(async (): Promise<void> => {
    if (!selectedCardWithList) return;
    try {
      await archiveCard(selectedCardWithList.card.id);
      setBoard((current) => {
        if (!current) return current;
        return {
          ...current,
          lists: current.lists.map((list) =>
            list.id === selectedCardWithList.list.id
              ? { ...list, cards: list.cards.filter((card) => card.id !== selectedCardWithList.card.id) }
              : list
          )
        };
      });
    forget(selectedCardWithList.card.id);
    if (editing.current === selectedCardWithList.card.id) {
      editing.current = null;
      setSelectedCardId(null);
      setCardDraft(null);
    }
      triggerSavedNotice();
      if (isArchivedOpen) void loadArchivedLists();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : "Failed to archive card");
    }
  }, [forget, selectedCardWithList, setBoard, setSelectedCardId, setCardDraft, triggerSavedNotice, isArchivedOpen, loadArchivedLists, setError]);

  const onDeleteCard = async (): Promise<void> => {
    if (!cardToDelete) return;
    try {
      await deleteCard(cardToDelete.id);
      setBoard((current) => {
        if (!current) return current;
        return {
          ...current,
          lists: current.lists.map((list) => {
            if (list.id !== cardToDelete.listId) return list;
            const nextCards = list.cards
              .filter((card) => card.id !== cardToDelete.id)
              .map((card, index) => ({ ...card, position: index }));
            return { ...list, cards: nextCards };
          })
        };
      });
    forget(cardToDelete.id);
    if (editing.current === cardToDelete.id) closeCardEditor();
      setCardToDelete(null);
      setError(null);
      triggerSavedNotice();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete card");
    }
  };

  return {
    openCardEditor,
    closeCardEditor,
    handleCardDraftChange,
    onArchiveCard,
    onDeleteCard,
    onToggleCardLabel,
    onToggleAssignee,
    onCreateCardComment,
    onCreateChecklist,
    onSaveChecklistTitle,
    onDeleteChecklist,
    onCreateChecklistItem,
    onSaveChecklistItemTitle,
    onToggleChecklistItem,
    onDeleteChecklistItem,
    onUploadAttachments,
    onDownloadAttachment,
    onDownloadAllAttachments,
    onDeleteAttachment
  };
}
