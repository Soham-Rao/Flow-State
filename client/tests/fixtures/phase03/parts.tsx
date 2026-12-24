import { memo, useMemo, useCallback, createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { flushSync } from "react-dom";
import { ActionMenu } from "@/components/ui/choice-controls";
import { ArrowRightLeft, CalendarClock, Check, ChevronDown, Menu, Plus, X, MessageSquareText, Layers3, Paperclip } from "lucide-react";
import { DateControl } from "@/components/ui/date-control";
import { ChoiceField } from "@/components/ui/choice-controls";
import type { BoardCard, BoardMember } from "@/types/board";

export { DateControl, ChoiceField, Plus, MessageSquareText, ChevronDown };

export function Brand() {
  return <span className="brand"><span><Layers3 size={20} strokeWidth={2.3}/></span>FlowState</span>;
}

export function Navigation({children}: {children: ReactNode}) {
  const [open,setOpen] = useState(false);
  return <>
    <div className="rail">{children}</div>
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="nav-toggle" aria-label="Open navigation"><Menu size={21}/></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="drawer-shade" />
        <Dialog.Content className="drawer" aria-describedby={undefined} data-fs-surface="floating">
          <Dialog.Title className="sr-only">Navigation</Dialog.Title>
          <Dialog.Close aria-label="Close navigation"><X size={18}/></Dialog.Close>
          <div onClick={event=>{if ((event.target as Element).closest("a")) setOpen(false);}}>{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}

export function Sheet({children,close}: {children:ReactNode; close:()=>void}) {
  const prior=useRef(document.activeElement);
  return <Dialog.Root open onOpenChange={v=>{if(!v) close();}}>
    <Dialog.Portal>
      <Dialog.Overlay className="sheet-shade" data-fs-surface="scrim">
        <Dialog.Content className="sheet" data-fs-surface="floating" aria-describedby={undefined}
          onEscapeKeyDown={e=>{if(e.target instanceof Element && e.target.closest("[data-mentions-open]"))e.preventDefault();}}
          onOpenAutoFocus={e=>{e.preventDefault();(e.currentTarget as HTMLElement).querySelector<HTMLInputElement>('[placeholder="Card title"]')?.focus({preventScroll:true});}}
          onCloseAutoFocus={e=>{e.preventDefault();if(prior.current instanceof HTMLElement) prior.current.focus({preventScroll:true});}}>
          <Dialog.Title className="sr-only">Edit card</Dialog.Title>{children}
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>;
}

export function Deadline({value,change}:{value:string;change:(next:string)=>void}) {
  const [invalid,setInvalid]=useState(false);
  return <div className="deadline">
    <DateControl label="Due date" value={value} withTime onChange={change} onIncompleteChange={setInvalid}/>
    {invalid && <small>Not saved</small>}
  </div>;
}

export function AddCard({members,assignee,setAssignee,date,setDate,title,setTitle,submit}:{
  members:BoardMember[];assignee:string;setAssignee:(v:string)=>void;date:string;setDate:(v:string)=>void;
  title:string;setTitle:(v:string)=>void;submit:(e:React.FormEvent<HTMLFormElement>)=>void;
}){
  const [invalid,setInvalid]=useState(false);
  return <details className="add-card"><summary><Plus size={16}/> Add card</summary>
    <form noValidate onSubmit={submit}>
      <input aria-label="New card title" placeholder="New card title" value={title} onChange={e=>setTitle(e.target.value)}/>
      <DateControl label="Card due date" value={date} withTime onChange={setDate} onIncompleteChange={setInvalid}/>
      <ChoiceField label="Card assignee" placeholder="Assign to…" value={assignee} onChange={setAssignee}
        options={members.map(m=>({label:m.displayName||m.username||m.email,value:m.id}))}/>
      <button className="primary" disabled={invalid||!title.trim()||!date||!assignee}>Add card</button>
    </form>
  </details>;
}

export function CardMeta({card,now,label,priority}:{card:BoardCard;now:number;label:string;priority:string}) {
  const late=card.dueDate && !card.doneEnteredAt && Date.parse(card.dueDate)<now;
  return <div className="task-meta">
    <span className={'level '+card.priority}><i/>{priority}</span>
    {label && <span className={late?'late':''}><CalendarClock size={14}/>{label}</span>}
    {!!card.attachments.length && <span><Paperclip size={13}/>{card.attachments.length}</span>}
    {card.doneEnteredAt && <Check size={15}/>}
  </div>;
}
type MoveEvent = {active:{id:string};over:{id:string}};
type MoveProps = {
  lists: {id:string;name:string}[];
  start:(e:MoveEvent)=>void;
  over:(e:MoveEvent)=>void;
  end:(e:MoveEvent)=>Promise<void>;
  children: ReactNode;
};
const Moves=createContext<Pick<MoveProps,"lists"> & {move:(e:MoveEvent)=>void} | null>(null);

// Reuse the actual optimistic update and rollback for a menu move in the isolated trial.
export function MoveProvider({lists,start,over,end,children}:MoveProps){
  const finish=useRef(end);
  useLayoutEffect(()=>{finish.current=end;},[end]);
  const move=useCallback(async (event:MoveEvent)=>{
    flushSync(()=>{start(event);over(event);});
    await finish.current(event);
    requestAnimationFrame(()=>document.getElementById("card-"+event.active.id)?.querySelector<HTMLElement>("[aria-label^='Open card']")?.focus());
  },[start,over]);
  const context=useMemo(()=>({lists,move}),[lists,move]);
  return <Moves.Provider value={context}>{children}</Moves.Provider>;
}

export const MoveCard=memo(function MoveCard({card}:{card:BoardCard}){
  const context=useContext(Moves);
  if(!context || context.lists.length<2)return null;
  return <ActionMenu trigger={<button type="button" className="move-card" aria-label={"Move "+card.title}><ArrowRightLeft size={14}/></button>}
    actions={context.lists.filter(list=>list.id!==card.listId).map(list=>({
      label:"Move to "+list.name,onSelect:()=>context.move({active:{id:card.id},over:{id:list.id}})
    }))}/>;
});
