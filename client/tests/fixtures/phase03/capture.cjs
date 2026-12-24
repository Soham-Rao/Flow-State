const files=require('node:fs'),paths=require('node:path')
const base=paths.resolve('../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs')
const original=files.readFileSync(base,'utf8').replaceAll('\r','')
let setup=original.slice(0,original.indexOf('for(const width of [1440,390]'))
 .replace('out=__dirname',"out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/03')")
 .replace('es.buildSync({'," (await es.build({plugins:[require('./views.cjs')],")
 .replace('write:false}).outputFiles','write:false})).outputFiles')
 .replace("alias:{","alias:{'pilot-parts':path.resolve('tests/fixtures/phase03/parts.tsx'),")
 .replace('const root=path.resolve', "await p.addStyleTag({content:fs.readFileSync('tests/fixtures/phase03/pilot.css','utf8')});const root=path.resolve")
 .replace("e=>p.errors.push", "e=>console.error(e.message)||p.errors.push")
 .replace('const data={',"if(window.rich){\n  board.members=[me,other]\n  const review={...baseLabel,id:'label-2',name:'Review',color:'blue'}\n  board.labels.push(review)\n  Object.assign(cards[0],{priority:'high',dueDate:'2026-03-11T10:00:00.000Z',labels:[baseLabel,review],assignees:[me,other],\n    checklists:[{id:'check-1',cardId:'card-1',title:'Release checks',items:['Review desktop layout','Verify keyboard shortcuts','Check phone layout'].map((title,i)=>({id:'step-'+i,checklistId:'check-1',title,isDone:i<2,position:i}))}],\n    attachments:[{id:'file-1',cardId:'card-1',originalName:'Release notes.pdf',mimeType:'application/pdf',size:88412,createdAt:baseCard.createdAt}]})\n  cards[1].coverColor='blue';cards[1].priority='low';cards[1].dueDate=null\n  cards[3].priority='high';cards[3].assignees=[other]\n  board.lists[2].cards[0].labels=[review];board.lists[2].cards[1].coverColor='blue'\n  board.lists[2].cards[2].priority='low';board.lists[2].cards[2].dueDate=null\n  messages[4].body='Here are the release notes for review. '.repeat(95)\n  messages[18].body='The new board layout is ready to review.'\n  messages[19].body='Thanks! How does it look on a phone?'\n  messages[20].body='The task title and deadline are visible together now.'\n  messages[20].reactions=[{emoji:'👍',count:2}]\n  messages[21].body='I checked the smaller layout too.'\n  messages[21].attachments=[{id:'image-1',messageId:'msg-22',originalName:'Board preview.png',mimeType:'image/png',size:7200,createdAt:baseCard.createdAt}]\n  messages[22].pilotUnread=true;messages[22].body='Can we share the updated notes today?'\n  messages[23].body='Yes. I’ll make one last pass after lunch.'\n}\nconst emitters=new Set()\nuseSocketStore.setState({subscribeThreadEvents:fn=>{emitters.add(fn);return ()=>emitters.delete(fn)}})\nwindow.deliver=()=>{data['/threads/conversations/conv-1/messages']=[...messages,{...messages[23],id:'msg-25',body:'The review is complete.',createdAt:'2026-03-12T10:29:00Z'}];emitters.forEach(fn=>fn([{payload:{conversationId:'conv-1'}}]))}\n"+'const data={')
 .replace("'/boards/users':", "'/boards/board-1/members':window.rich?[{user:me},{user:other}]:[],'/boards/users':")
 .replace('const method=opts.method', "if(key.endsWith('/image-1/download'))return fetchPreview();const method=opts.method")
 .replace('window.writes=[]', "function fetchPreview(){const c=document.createElement('canvas');c.width=420;c.height=184;const g=c.getContext('2d');g.fillStyle='#cee8ed';g.fillRect(0,0,420,184);g.fillStyle='#174553';g.font='bold 17px sans-serif';g.fillText('Product Board',16,26);for(let j=0;j<3;j++){g.fillStyle='#ffffff88';g.fillRect(14+132*j,40,124,132);for(let i=0;i<3-j;i++){g.fillStyle='white';g.fillRect(20+132*j,48+i*40,112,34);g.fillStyle='#92abb6';g.fillRect(28+132*j,56+i*40,72,4);g.fillStyle='#2e999d';g.fillRect(28+132*j,68+i*40,32,5)}}return new Promise(done=>c.toBlob(blob=>done(new Response(blob))))}window.writes=[]")
 .replace('viewport:{width,height:', 'hasTouch:width===390,viewport:{width,height:')
 .replace('await p.addScriptTag({content:code})', 'await p.evaluate(()=>window.rich=!!location.hash);await p.addScriptTag({content:code})')
