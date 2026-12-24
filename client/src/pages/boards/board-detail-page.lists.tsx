import { DndContext, DragEndEvent, DragOverEvent, DragOverlay, DragStartEvent, PointerSensor, pointerWithin, closestCenter, type CollisionDetection, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";
import { Ellipsis, GripVertical, MessageSquareText, Palette, Pencil, Plus } from "lucide-react";
import type React from "react";
import { createPortal } from "react-dom";
import { ActionMenu, ChoiceField } from "@/components/ui/choice-controls";
import { TextField } from "@/components/ui/text-field";
import { DateControl } from "@/components/ui/date-control";
import { BoardMoves, MoveList } from "./board-moves";
import type { MoveItem } from "./board-detail-page.drag";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MentionsField } from "@/components/mentions/mentions-input";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/stores/auth-store";
import { CommentNote, ListDropZone, SortableCard, SortableListContainer, isCommentMentionUnread } from "@/pages/boards/board-detail-page.components";
import { isListDragId, toListDragId } from "@/pages/boards/board-detail-page.utils";
import type { BoardCard, BoardComment, BoardList, BoardMember, ChecklistItem } from "@/types/board";
import { boardGlassPill } from "@/pages/boards/board-glass.styles";

const tints = ["Neutral", "Sky", "Mint", "Amber", "Plum"];

// Keep closest-center ordering, limited to actual pointer hits inside the scroll viewport.
// A release in the toolbar or a gap is not a drop on the nearest distant lane.
const boardCollision: CollisionDetection = args => {
  if (!args.pointerCoordinates) return closestCenter(args);
  const { x, y } = args.pointerCoordinates;
  const hits = pointerWithin(args).map(hit => hit.id);
  const lanes = args.droppableContainers.filter(item => hits.includes(item.id) && isListDragId(item.id));
  const viewport = lanes[0]?.node.current?.parentElement?.getBoundingClientRect();
  if (!viewport || x < viewport.left || x > viewport.right || y < viewport.top || y > viewport.bottom) return [];
  const cards = args.droppableContainers.filter(item => hits.includes(item.id) && !isListDragId(item.id));
  return closestCenter({ ...args, droppableContainers: isListDragId(args.active.id) || !cards.length ? lanes : cards });
};

