import { createContext, useContext } from "react";
import { ArrowRightLeft } from "lucide-react";
import type { BoardCard, BoardList } from "@/types/board";
import { ActionMenu } from "@/components/ui/choice-controls";
import type { MoveItem } from "./board-detail-page.drag";
import { toListDragId } from "./board-detail-page.utils";

export const BoardMoves = createContext<{ lists: BoardList[]; move: MoveItem } | null>(null);

export function MoveCard({ card }: {card: BoardCard}) {
  const context = useContext(BoardMoves);
  if (!context) return null;
  const { lists, move } = context;
  const siblings = lists.find(list => list.id === card.listId)?.cards ?? [];
  const index = siblings.findIndex(item => item.id === card.id);
  const to = async (target: string) => {
    await move(card.id, target);
    requestAnimationFrame(() => document.getElementById("card-" + card.id)
      ?.querySelector<HTMLElement>("[aria-label^='Open card']")?.focus());
  };
  const actions = lists.flatMap((list, i) => list.id === card.listId ? [] : [{
    label: "Move to " + list.name + " · " + (i + 1), onSelect: () => to(list.id)
  }]);
  if (index > 0) actions.push({label:"Move up", onSelect: () => to(siblings[index - 1].id)});
  if (index >= 0 && index < siblings.length - 1) actions.push({label:"Move down", onSelect: () => to(siblings[index + 1].id)});
  return actions.length ? <ActionMenu trigger={<button type="button" aria-label={"Move " + card.title}>
    <ArrowRightLeft size={15}/></button>} actions={actions}/> : null;
}

export function MoveList({list}: {list: BoardList}) {
  const context = useContext(BoardMoves);
  if (!context || context.lists.length < 2) return null;
  const { lists, move } = context;
  return <ActionMenu trigger={<button type="button" aria-label={"Move list " + list.name}>
    <ArrowRightLeft size={16}/></button>}
    actions={lists.flatMap((item,i) => item.id === list.id ? [] : [{
      label: "Position " + (i + 1) + " · " + item.name, onSelect: () => move(toListDragId(list.id),item.id)
    }])}/>;
}
