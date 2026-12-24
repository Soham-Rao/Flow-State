import { arrayMove } from "@dnd-kit/sortable";
import { useRef, useState } from "react";
import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import { moveCard, reorderLists } from "@/lib/boards-api";
import {
  fromListDragId,
  isListDragId,
  normalizeDragOverId,
  sortBoardListsWithCards,
  sortCardsByPosition,
} from "@/pages/boards/board-detail-page.utils";
import type { BoardDetail, BoardList } from "@/types/board";

export type MoveItem = (id: string, target: string) => Promise<void>;

export function useBoardDragAndDrop({
  board,
  boardId,
  orderedLists,
  setBoard,
  setError,
  triggerSavedNotice,
}: {
  board: BoardDetail | null;
  boardId: string | undefined;
  orderedLists: BoardList[];
  setBoard: React.Dispatch<React.SetStateAction<BoardDetail | null>>;
  setError: (message: string | null) => void;
  triggerSavedNotice: () => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const saving = useRef(false);
  const source = useRef<string | undefined>(undefined);
  const activeCardId = active && !isListDragId(active) ? active : null;
  const activeList = active && isListDragId(active)
    ? orderedLists.find(list => list.id === fromListDragId(active)) ?? null : null;
  const activeCard = activeCardId
    ? orderedLists.flatMap(list => list.cards).find(card => card.id === activeCardId) ?? null : null;

  // Preview only. A remote refresh during the gesture must not be replaced by a drag snapshot.
  const onDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    source.current = orderedLists.find(list => list.cards.some(card => card.id === id))?.id;
    setActive(id);
  };
  const onDragOver = (event: DragOverEvent) => {
    setTarget(event.over ? normalizeDragOverId(String(event.over.id)) : null);
  };
  const onDragCancel = () => {
    source.current = undefined;
    setActive(null);
    setTarget(null);
  };

  const onMove: MoveItem = async (id, targetId) => {
    if (!board || !boardId || id === targetId || saving.current) return;
    const destination = orderedLists.find(list => list.id === targetId || list.cards.some(card => card.id === targetId));
    if (!destination) return;
    const previous = board.lists;
    let optimistic: BoardList[];
    let persist: () => Promise<BoardList[]>;
    if (isListDragId(id)) {
      const from = orderedLists.findIndex(list => list.id === fromListDragId(id));
      const to = orderedLists.indexOf(destination);
      if (from < 0 || from === to) return;
      optimistic = arrayMove(orderedLists, from, to).map((list, position) => ({ ...list, position }));
      persist = async () => sortBoardListsWithCards(await reorderLists(boardId, optimistic.map(list => list.id)));
    } else {
      const origin = orderedLists.find(list => list.cards.some(card => card.id === id));
      if (!origin) return;
      const oldIndex = origin.cards.findIndex(card => card.id === id);
      const moving = origin.cards[oldIndex];
      const cards = destination.cards.filter(card => card.id !== id);
      const overIndex = destination.cards.findIndex(card => card.id === targetId);
      const destinationIndex = overIndex < 0 ? cards.length : overIndex;
      if (origin === destination && oldIndex === destinationIndex) return;
      cards.splice(destinationIndex, 0, { ...moving, listId: destination.id });
      optimistic = orderedLists.map(list => {
        if (list !== origin && list !== destination) return list;
        const next = list === destination ? cards : list.cards.filter(card => card.id !== id);
        return { ...list, cards: next.map((card, position) => ({ ...card, position })) };
      });
      persist = async () => {
        const moved = await moveCard({ cardId: id, sourceListId: origin.id, destinationListId: destination.id, destinationIndex });
        return optimistic.map(list => {
          if (list.id === moved.sourceListId) return { ...list, cards: sortCardsByPosition(moved.sourceCards) };
          if (list.id === moved.destinationListId) return { ...list, cards: sortCardsByPosition(moved.destinationCards) };
          return list;
        });
      };
    }
    saving.current = true;
    setBoard(current => current?.lists === previous ? { ...current, lists: optimistic } : current);
    try {
      const saved = await persist();
      setBoard(current => current?.lists === optimistic ? { ...current, lists: saved } : current);
      setError(null);
      triggerSavedNotice();
    } catch (error) {
      setBoard(current => current?.lists === optimistic ? { ...current, lists: previous } : current);
      setError(error instanceof Error ? error.message : "Could not save this move.");
    } finally {
      saving.current = false;
    }
  };

  const onDragEnd = async (event: DragEndEvent) => {
    const id = String(event.active.id);
    const original = source.current;
    onDragCancel();
    if (!event.over) return;
    if (!isListDragId(id) && !orderedLists.find(list => list.id === original)?.cards.some(card => card.id === id)) {
      setError("This card moved while you were dragging it. Check its new location and try again.");
      return;
    }
    await onMove(id, normalizeDragOverId(String(event.over.id)));
  };

  return { activeCardId, activeCard, activeList, target, onMove, onDragStart, onDragOver, onDragEnd, onDragCancel };
}
