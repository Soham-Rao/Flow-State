// Run with Node from client using Phase 00 Chrome and isolated data.
const fs=require('node:fs')
const original=fs.readFileSync('../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs','utf8').replaceAll('\r','')
const setup=original.slice(0,original.indexOf('for(const width of [1440,390]'))
 .replace('out=__dirname',"out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/07a')")
 .replace('const p=await browser.newPage(', 'const p=shared ? await shared.newPage() : await browser.newPage(')
 .replace("mode='admin'){","mode='admin',shared=null){")
 .replace('viewport:{width,height:', 'hasTouch:width===390,viewport:{width,height:')
 .replace('return p}', 'p.setDefaultTimeout(4000);return p}')

 .replace('window.writes=[]', "board.listCount=3;data['/boards/board-1/members']=[me,other].map(user=>({user,overrides:[],effectivePermissions:{}}));data['/boards'].push({...board,id:'old',name:'Spring launch',archivedAt:new Date().toISOString()});window.writes=[]")
 .replace("if(key==='/boards/cards/move')result={...body,sourceCards:cards.slice(1,6),destinationCards:[{...cards[0],listId:'list-2'}]}",`
 if(key==='/boards/cards/move'){
 const source=board.lists.find(l=>l.id===body.sourceListId),dest=board.lists.find(l=>l.id===body.destinationListId)
 const [item]=source.cards.splice(source.cards.findIndex(c=>c.id===body.cardId),1)
 dest.cards.splice(body.destinationIndex,0,{...item,listId:dest.id})
 for(const lane of [source,dest])lane.cards=lane.cards.map((c,position)=>({...c,position}))
 result={...body,sourceCards:source.cards,destinationCards:dest.cards}
 }else if(key.endsWith('/lists/reorder')){
 result=board.lists=body.listIds.map((id,position)=>({...board.lists.find(l=>l.id===id),position}))
 }else if(key==='/boards'){result={...board,...body,id:'new'};data['/boards/new']=result}
 else if(key.endsWith('/restore')||key.endsWith('/archive')){
 result=data['/boards'].find(b=>key.split('/')[2]===b.id)
 result.archivedAt=key.endsWith('/restore')?null:new Date().toISOString()
 }else if(method==='DELETE'){data['/boards']=data['/boards'].filter(b=>key!=='/boards/'+b.id);result={message:'Removed'}}
 `)
 .replace("board.listCount=3;", "Object.assign(board,JSON.parse(localStorage.getItem('saved')||'{}'));board.listCount=3;")
 .replace("return Response.json({success:true,data:result})","localStorage.setItem('saved',JSON.stringify(board));return Response.json({success:true,data:result})")
 .replace("await p.addScriptTag({content:code})","p.remount=async()=>{await p.reload();await p.addStyleTag({content:css});await p.evaluate(()=>{window.mode='admin';window.getDocs=()=>({})});await p.addScriptTag({content:code})};await p.addScriptTag({content:code})")
