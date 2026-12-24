import { boardGlassPill } from "@/pages/boards/board-glass.styles";
import { MaterialConfirmDialog as ConfirmDialog } from "@/components/ui/material-dialog";
import { getCommentSnippet } from "@/pages/boards/board-detail-page.utils";
import type { BoardCard, BoardComment, BoardLabel, BoardList, Checklist, ChecklistItem } from "@/types/board";

export function BoardDetailDialogs({
  showSavedNotice,
  restoreConflict,
  onDismissRestoreConflict,
  onConfirmRestoreConflict,
  isArchiveBoardOpen,
  onCancelArchiveBoard,
  onConfirmArchiveBoard,
  isDeleteBoardOpen,
  boardName,
  onCancelDeleteBoard,
  onConfirmDeleteBoard,
  cardToDelete,
  onCancelDeleteCard,
  onConfirmDeleteCard,
  commentToDelete,
  onCancelDeleteComment,
  onConfirmDeleteComment,
  checklistToDelete,
  onCancelDeleteChecklist,
  onConfirmDeleteChecklist,
  checklistItemToDelete,
  onCancelDeleteChecklistItem,
  onConfirmDeleteChecklistItem,
  labelToDelete,
  onCancelDeleteLabel,
  onConfirmDeleteLabel,
  listToDelete,
  onCancelDeleteList,
  onConfirmDeleteList,
  permissionError,
  onDismissPermissionError,
}: {
  showSavedNotice: boolean;
  restoreConflict: { message: string; onConfirm: () => void } | null;
  onDismissRestoreConflict: () => void;
  onConfirmRestoreConflict: () => void;
  isArchiveBoardOpen: boolean;
  onCancelArchiveBoard: () => void;
  onConfirmArchiveBoard: () => void;
  isDeleteBoardOpen: boolean;
  boardName: string;
  onCancelDeleteBoard: () => void;
  onConfirmDeleteBoard: () => void;
  cardToDelete: BoardCard | null;
  onCancelDeleteCard: () => void;
  onConfirmDeleteCard: () => void;
  commentToDelete: BoardComment | null;
  onCancelDeleteComment: () => void;
  onConfirmDeleteComment: () => void;
  checklistToDelete: Checklist | null;
  onCancelDeleteChecklist: () => void;
  onConfirmDeleteChecklist: () => void;
  checklistItemToDelete: { item: ChecklistItem; cardId: string } | null;
  onCancelDeleteChecklistItem: () => void;
  onConfirmDeleteChecklistItem: () => void;
  labelToDelete: BoardLabel | null;
  onCancelDeleteLabel: () => void;
  onConfirmDeleteLabel: () => void;
  listToDelete: BoardList | null;
  onCancelDeleteList: () => void;
  onConfirmDeleteList: () => void;
  permissionError: string | null;
  onDismissPermissionError: () => void;
}): JSX.Element {
  return (
    <>
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={permissionError !== null}
        title="Permission denied"
        description={permissionError ?? ""}
        confirmLabel="OK"
        showCancel={false}
        onCancel={onDismissPermissionError}
        onConfirm={onDismissPermissionError}
      />
      {showSavedNotice && (
        <div className={`pointer-events-none fixed bottom-5 right-5 z-40 px-4 py-2 text-sm font-medium shadow-lg backdrop-blur-md ${boardGlassPill} badge-emerald`}>
          Saved
        </div>
      )}
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={restoreConflict !== null}
        title="Name conflict"
        description={restoreConflict?.message ?? ""}
        confirmLabel="Restore with new name"
        cancelLabel="Cancel"
        onCancel={onDismissRestoreConflict}
        onConfirm={onConfirmRestoreConflict}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={isArchiveBoardOpen}
        title="Archive board"
        description={`Archive "${boardName}"? You can restore it for 7 days.`}
        confirmLabel="Archive"
        cancelLabel="Cancel"
        onCancel={onCancelArchiveBoard}
        onConfirm={onConfirmArchiveBoard}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={isDeleteBoardOpen}
        title="Delete board"
        description={`Delete "${boardName}" and all its lists? This cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={onCancelDeleteBoard}
        onConfirm={onConfirmDeleteBoard}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={cardToDelete !== null}
        title="Delete card"
        description={`Delete "${cardToDelete?.title ?? "this card"}"?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={onCancelDeleteCard}
        onConfirm={onConfirmDeleteCard}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={commentToDelete !== null}
        title="Delete comment"
        description={`Delete "${commentToDelete ? getCommentSnippet(commentToDelete.body) : "this comment"}"?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={onCancelDeleteComment}
        onConfirm={onConfirmDeleteComment}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={checklistToDelete !== null}
        title="Delete checklist"
        description={`Delete "${checklistToDelete?.title ?? "this checklist"}"?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={onCancelDeleteChecklist}
        onConfirm={onConfirmDeleteChecklist}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={checklistItemToDelete !== null}
        title="Delete checklist item"
        description={`Delete "${checklistItemToDelete?.item.title ?? "this item"}"?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={onCancelDeleteChecklistItem}
        onConfirm={onConfirmDeleteChecklistItem}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={labelToDelete !== null}
        title="Delete label"
        description={`Delete "${labelToDelete?.name ?? "this label"}" from this board and all cards?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={onCancelDeleteLabel}
        onConfirm={onConfirmDeleteLabel}
      />
      <ConfirmDialog overlayClassName="z-[90]" initialFocus="cancel"
        open={listToDelete !== null}
        title="Delete list"
        description={`Delete "${listToDelete?.name ?? "this list"}"?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={onCancelDeleteList}
        onConfirm={onConfirmDeleteList}
      />
    </>
  );
}
