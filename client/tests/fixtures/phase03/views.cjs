// Only the fixture bundler applies these view substitutions. Fail if a source anchor changes.
const fs=require('node:fs'),path=require('node:path')
module.exports={name:'phase03',setup(build){
 build.onLoad({filter:/[\\/]src[\\/].*\.tsx$/},({path:file})=>{
 const name=path.basename(file,'.tsx')
 let s=fs.readFileSync(file,'utf8').replaceAll('\r','')
 function swap(a,b){
  if(!s.includes(a))throw Error(name+' missing '+a)
  s=s.replace(a,()=>b)
 }
 function span(a,b,text){
  const i=s.indexOf(a),j=s.indexOf(b,i+a.length)
  if(i<0||j<0)throw Error(name+' missing '+a+' or '+b)
  s=s.slice(0,i)+text+s.slice(j)
 }
 // Keep pilot anchors tied to their original board layouts.
 if(['view','header','lists','components','card-modal','dialogs'].some(part=>name==='board-detail-page.'+part)){
  s=require('node:child_process').execFileSync('git',['show','6fb61fd:client/src/pages/boards/'+name+'.tsx'],{encoding:'utf8'}).replaceAll('\r','')
 }
 if(['threads-page','threads-page.message-list','threads-page.reply-drawer','threads-page.composer'].includes(name)){
  s=require('node:child_process').execFileSync('git',['show','6fb61fd:client/src/pages/'+name+'.tsx'],{encoding:'utf8'}).replaceAll('\r','')
 }
 switch(name){
 case 'app-shell':
  // Replay the historical pilot against its original shell.
  s=require('node:child_process').execFileSync('git',['show','6fb61fd:client/src/components/layout/app-shell.tsx'],{encoding:'utf8'}).replaceAll('\r','')
  swap('<div className="min-h-screen bg-[radial','<div data-fs-surface="canvas" className="pilot min-h-screen bg-[radial')
  span('<div className="group/sidebar">','<aside','<P.Navigation>')
  span('</aside>','<main','</aside></P.Navigation>')
  span('<NavLink to="/" className="text-xl','</NavLink>','<NavLink to="/"><P.Brand/>')
  span('<Button variant="secondary" size="sm" className="gap-2 border border-black/10 bg-white/70','</Button>','<Button className="shortcut">Cmd+K')
  swap('<header className="sticky','<header data-fs-surface="glass" className="sticky')
  swap('to="/threads?tab=channels"', 'aria-current={threadsTab==="channels"?"page":"false"} to="/threads?tab=channels"')
  swap('to="/threads?tab=dms"', 'aria-current={threadsTab==="dms"?"page":"false"} to="/threads?tab=dms"')
  swap('setMenuOpen((open) => !open)}','setMenuOpen((open) => !open)} data-initials={displayName.split(" ").map(v=>v[0]).join("").slice(0,2)}')
  swap('<span>{displayName}</span>','<span className="initials">{displayName.slice(0,1)}</span><span>{displayName}</span>')
  break
 case 'board-detail-page.view':
  swap('<div className={`-mx-4','<div className={`board -mx-4')
  break
 case 'board-detail-page.header':
  swap('h-28 rounded-xl','art h-28 rounded-xl')
  swap('flex flex-col gap-4 md:flex-row','board-title flex flex-col gap-4 md:flex-row')
  swap('<div className="space-y-2">','<div className="board-notes space-y-2">')
  break
 case 'board-detail-page.lists':
  swap('<DndContext','<P.MoveProvider lists={orderedLists} start={onDragStart} over={onDragOver} end={onDragEnd}><DndContext')
  swap('</DndContext>','</DndContext></P.MoveProvider>')
  swap('<Card className={boardGlassCard}>','<details className="create-list"><summary><P.Plus size={16}/>New list</summary><Card className={boardGlassCard}>')
  swap('</Card>\n      <div>', '</Card></details>\n      <div className="lanes">')
  swap('className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"','className="lane-grid"')
  swap('<Card className={`flex max-h-', '<Card data-fs-surface="glass" className={`lane flex max-h-')
  swap('<CardTitle className="text-base font-semibold">','<CardTitle className="text-base font-semibold"><i className={list.isDoneList?"done":"active"}/>')
  swap('{assignedCount > 0 && (','{(')
  swap('{assignedCount}', '{list.cards.length}')
  swap('<span className="rounded-full bg-sky-500/90','<span title={assignedCount+" assigned to you"} className="rounded-full bg-sky-500/90')
  swap('Toggle\n                          </button>', '{list.isDoneList?"Mark active":"Mark as done list"}\n                          </button>')
  swap('<div className="flex items-center justify-between text-xs text-muted-foreground">','<div className="lane-state flex items-center justify-between text-xs text-muted-foreground">')
  span('<div className="space-y-2">\n                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Notes','{(() =>','<details className="list-notes" open={!!list.comments?.length}><summary><P.MessageSquareText size={14}/>Notes {list.comments?.length||""}</summary>')
  span('</form>\n                        </div>\n                        <div className="space-y-2">','<SortableContext','</form></details><div className="tasks">')
  span('<form\n                          className="grid gap-2"','</CardContent>',`<P.AddCard members={boardMembers} title={newCardTitles[list.id]??""} setTitle={v=>onCardTitleChange(list.id,v)}
    date={newCardDueDates[list.id]??""} setDate={v=>onCardDueDateChange(list.id,v)}
    assignee={newCardAssigneeIds[list.id]??""} setAssignee={v=>onCardAssigneeChange(list.id,v)}
    submit={e=>void onCreateCard(list.id,e)}/>`)
  break
 case 'board-detail-page.components':
  swap('className={`group relative flex items-start gap-2 rounded-md','data-fs-surface="reading" data-cover={card.coverColor} className={`task group relative flex items-start gap-2 rounded-md')
  swap('{card.attachments.length > 0 && onDownloadAllAttachments && (','<P.MoveCard card={card}/>{card.attachments.length > 0 && onDownloadAllAttachments && (')
  swap('<p className="line-clamp-2 text-sm font-semibold text-foreground">{card.title}</p>','<p className="task-title">{card.title}</p>')
  span('<p className="text-[10px] uppercase tracking-wide text-muted-foreground">Highlights','{card.doneEnteredAt && retentionMinutes','<div className="meta-row"><P.CardMeta card={card} now={nowMs} label={dueLabel} priority={getPriorityLabel(card.priority)}/>')
  break
 case 'board-detail-page.card-modal':
  span('    <div\n      className={`fixed inset-0','      <Card\n','    <P.Sheet close={closeCardEditor}>\n')
  swap('</Card>\n    </div>','</Card></P.Sheet>')
  swap('<CardTitle>Edit Card</CardTitle>', '<CardTitle>Card details</CardTitle>')
  swap('<p className="text-xs text-muted-foreground">Title</p>','')
  swap('placeholder="Card title"','aria-label="Card title" placeholder="Card title"')
  swap('placeholder="Describe the task"', 'aria-label="Description" placeholder="Describe the task"')
  span('<label className="space-y-1 text-sm">','<div className="space-y-3">',`<div className="priority"><span>Priority</span>
   <P.ChoiceField label="Priority" value={cardDraft.priority} options={["low","medium","high","urgent"].map(value=>({value,label:value[0].toUpperCase()+value.slice(1)}))} onChange={priority=>onCardDraftChange(c=>({...c,priority}))}/></div>
   <P.Deadline value={cardDraft.dueDate} change={dueDate=>onCardDraftChange(c=>({...c,dueDate}))}/></div>`)
  // Keep the same handlers and controlled fields. Group related sections independently of content height.
  const cuts=['<div className="flex flex-wrap gap-1">','<div className="grid gap-3 sm:grid-cols-2">','<div className="space-y-3">','<div className="space-y-3">','<div className="space-y-3">','<div className="space-y-3">','<div className="space-y-3">','<div className="space-y-3">','</CardContent>']
  let cursor=s.indexOf('placeholder="Card title"')
  const pos=cuts.map(c=>{cursor=s.indexOf(c,cursor+1);if(cursor<0)throw Error(c);return cursor})
  const block=i=>s.slice(pos[i],pos[i+1])
  s=s.slice(0,pos[0])+'<div className="edit-body"><section>'+block(0)+block(5)+block(7)+block(6)+'</section><aside>'+block(1)+block(3)+block(4)+block(2)+'</aside></div>'+s.slice(pos[8])
  break
 case 'board-detail-page.dialogs':
  swap('import { ConfirmDialog } from "@/components/ui/confirm-dialog"','import { MaterialConfirmDialog as ConfirmDialog } from "@/components/ui/material-dialog"')
  break
 case 'threads-page':
  swap('<div className="relative flex h-[calc(100vh-5.25rem)]','<div className="chat relative flex h-[calc(100vh-5.25rem)]')
  swap('ref={listPanelRef}','data-panel="conversations" ref={listPanelRef}')
  break
 case 'threads-page.message-list':
  swap('onDoubleClick={() => onSetImagePreview','onClick={() => onSetImagePreview')
  swap('ref={messageListRef}','data-feed="" ref={messageListRef}')
  swap('data-message-id={message.id}', 'data-mine={isMine} data-message-id={message.id}')
  swap('className={`min-w-0 flex-1 rounded-2xl border px-4 py-3','className={`bubble min-w-0 flex-1 rounded-2xl border px-4 py-3')
  swap('{replyBlock}', '<div className="byline"><strong>{isMine?"You":message.author.displayName||message.author.name}</strong><time>{formatTime(message.createdAt)}</time></div>{replyBlock}')
  swap('{showDate && (','{message.pilotUnread && <div className="unread">New messages</div>}{showDate && (')
  break
 case 'threads-page.reply-drawer':swap('<div className="absolute inset-0 z-20">','<div data-replies="" className="absolute inset-0 z-20">');break
 case 'threads-page.composer':swap('className="sticky bottom-0 rounded-xl','className="composer sticky bottom-0 rounded-xl');break
 default:return
 }
 return {contents:'import * as P from "pilot-parts";\n'+s,loader:'tsx',resolveDir:path.dirname(file)}
 })
}}