function AddCard({ members, assignee, setAssignee, date, setDate, title, setTitle, submit }: {
  members: BoardMember[]; assignee: string; setAssignee: (value: string) => void;
  date: string; setDate: (value: string) => void; title: string; setTitle: (value: string) => void;
  submit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const [invalid, setInvalid] = useState(false);
  return <details className="lane-add" onToggle={event => {
    const panel = event.currentTarget;
    if (!panel.open) return;
    panel.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    panel.querySelector("input")?.focus({ preventScroll: true });
  }}>
    <summary><Plus size={16}/>Add card</summary>
    <form noValidate className="grid gap-3 rounded-xl bg-fs-reading p-3" onSubmit={submit}>
      <TextField label="Card title" placeholder="New card title" value={title} onChange={e => setTitle(e.target.value)}/>
      <DateControl label="Card due date" withTime value={date} onChange={setDate} onIncompleteChange={setInvalid}/>
      <ChoiceField label="Card assignee" placeholder="Assign to…" value={assignee} onChange={setAssignee}
        options={members.map(member => ({label:member.displayName || member.username || member.email,value:member.id}))}/>
      <Button material type="submit" disabled={invalid || !title.trim() || !date || !assignee}>Add Card</Button>
    </form>
  </details>;
}

export function BoardListsSection({
  nowMs,
  retentionMinutes,
  newListName,
  onNewListNameChange,
  newListDone,
  onNewListDoneChange,
  onCreateList,
  orderedLists,
  listNameDrafts,
  editingListId,
  listInputRefs,
  listSavingIds,
  onToggleListEdit,
  onListNameDraftChange,
  closeListEditor,
  cancelListEditor,
  onArchiveList,
  onDeleteList,
  onToggleDone,
  expandedListCommentGroups,
  toggleListCommentGroup,
  expandedCommentIds,
  toggleCommentExpanded,
  onToggleCommentReaction,
  onDeleteComment,
  newListCommentDrafts,
  onListCommentDraftChange,
  onCreateListComment,
  boardMembers,
  newCardTitles,
  newCardDueDates,
  newCardAssigneeIds,
  onCardTitleChange,
  onCardDueDateChange,
  onCardAssigneeChange,
  onCreateCard,
  openCardEditor,
  onToggleChecklistItem,
  expandedCardCommentGroups,
  onToggleCardCommentGroup,
  onDownloadAllAttachments,
  activeCardId,
  activeCard,
  activeList,
  onMove, onDragCancel, target,
  onDragStart,
  onDragOver,
  onDragEnd,
}: {
  nowMs: number;
  retentionMinutes: number;
  newListName: string;
  onNewListNameChange: (value: string) => void;
  newListDone: boolean;
  onNewListDoneChange: (value: boolean) => void;
  onCreateList: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  orderedLists: BoardList[];
  listNameDrafts: Record<string, string>;
  editingListId: string | null;
  listInputRefs: React.MutableRefObject<Record<string, HTMLInputElement | null>>;
  listSavingIds: Set<string>;
  onToggleListEdit: (list: BoardList) => Promise<void>;
  onListNameDraftChange: (listId: string, value: string) => void;
  closeListEditor: (list: BoardList) => Promise<void>;
  cancelListEditor: (list: BoardList) => void;
  onArchiveList: (listId: string) => Promise<void>;
  onDeleteList: (list: BoardList) => void;
  onToggleDone: (listId: string, isDoneList: boolean) => Promise<void>;
  expandedListCommentGroups: Set<string>;
  toggleListCommentGroup: (listId: string) => void;
  expandedCommentIds: Set<string>;
  toggleCommentExpanded: (commentId: string) => void;
  onToggleCommentReaction: (commentId: string, emoji: string) => void;
  onDeleteComment: (comment: BoardComment) => void;
  newListCommentDrafts: Record<string, string>;
  onListCommentDraftChange: (listId: string, value: string) => void;
  onCreateListComment: (listId: string, event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  boardMembers: BoardMember[];
  newCardTitles: Record<string, string>;
  newCardDueDates: Record<string, string>;
  newCardAssigneeIds: Record<string, string>;
  onCardTitleChange: (listId: string, value: string) => void;
  onCardDueDateChange: (listId: string, value: string) => void;
  onCardAssigneeChange: (listId: string, value: string) => void;
  onCreateCard: (listId: string, event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  openCardEditor: (card: BoardCard, checklistId?: string) => void;
  onToggleChecklistItem: (cardId: string, checklistId: string, item: ChecklistItem, nextValue: boolean) => void;
  expandedCardCommentGroups: Set<string>;
  onToggleCardCommentGroup: (cardId: string) => void;
  onDownloadAllAttachments: (card: BoardCard) => Promise<void>;
  activeCardId: string | null;
  activeCard: BoardCard | null;
  activeList: BoardList | null;
  onMove: MoveItem;
  target: string | null;
  onDragCancel: () => void;
  onDragStart: (event: DragStartEvent) => void;
  onDragOver: (event: DragOverEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
}): JSX.Element {
  const cardSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [listTintById, setListTintById] = useState<Record<string, string>>({});
  return (
    <BoardMoves.Provider value={{lists: orderedLists, move: onMove}}>
      <details className="board-add-list" onKeyDown={event => {
        if (event.key !== "Escape") return;
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}>
        <summary><Plus size={16}/>New list</summary>
        <form className="flex flex-wrap items-center gap-3" onSubmit={onCreateList}>
            <Input
              value={newListName}
              onChange={(e) => onNewListNameChange(e.target.value)}
              placeholder="List name" aria-label="List name"
              className="min-h-11 min-w-0 flex-1 border-fs-edge bg-fs-reading"
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input className="entry-consent h-5 w-5" type="checkbox" checked={newListDone} onChange={(e) => onNewListDoneChange(e.target.checked)} />
              Done list
            </label>
            <Button material type="submit" disabled={!newListName.trim()}>Add list</Button>
          </form>
      </details>
      <div className="board-lanes">
        {/* DndContext wraps all lists so cards can drag across them */}
        <DndContext
          sensors={cardSensors}
          collisionDetection={boardCollision}
          onDragCancel={onDragCancel}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
        >
          <SortableContext strategy={() => null}
            items={orderedLists.map((list) => toListDragId(list.id))}
          >
            <div className="lane-strip" aria-label="Board lists" role="region" tabIndex={0}>
              {orderedLists.map((list) => {
                const listTint = listTintById[list.id] ?? "Neutral";
                const assignedCount = currentUserId && !list.isDoneList
                  ? list.cards.filter((card) => !card.archivedAt && card.assignees?.some((assignee) => assignee.id === currentUserId)).length
                  : 0;
                const hovered = target === list.id || list.cards.some(card => card.id === target);
                return (
                  <SortableListContainer key={list.id} listId={list.id}>
                    {({ dragHandleProps }) => (
                      <Card data-fs-surface="glass" className="board-lane" data-tint={listTint} data-target={hovered || undefined}>
                        <CardHeader className="lane-heading">
                          <div className="flex items-center justify-between gap-1">
                            <CardTitle className="lane-name">
                              <span className={list.isDoneList ? "lane-dot done" : "lane-dot"}/>
                              {listNameDrafts[list.id] ?? list.name}
                              <span className="lane-count">{list.cards.length}<span className="sr-only"> cards</span></span>
                            </CardTitle>
                            <div className="lane-controls">
                              <button type="button" title={editingListId === list.id ? "Done editing" : "Edit list name"}
                                onClick={() => void onToggleListEdit(list)}><Pencil size={15}/></button>
                              <ActionMenu trigger={<button type="button" aria-label="Change list color"><Palette size={16}/></button>}
                                actions={tints.map(tint => ({label:tint, trailing:<span aria-hidden="true" className="lane-swatch" data-tint={tint}/>, onSelect: () => setListTintById(prev => ({...prev,[list.id]:tint}))}))}/>
                              <MoveList list={list}/>
                              <ActionMenu
                                trigger={<button type="button" aria-label={"More actions for " + list.name}><Ellipsis size={17}/></button>}
                                actions={[
                                  { label: "Archive list", onSelect: () => void onArchiveList(list.id) },
                                  { label: "Delete list", onSelect: () => onDeleteList(list) }
                                ]}
                              />
                              <button type="button" {...dragHandleProps} title="Drag to reorder list" aria-label={"Drag list " + list.name}
                                className="touch-none cursor-grab active:cursor-grabbing"><GripVertical size={16}/></button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="lane-scroll">
                        {editingListId === list.id && (
                          <div className="space-y-2">
                            <Input
                              aria-label="Edit list name"
                              ref={(node) => { listInputRefs.current[list.id] = node; }}
                              value={listNameDrafts[list.id] ?? list.name}
                              onChange={(e) => {
                                onListNameDraftChange(list.id, e.target.value);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") { e.preventDefault(); void closeListEditor(list); }
                                if (e.key === "Escape") { e.preventDefault(); cancelListEditor(list); }
                              }}
                            />
                            <p className="text-xs text-muted-foreground">
                              {listSavingIds.has(list.id) ? "Saving..." : "Press Enter to save. Esc to cancel."}
                            </p>
                          </div>
                        )}
                        <div className="lane-state">
                          {assignedCount > 0 && <span>{assignedCount} mine</span>}
                          <button type="button" className="underline underline-offset-2"
                            onClick={() => void onToggleDone(list.id, list.isDoneList)}>
                            {list.isDoneList ? "Mark active" : "Mark as done list"}
                          </button>
                        </div>
                        <details className="lane-notes" open={Boolean(list.comments?.length)}>
                          <summary><MessageSquareText size={14}/> Notes {list.comments?.length || ""}</summary>
                          {(() => {
                            const listComments = list.comments ?? [];
                            const showAll = expandedListCommentGroups.has(list.id);
                            const visibleComments = showAll ? listComments : listComments.slice(0, 2);
                            const hiddenComments = showAll ? [] : listComments.slice(2);
                            const hasHiddenMention = hiddenComments.some((comment) => isCommentMentionUnread(comment, currentUserId));
                            if (listComments.length === 0) {
                              return <p className="text-xs text-muted-foreground">No list notes yet.</p>;
                            }
                            return (
                              <div className="flex flex-wrap gap-1">
                                {visibleComments.map((comment) => (
                                  <CommentNote
                                    key={comment.id}
                                    comment={comment}
                                    expanded={expandedCommentIds.has(comment.id)}
                                    onToggle={() => toggleCommentExpanded(comment.id)}
                                    onReact={(emoji) => onToggleCommentReaction(comment.id, emoji)}
                                    onDelete={() => onDeleteComment(comment)}
                                    variant="compact"
                                  />
                                ))}
                                {listComments.length > 2 && (
                                  <button
                                    type="button"
                                    className={`basis-full text-[10px] underline underline-offset-2 ${hasHiddenMention ? "rounded-full border border-sky-300/60 bg-sky-500/10 px-2 py-0.5 font-semibold text-sky-600" : "text-muted-foreground"}`}
                                    onClick={() => toggleListCommentGroup(list.id)}
                                  >
                                    {showAll ? "Show less" : `Show all (${listComments.length})`}
                                  </button>
                                )}
                              </div>
                            );
                          })()}
                          <form
                            className="grid gap-2 sm:grid-cols-[1fr_auto]"
                            onSubmit={(event) => { void onCreateListComment(list.id, event); }}
                          >
                            <MentionsField
                              value={newListCommentDrafts[list.id] ?? ""}
                              onChange={(value) => onListCommentDraftChange(list.id, value)}
                              members={boardMembers}
                              placeholder="Add list note"
                              dropdownPlacement="top"
                              dropdownMaxHeightClassName="max-h-32"
                            />
                            <Button type="submit" variant="secondary" className={`gap-1 ${boardGlassPill}`}>
                              <Plus className="h-4 w-4" />
                              Note
                            </Button>
                          </form>
                        </details>
                        <div className="lane-items">
                          <SortableContext
                            items={list.cards.map((c) => c.id)}
                            strategy={() => null}
                          >
                            <div className="space-y-2">
                            {list.cards.length === 0 ? (
                              <ListDropZone listId={list.id} isCardDrag={activeCardId !== null} />
                            ) : (
                              list.cards.map((card) => (
                                <SortableCard
                                  key={card.id}
                                  highlighted={target === card.id && card.id !== activeCardId}
                                  card={card}
                                  onEdit={openCardEditor}
                                  nowMs={nowMs}
                                  retentionMinutes={retentionMinutes}
                                  onChecklistItemToggle={onToggleChecklistItem}
                                  onChecklistOpen={openCardEditor}
                                  expandedCommentIds={expandedCommentIds}
                                  onToggleComment={toggleCommentExpanded}
                                  onReact={onToggleCommentReaction}
                                  onDeleteComment={(comment) => onDeleteComment(comment)}
                                  expandedCardCommentGroups={expandedCardCommentGroups}
                                  onToggleCardCommentGroup={onToggleCardCommentGroup}
                                  onDownloadAllAttachments={onDownloadAllAttachments}
                                />
                              ))
                            )}
                            </div>
                          </SortableContext>
                        </div>
                        <AddCard members={boardMembers} title={newCardTitles[list.id] ?? ""} setTitle={value => onCardTitleChange(list.id,value)}
                          date={newCardDueDates[list.id] ?? ""} setDate={value => onCardDueDateChange(list.id,value)}
                          assignee={newCardAssigneeIds[list.id] ?? ""} setAssignee={value => onCardAssigneeChange(list.id,value)}
                          submit={event => void onCreateCard(list.id,event)}/>
                        </CardContent>
                    </Card>
                  )}
                </SortableListContainer>
              );
            })}
            </div>
          </SortableContext>
          {createPortal(
            <DragOverlay dropAnimation={{ duration: 150, easing: "ease" }} style={{pointerEvents:"none"}}>
              {(activeCard || activeList) && <div aria-hidden="true" data-fs-surface="floating" className="board-preview">
                {activeCard?.title ?? activeList?.name}
                {activeList && <p className="text-xs text-fs-muted">{activeList.cards.length} cards</p>}
              </div>}
            </DragOverlay>, document.body)}
        </DndContext>
      </div>
    </BoardMoves.Provider>
  );
}