const actions=original.slice(original.indexOf("for(const action of"),original.indexOf("const urls="))
.replace("p.locator('input[type=datetime-local]:visible').last()","p.getByLabel('Due date',{exact:true})")
.replace('results.actions.push({action,reject,error,...row})','results.mutations.push({action,reject,error,...row})')
const verify=original.slice(original.lastIndexOf('for(const a of results.actions)'),original.lastIndexOf('for(const r of results.routes)')).replace('results.actions','results.mutations')
const run=`
const assert=require('node:assert/strict')
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
async function check(name,fn){
 try {await fn();results.actions.push({name,pass:true})}
 catch(e){console.log(name,e.message.slice(0,400));results.actions.push({name,pass:false,error:e.message.slice(0,400)})}
 save()
}
async function dismiss(p){
 const reminders=btn(p,'Dismiss all')
 if(await reminders.count())await reminders.first().click()
}
for(const w of [1440,390]){
const p=await open(B+'#rich',w)
await dismiss(p)
await check('Edit and cancel '+w,async()=>{
const lane=p.locator('[data-list-id="list-1"] .lane>div').nth(1)
await lane.evaluate(el=>el.scrollTop=65)
const target=p.locator(card)
await target.focus()
const scroll=await lane.evaluate(el=>el.scrollTop)
await target.press('Enter')
await p.getByLabel('Due date',{exact:true}).fill('2026-03-21 16:45')
await p.keyboard.press('Tab');await p.waitForTimeout(1500)
const writes=await p.evaluate(()=>window.writes)
assert.equal(writes.filter(v=>v.dueDate==='2026-03-21T11:15:00.000Z').length,1)
await btn(p,'Delete card').click()
await btn(p,'Keep').click()
assert.equal(await p.locator('.sheet').count(),1)
await btn(p,'Close').click()
await p.waitForTimeout(200)
assert.ok(await target.evaluate(el=>document.activeElement===el),'trigger focus')
assert.equal(await lane.evaluate(el=>el.scrollTop),scroll)
assert.ok(!(await p.evaluate(()=>window.writes.some(w=>w.method==='DELETE'))))
})
await p.close()
const m=await open(B,w)
await check('Move via '+(w===390?'touch':'keyboard'),async()=>{
const move=btn(m,'Move Review release notes')
if(w===390){await move.tap();await m.getByRole('menuitem',{name:'Move to Done',exact:true}).tap()}
else {await move.focus();await move.press('Enter');await m.getByRole('menuitem',{name:'Move to Done',exact:true}).press('Enter')}
await m.waitForTimeout(400)
assert.equal(await m.locator('[data-list-id="list-2"] #card-card-1').count(),1)
assert.equal(await m.evaluate(()=>window.writes.filter(v=>v.to==='list-2').length),1)
})
await m.close()
const q=await open(T+'#rich',w)
await check('Open media '+w,async()=>{
const img=q.locator('[data-feed] img[alt="Board preview.png"]')
await img.click()
await btn(q,'Close').last().click()
})
await check('Receive and reply '+w,async()=>{
const field=q.getByPlaceholder('Write a message...').first()
await field.fill('Checking the layout')
await q.evaluate(()=>window.deliver())
await q.locator('#message-msg-25').waitFor({timeout:4500})
assert.equal(await field.inputValue(),'Checking the layout')
const row=q.locator('#message-msg-25')
await row.hover()
await row.locator('[aria-label="Open reply thread"]').click()
await q.waitForTimeout(300)
await snapshot(q,'reply-'+w)
await btn(q,'Close').last().click()
await q.waitForTimeout(350)
assert.equal(await field.inputValue(),'Checking the layout')
})
await q.close()
}
for(const width of [1440,390])for(const dark of [false,true])for(const rich of [false,true]){
const suffix=(rich?'-rich':'')+'-'+width+(dark?'-dark':'-light')
const hash=rich?'#rich':''
const p=await open(B+hash,width,dark)
await p.locator(card).waitFor()
await dismiss(p)
await snapshot(p,'board'+suffix)
if(!rich){
 await p.locator(card).evaluate(e=>e.scrollIntoView({block:'center'}))
 await snapshot(p,'lanes'+suffix)
}
await p.locator(card).click()
await snapshot(p,'card'+suffix)
if(rich){await p.locator('.edit-body').evaluate(e=>e.parentElement.scrollTop=e.parentElement.scrollHeight);await snapshot(p,'discussion'+suffix)}
await p.close()
const q=await open(T+hash,width,dark)
await q.locator('#message-msg-24').waitFor({state:'attached'})
if(rich)await q.locator('[data-feed] img').evaluate(e=>e.decode())
await q.locator('[data-feed]').evaluate(e=>e.scrollTop=e.scrollHeight)
await snapshot(q,'threads'+suffix)
await q.close()
console.log('captured',suffix)
}
for(const [width,preset] of [[820,'slate-minimal'],[390,'ember-horizon']]){
const p=await open(B+'#rich',width)
await dismiss(p)
await p.evaluate(preset=>{
  const el=document.documentElement
  el.dataset.font='merriweather';el.dataset.spacing='spacious'
  document.querySelector('.art').className='art board-bg-'+preset
},preset)
await p.evaluate(()=>document.fonts.ready.then(()=>true))
await snapshot(p,preset+'-stress')
if(width===820){
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]})
 await snapshot(p,'solid-tablet')
 assert.equal(await p.locator('.lane').first().evaluate(e=>getComputedStyle(e).backdropFilter),'none')
}
await p.locator(card).click()
await snapshot(p,'card-stress-'+width)
await p.close()
const q=await open(T,width)
await q.getByPlaceholder('Write a message...').first().fill('I checked the board.')
if(width===390)await q.setViewportSize({width,height:486})
await snapshot(q,'typing-'+width)
await q.close()
}

results.mutations=[]
${actions}
${verify}
console.log(results.actions.map(a=>[a.name,a.pass]))
if(results.actions.some(a=>!a.pass))process.exitCode=1
} finally {await browser.close()}}
main().catch(e=>{console.error(e);process.exitCode=1})
`
new Function('require','__dirname',setup+run)(require,__dirname)
