import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { moveCard, reorderLists } from "@/lib/boards-api";
import { useBoardDragAndDrop } from "@/pages/boards/board-detail-page.drag";
import { toListDragId } from "@/pages/boards/board-detail-page.utils";
import type { BoardDetail } from "@/types/board";

vi.mock("@/lib/boards-api", () => ({ moveCard: vi.fn(), reorderLists: vi.fn() }));
beforeEach(() => vi.resetAllMocks());

function setup() {
  const initial = { id:"board", lists:[
    {id:"a",position:0,cards:["x","y"].map((id,position)=>({id,position,listId:"a"}))},
    {id:"b",position:1,cards:[]}
  ] } as BoardDetail;
  const setError = vi.fn();
  const { result } = renderHook(() => {
    const [board,setBoard] = useState<BoardDetail|null>(initial);
    return { board, setBoard, ...useBoardDragAndDrop({board,boardId:"board",orderedLists:board!.lists,
      setBoard,setError,triggerSavedNotice:vi.fn()}) };
  });
  const start = () => act(()=>result.current.onDragStart({active:{id:"x"}} as Parameters<typeof result.current.onDragStart>[0]));
  const drop = (id?:string) => act(()=>result.current.onDragEnd({active:{id:"x"},over:id?{id}:null} as Parameters<typeof result.current.onDragEnd>[0]));
  return { result, initial, start, drop, setError };
}

it("does not mutate on hover, cancel or outside release", async () => {
  const {result,initial,start,drop}=setup();
  start();
  act(()=>result.current.onDragOver({over:{id:toListDragId("b")}} as Parameters<typeof result.current.onDragOver>[0]));
  expect(result.current.target).toBe("b");
  expect(result.current.board).toBe(initial);
  act(result.current.onDragCancel);
  expect(result.current.target).toBeNull();
  start();
  await drop();
  expect(moveCard).not.toHaveBeenCalled();
});

it("restores the last remote state when a subsequent move fails", async () => {
  const {result,initial,start,drop,setError}=setup();
  start();
  const lists=initial.lists.map(list=>({...list,name:"Renamed"}));
  act(()=>result.current.setBoard({...initial,lists}));
  vi.mocked(moveCard).mockRejectedValueOnce(new Error("Refused"));
  await drop(toListDragId("b"));
  expect(moveCard).toHaveBeenCalledWith({cardId:"x",sourceListId:"a",destinationListId:"b",destinationIndex:0});
  expect(result.current.board?.lists).toBe(lists);
  expect(setError).toHaveBeenCalledWith("Refused");
});

it("abandons a stale drag if another user moved the card", async () => {
  const {result,initial,start,drop,setError}=setup();
  start();
  const [a,b]=initial.lists;
  act(()=>result.current.setBoard({...initial,lists:[{...a,cards:a.cards.slice(1)},{...b,cards:[{...a.cards[0],listId:"b"}]}]}));
  await drop("y");
  expect(moveCard).not.toHaveBeenCalled();
  expect(setError).toHaveBeenCalledWith(expect.stringContaining("moved"));
});

it("maps list handles back to stable IDs and rolls back a rejected reorder",async()=>{
  const {result,initial}=setup();
  vi.mocked(reorderLists).mockRejectedValueOnce(new Error("Refused"));
  await act(()=>result.current.onMove(toListDragId("a"),"b"));
  expect(reorderLists).toHaveBeenCalledWith("board",["b","a"]);
  expect(result.current.board?.lists).toBe(initial.lists);
});

it("skips redundant moves and submits the final same-lane index once", async()=>{
  const {result}=setup();
  vi.mocked(moveCard).mockRejectedValueOnce(new Error("Refused"));
  await act(()=>result.current.onMove("y","a"));
  await act(()=>result.current.onMove("x","x"));
  await act(()=>result.current.onMove("x","y"));
  expect(moveCard).toHaveBeenCalledTimes(1);
  expect(moveCard).toHaveBeenCalledWith({cardId:"x",sourceListId:"a",destinationListId:"a",destinationIndex:1});
});
