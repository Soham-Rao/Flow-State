import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { PageErrorState } from "@/components/feedback/page-error-state";
import * as Dialog from "@radix-ui/react-dialog";
import { MaterialConfirmDialog as ConfirmDialog } from "@/components/ui/material-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { boardBackgroundPresets, getBoardBackgroundClass, type BoardBackgroundPreset } from "@/lib/board-backgrounds";
import { archiveBoard, createBoard, deleteBoard, getBoards, restoreBoard } from "@/lib/boards-api";
import { getDashboardSummary } from "@/lib/dashboard-api";
import { listUnreadCommentMentions } from "@/lib/mentions-api";
import { useMentionStore } from "@/stores/mentions-store";
import type { BoardBackground, BoardSummary } from "@/types/board";
import type { DashboardCardSummary } from "@/types/dashboard";
import type { CommentMentionDetail } from "@/types/mentions";
const BOARD_ARCHIVE_RETENTION_MINUTES = 7 * 24 * 60;

function getArchiveCountdownLabel(archivedAt: string | null, retentionMinutes: number, expiredLabel = "Deleting soon"): string {
  if (!archivedAt) return "";
  const archivedAtMs = new Date(archivedAt).getTime();
  if (Number.isNaN(archivedAtMs)) return "";
  const retentionMs = retentionMinutes * 60 * 1000;
  const remainingMs = retentionMs - (Date.now() - archivedAtMs);
  if (remainingMs <= 0) return expiredLabel;

  const second = 1000;
  const minute = 60 * second;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (remainingMs >= 2 * day) {
    return `${Math.ceil(remainingMs / day)}d left`;
  }
  if (remainingMs >= 2 * hour) {
    return `${Math.ceil(remainingMs / hour)}h left`;
  }
  if (remainingMs >= 2 * minute) {
    return `${Math.ceil(remainingMs / minute)}m left`;
  }
  return `${Math.max(1, Math.ceil(remainingMs / second))}s left`;
}