async function check(open,snapshot,results,save,B,card){
 const assert=require('node:assert/strict')
 for(const width of [390,1440])for(const dark of [false,true]){
 const p=await open(B,width,dark)
 await p.locator(card).waitFor()
 await snapshot(p,'board-'+width+(dark?'-dark':'-light'))
 assert.deepEqual(p.errors,[])
 await p.close()
 }
 for(const width of [1440,390]){
 const phone=width===390
 const q=await open('/boards',width,phone)
 const button=name=>q.getByRole('button',{name,exact:true})
 await button('Restore').waitFor()
 await snapshot(q,'directory-'+width)
 for(const action of ['Archive','Delete']){
 await button(action).click()
 await q.getByRole('alertdialog').or(q.getByRole('dialog')).first().waitFor()
 await q.keyboard.press('Escape')
 }
 assert.equal(await q.evaluate(()=>writes.length),0)
 await button('Restore').click()
 await q.locator('.directory-board').nth(1).waitFor()
 const confirm=async action=>{
 await button(action).last().click()
 await q.locator('[role=alertdialog],[role=dialog]').getByRole('button',{name:action,exact:true}).click()
 }
 await confirm('Archive')
 await button('Restore').waitFor()
 await button('Restore').click()
 await q.locator('.directory-board').nth(1).waitFor()
 await confirm('Delete')
 await q.locator('.directory-board').nth(1).waitFor({state:'detached'})
 await button('New board').click()
 await q.getByPlaceholder('Board name').fill('Planning')
 await button('Create').click()
 await q.waitForURL('**/boards/new')
 assert.equal(await q.evaluate(()=>writes.length),5)
 assert.deepEqual(q.errors,[])
 await q.close()
 const denied=await open('/boards',width,false,'member')
 assert.equal(await denied.locator('.directory-board').count(),0)
 assert.ok(!denied.url().endsWith('/boards'))
 await denied.close()
 const detail=await open('/boards',width,false)
 await detail.getByRole('link',{name:'Open',exact:true}).first().click()
 await detail.locator(card).waitFor()
 const add=detail.locator('[data-list-id="list-1"] .lane-add')
 await add.locator('summary').click()
 await add.getByPlaceholder('New card title').fill('Test title')
 await add.getByRole('combobox').click()
 await detail.getByRole('option').first().click()
 await add.getByRole('button',{name:'Add Card'}).scrollIntoViewIfNeeded()
 await snapshot(detail,'add-'+width)
 await detail.locator(card).scrollIntoViewIfNeeded()
 const box=await detail.locator(card+' .task-title').boundingBox()
 const x=box.x+16,y=box.y+8
 if(phone)await detail.touchscreen.tap(x,y)
 else{await detail.mouse.move(x,y);await detail.mouse.down();await detail.mouse.move(x+3,y);await detail.mouse.up()}
 await detail.getByPlaceholder('Card title',{exact:true}).first().waitFor()
 assert.equal(await detail.evaluate(()=>writes.length),0)
 await detail.close()
 const p=await open(B,width,false)
 const lane=i=>'[data-list-id="list-'+i+'"]'
 const first='#card-card-1 [aria-label="Drag to reorder"]'
 const list=lane(1)+' [title="Drag to reorder list"]'
 const cdp=await p.context().newCDPSession(p)
 const point=async(sel)=>{const b=await p.locator(sel).first().boundingBox();return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)]}
 const input=async(type,x,y)=>phone?cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:['End','Cancel'].includes(type)?[]:[{x,y}]}):type==='Start'?(await p.mouse.move(x,y),p.mouse.down()):type==='Move'?p.mouse.move(x,y,{steps:5}):p.mouse.up()
 const start=async sel=>{const [x,y]=await point(sel)
 await input('Start',x,y);await input('Move',x-3,y);assert.equal(await p.locator('.board-preview').count(),0)
 await input('Move',x-14,y);await input('Move',x-24,y)
 await p.locator('.board-preview').waitFor()
 assert.equal(await p.locator('.board-preview :is(button,input,a)').count(),0)}
 const finish=async()=>{await input('End');await p.waitForTimeout(380)}
 await start(first);await input('Move',120,75);await finish()
 await start(first);if(phone)await input('Cancel');else{await p.keyboard.press('Escape');await p.mouse.up()}
 await p.waitForTimeout(300)
 assert.equal(await p.evaluate(()=>writes.length),0)
 await start(first);await input('Move',...await point('#card-card-2 [aria-label^="Move "]'));await finish()
 assert.equal(await p.locator(lane(1)+' [data-card-id]').first().getAttribute('data-card-id'),'card-2')
 async function across(sel){
 await p.locator('.lane-strip').evaluate(e=>e.scrollLeft=0)
 await p.waitForTimeout(150)
 await start(sel)
 if(phone){await input('Move',373,370);await p.waitForFunction(()=>document.querySelector('.lane-strip').scrollLeft>200)}
 const b=await p.locator(lane(2)).boundingBox()
 await input('Move',Math.min(260+(phone?0:600),Math.round(b.x+b.width/2)),Math.round(b.y+125))
 await p.locator(lane(2)+' [data-target]').waitFor()
 await p.waitForTimeout(130);await p.locator(lane(2)+' [data-target]').waitFor();await finish()}
 await across(first)
 await p.locator(lane(2)+' #card-card-1').waitFor()
 await across(list); console.log(width,await p.evaluate(()=>writes.map(w=>w.key)))
 const order=()=>p.locator('[data-list-id]').evaluateAll(es=>es.map(e=>e.dataset.listId))
 assert.deepEqual(await order(),['list-2','list-1','list-3'])
 const moves=await p.evaluate(()=>writes)
 assert.equal(moves.length,3)
 await p.remount()
 await p.locator(lane(2)+' #card-card-1').waitFor()
 assert.deepEqual(await order(),['list-2','list-1','list-3'])
 await p.evaluate(()=>window.rejectWrite=true)
 const move=p.locator('#card-card-1 [aria-label^="Move "]')
 if(phone)await move.tap();else await move.press('Enter')
 await p.getByRole('menuitem').first().waitFor()
 await snapshot(p,'move-'+width)
 await p.keyboard.press('Home');await p.keyboard.press('Enter')
 await p.getByText('Fixture refused change').first().waitFor()
 await p.locator(lane(2)+' #card-card-1').waitFor()
 assert.equal(await p.evaluate(()=>writes.length),1)
 assert.deepEqual(p.errors,[])
 results.actions.push({width,moves,reloaded:true,rejected:true})
 save();await p.close()
 }
 assert.ok(results.views.every(v=>v.overflow===0))
}
new Function('require','check',setup+'await check(open,snapshot,results,save,B,card)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})')(require,check)