export function BoardsPage(): JSX.Element {
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [commentMentions, setCommentMentions] = useState<CommentMentionDetail[]>([]);
  const assignmentBadgeCount = useMentionStore((state) => state.counts?.assignments ?? 0);
  const [assignedCards, setAssignedCards] = useState<DashboardCardSummary[]>([]);

  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [boardToDelete, setBoardToDelete] = useState<BoardSummary | null>(null);
  const [boardToArchive, setBoardToArchive] = useState<BoardSummary | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [background, setBackground] = useState<BoardBackground>("teal-gradient");

  const navigate = useNavigate();
  const lastAssignmentCountRef = useRef<number | null>(null);

  const activeBoards = boards.filter((board) => !board.archivedAt);
  const archivedBoards = boards.filter((board) => Boolean(board.archivedAt));

  const assignmentsByBoard = useMemo(() => {
    const map = new Map<string, number>();
    assignedCards.forEach((card) => {
      map.set(card.boardId, (map.get(card.boardId) ?? 0) + 1);
    });
    return map;
  }, [assignedCards]);

  const mentionsByBoard = useMemo(() => {
    const map = new Map<string, CommentMentionDetail[]>();
    commentMentions.forEach((mention) => {
      const list = map.get(mention.boardId) ?? [];
      list.push(mention);
      map.set(mention.boardId, list);
    });
    for (const list of map.values()) {
      list.sort((a, b) => b.createdAt - a.createdAt);
    }
    return map;
  }, [commentMentions]);

  const loadAssignedCards = async (): Promise<void> => {
    try {
      const summary = await getDashboardSummary();
      setAssignedCards(summary.assignedCards ?? []);
    } catch {
      // ignore
    }
  };

  const loadCommentMentions = async (): Promise<void> => {
    try {
      const data = await listUnreadCommentMentions();
      setCommentMentions(data);
    } catch {
      // Silent fail; main boards list should still load.
    }
  };

  const getMentionLocation = (mention: CommentMentionDetail): string => {
    if (mention.cardTitle) {
      return `${mention.listName ?? "List"} • ${mention.cardTitle}`;
    }
    if (mention.listName) {
      return mention.listName;
    }
    return "Board comment";
  };

  const getMentionSnippet = (body: string): string => {
    const trimmed = body.trim();
    if (trimmed.length <= 80) return trimmed;
    return `${trimmed.slice(0, 80)}…`;
  };

  const loadBoards = async (showLoading = false): Promise<void> => {
    if (showLoading) {
      setLoading(true);
    }

    setError(null);

    try {
      const data = await getBoards();
      setBoards(data);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Failed to load boards";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBoards(true);
  }, []);

  useEffect(() => {
    void loadCommentMentions();
    const interval = window.setInterval(() => {
      void loadCommentMentions();
    }, 3000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    void loadAssignedCards();
    const interval = window.setInterval(() => {
      void loadAssignedCards();
    }, 10000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (lastAssignmentCountRef.current === assignmentBadgeCount) return;
    lastAssignmentCountRef.current = assignmentBadgeCount;
    void loadAssignedCards();
  }, [assignmentBadgeCount]);

  const resetCreateForm = (): void => {
    setCreateError(null);
    setName("");
    setDescription("");
    setBackground("teal-gradient");
  };

  const onCreateBoard = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (creating) return;
    if (name.trim().length < 2) {
      setCreateError("Board name must be at least 2 characters.");
      return;
    }

    try {
      setCreating(true);
      const created = await createBoard({
        name: name.trim(),
        description: description.trim(),
        background
      });

      resetCreateForm();
      setIsCreateOpen(false);
      navigate(`/boards/${created.id}`);
    } catch (createError) {
      const message = createError instanceof Error ? createError.message : "Failed to create board";
      setCreateError(message);
    } finally {
      setCreating(false);
    }
  };

  const confirmDeleteBoard = async (): Promise<void> => {
    if (!boardToDelete) {
      return;
    }

    try {
      await deleteBoard(boardToDelete.id);
      setBoards((current) => current.filter((board) => board.id !== boardToDelete.id));
      setBoardToDelete(null);
      setError(null);
    } catch (deleteError) {
      const message = deleteError instanceof Error ? deleteError.message : "Failed to delete board";
      setError(message);
    }
  };

  const confirmArchiveBoard = async (): Promise<void> => {
    if (!boardToArchive) {
      return;
    }

    try {
      await archiveBoard(boardToArchive.id);
      setBoardToArchive(null);
      await loadBoards();
      setError(null);
    } catch (archiveError) {
      const message = archiveError instanceof Error ? archiveError.message : "Failed to archive board";
      setError(message);
    }
  };

  const onRestoreBoard = async (boardId: string): Promise<void> => {
    try {
      await restoreBoard(boardId);
      await loadBoards();
      setError(null);
    } catch (restoreError) {
      const message = restoreError instanceof Error ? restoreError.message : "Failed to restore board";
      setError(message);
    }
  };

  return (
    <>
      <div data-fs-surface="canvas" className="board-directory fs-workbench space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Boards</h1>
          <Button material type="button" onClick={() => setIsCreateOpen(true)}>New board</Button>
        </header>
        {error && <PageErrorState title="Unable to load boards" message={error} onRetry={() => void loadBoards(true)}/>}
        {loading ? <p role="status">Loading boards...</p> : <>
          <section>
            <h2 className="mb-3 font-semibold">Active boards <span className="text-fs-muted">{activeBoards.length}</span></h2>
            {!activeBoards.length && <p className="rounded-xl border border-dashed border-fs-edge p-5 text-sm">
              {archivedBoards.length ? "All current boards are archived. Restore one below or create a new board." : "No active boards yet. Create your first board to start organizing lists and tasks."}
            </p>}
            <div className="directory-grid">
              {activeBoards.map(board => {
                const assigned = assignmentsByBoard.get(board.id) ?? 0;
                const mentions = mentionsByBoard.get(board.id) ?? [];
                return <Card key={board.id} className="directory-board">
                  <Link className="fs-focus block" to={`/boards/${board.id}`}>
                    <div className={`h-20 ${getBoardBackgroundClass(board.background)}`}/>
                    <CardHeader className="p-4">
                      <CardTitle className="text-lg">{board.name}</CardTitle>
                      <CardDescription className="line-clamp-2">{board.description ?? "No description"}</CardDescription>
                    </CardHeader>
                  </Link>
                  <CardContent className="mt-auto space-y-3 p-4 pt-0">
                    <p className="text-sm text-fs-muted">{board.listCount} lists{assigned > 0 && " · " + assigned + " assigned to you"}</p>
                    {mentions.length > 0 && <details>
                      <summary className="cursor-pointer text-sm font-medium text-fs-action">{mentions.length} mentions</summary>
                      {mentions.map(mention => <Link key={mention.commentId} to={`/boards/${board.id}#comment-${mention.commentId}`}
                        className="block border-b border-fs-divider py-2 text-sm">
                        <strong>{getMentionLocation(mention)}</strong><p>{getMentionSnippet(mention.body)}</p>
                      </Link>)}
                    </details>}
                    <div className="flex flex-wrap items-center gap-1 border-t border-fs-divider pt-2">
                      <Link className="fs-tool mr-auto text-fs-action" to={`/boards/${board.id}`}>Open</Link>
                      <Button material variant="ghost" size="sm" onClick={() => setBoardToArchive(board)}>Archive</Button>
                      <Button material variant="ghost" size="sm" className="text-fs-danger" onClick={() => setBoardToDelete(board)}>Delete</Button>
                    </div>
                  </CardContent>
                </Card>;
              })}
            </div>
          </section>
          {archivedBoards.length > 0 && <section className="border-t border-fs-divider pt-5">
            <h2 className="font-semibold">Archived boards</h2>
            <p className="mb-3 text-sm text-fs-muted">Archived boards auto-delete after 7 days unless restored.</p>
            {archivedBoards.map(board => <div key={board.id} data-fs-surface="glass"
              className="mb-2 flex flex-wrap items-center gap-3 rounded-xl border border-fs-divider p-3">
              <div className={`h-12 w-16 rounded-lg ${getBoardBackgroundClass(board.background)}`}/>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{board.name}</h3>
                <p className="text-sm text-fs-muted">{board.description ?? "No description"}</p>
                <p className="text-xs text-fs-warning">Archived {board.archivedAt && new Date(board.archivedAt).toLocaleDateString()} · {getArchiveCountdownLabel(board.archivedAt, BOARD_ARCHIVE_RETENTION_MINUTES)}</p>
              </div>
              <Button material variant="secondary" onClick={() => void onRestoreBoard(board.id)}>Restore</Button>
            </div>)}
          </section>}
        </>}
        <Dialog.Root open={isCreateOpen} onOpenChange={open => {setIsCreateOpen(open); if (!open) resetCreateForm();}}>
          <Dialog.Portal>
            <Dialog.Overlay data-fs-surface="scrim" className="fixed inset-0 z-[70] grid place-items-center p-3">
              <Dialog.Content data-fs-surface="floating" className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl p-5">
                <Dialog.Title className="text-xl font-semibold">Create board</Dialog.Title>
                <Dialog.Description className="mb-4 mt-1 text-sm text-fs-muted">Choose a name, short description, and visual background.</Dialog.Description>
                <form noValidate className="space-y-4" onSubmit={onCreateBoard}>
                  <TextField label="Board name" placeholder="Board name" value={name} onChange={e => setName(e.target.value)} required minLength={2}/>
                  <label className="grid gap-1 text-sm font-medium">Description (optional)
                    <textarea className="fs-focus min-h-20 rounded-lg border border-fs-edge bg-fs-reading p-3 text-base"
                      value={description} maxLength={500} onChange={e => setDescription(e.target.value)}/>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {boardBackgroundPresets.map((preset: BoardBackgroundPreset) => (
                      <button type="button" key={preset.id} aria-pressed={background === preset.id}
                        className="fs-focus overflow-hidden rounded-lg border border-fs-divider text-left aria-pressed:ring-2 aria-pressed:ring-fs-action"
                        onClick={() => setBackground(preset.id)}>
                        <div className={`h-12 ${preset.className}`}/>
                        <p className="p-2 text-xs">{preset.label}</p>
                      </button>
                    ))}
                  </div>
                  {createError && <p role="alert" className="text-sm text-fs-danger">{createError}</p>}
                  <div className="flex justify-end gap-2">
                    <Dialog.Close asChild><Button material type="button" variant="ghost">Cancel</Button></Dialog.Close>
                    <Button material type="submit" pending={creating}>Create</Button>
                  </div>
                </form>
              </Dialog.Content>
            </Dialog.Overlay>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      <ConfirmDialog
        open={boardToArchive !== null}
        title="Archive board"
        description={`Archive "${boardToArchive?.name ?? "this board"}"? You can restore it for 7 days.`}
        confirmLabel="Archive"
        cancelLabel="Cancel"
        onCancel={() => setBoardToArchive(null)}
        onConfirm={() => {
          void confirmArchiveBoard();
        }}
      />
      <ConfirmDialog
        open={boardToDelete !== null}
        title="Delete board"
        description={`Delete "${boardToDelete?.name ?? "this board"}" and all of its lists?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onCancel={() => setBoardToDelete(null)}
        onConfirm={() => {
          void confirmDeleteBoard();
        }}
      />
    </>
  );
}
