// Run with Node from client using Phase 00 Chrome and isolated data.
const fs=require('node:fs')
const original=fs.readFileSync('../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs','utf8').replaceAll('\r','')
const setup=original.slice(0,original.indexOf('for(const width of [1440,390]'))
 .replace('out=__dirname',"out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/06')")
 .replace('const p=await browser.newPage(', 'const p=shared ? await shared.newPage() : await browser.newPage(')
 .replace("mode='admin'){","mode='admin',shared=null){")
 .replace('viewport:{width,height:', 'hasTouch:width===390,viewport:{width,height:')
 .replace('return p}', 'p.setDefaultTimeout(4000);return p}')
 .replace('window.writes=[]',`
 const tasks=cards.map((c,i)=>({...c,boardId:board.id,boardName:'Product Board',listName:'In progress',priority:['high','medium','low'][i%3],dueDate:new Date(Date.now()+i*86400000).toISOString()}))
 const weekly={cardsCompleted:8,cardsArchived:2,cardsDeleted:0,newCards:12,newBoards:1,newLists:3}
 Object.assign(data['/dashboard/summary'],{
  assignedCards:tasks.slice(0,4),createdCards:tasks.slice(4,7),metrics:{weekly,monthly:weekly},
  announcements:[{id:'a',author:other,subject:'Release schedule',body:'The release review moves to Thursday. Please update your cards before the meeting.',createdAt:Date.now(),seenAt:null}]})
 data['/announcements/capabilities']={canSend:me.role==='admin'}
 data['/announcements/audience']={users:[other],roles:[{id:'design',name:'Design',color:'#009688'}]}
 window.writes=[]`)
async function check(open,snapshot,results,save,browser){
 const assert=require('node:assert/strict')
 for(const [width,dark] of [[390,false],[1440,true],[1440,false],[390,true]]){
  const p=await open('/',width,dark)
  const suffix='-'+width+(dark?'-dark':'-light')
  const shot=async name=>{console.log(name+suffix);await snapshot(p,name+suffix)}
  const button=name=>p.getByRole('button',{name,exact:true})
  const seen=()=>p.evaluate(()=>window.writes.filter(w=>w.key==='/announcements/seen').length)
  const row=p.getByRole('button',{name:/Release schedule/})
  await row.waitFor()
  await shot('dashboard')
  assert.equal(await seen(),0)
  await button('Next month').click()
  await button('Today').click()
  await shot('calendar')
  await row.scrollIntoViewIfNeeded()
  assert.equal(await seen(),0)
  await row.click()
  await p.getByRole('dialog').waitFor()
  await shot('announcement')
  await p.keyboard.press('Escape')
  assert.equal(await seen(),1)
  await button('New announcement').click()
  await p.getByText('Include roles',{exact:true}).waitFor()
  await shot('compose')
  await p.getByLabel('Send to everyone in the workspace').click()
  await p.getByLabel('Design',{exact:true}).first().click()
  await p.getByLabel('Subject',{exact:true}).fill('Review')
  await p.getByLabel('Body',{exact:true}).fill('Draft')
  await button('Send announcement').click()
  await p.getByRole('dialog').waitFor({state:'hidden'})
  assert.equal(await p.evaluate(()=>window.writes.filter(w=>w.key==='/announcements').length),1)
  await p.keyboard.press('Escape')
  await p.locator('a[href="/focus"]').last().click()
  await button('Start').waitFor()
  await p.evaluate(()=>scrollTo(0,0))
  await shot('focus')
  await button('Start').click()
  await p.setViewportSize({width:820,height:900})
  await button('Pause').click()
  await button('Resume').click()
  await p.goBack()
  await p.getByText('Open focus',{exact:true}).click()
  await button('Pause').waitFor()
  assert.deepEqual(p.errors,[])
  results.actions.push(suffix);save();await p.close()
 }
 const member=await open('/',320,false,'member')
 assert.equal(await member.getByText('Team invitations').count(),0)
 assert.equal(await member.getByText('New announcement').count(),0)
 await snapshot(member,'member-320')
 await member.close()
 const guest=await open('/',390,false,'guest')
 assert.equal(new URL(guest.url()).pathname,'/focus')
 await guest.close()
 const context=await browser.newContext({timezoneId:'Asia/Kolkata',locale:'en-US'})
 const a=await open('/focus',1440,false,'admin',context)
 const b=await open('/',1440,false,'admin',a.context())
 await a.getByText('Start',{exact:true}).click()
 await b.getByText('Open focus',{exact:true}).waitFor()
 const tabs=[a,b]
 await Promise.all(tabs.map(page=>page.evaluate(()=>{
   window.completions=0
   const write=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k.startsWith('flowstate:focus:')&&JSON.parse(v).history.length)window.completions++
    return write.call(this,k,v)
   }
   Date.now=()=>new Date('2026-03-12T12:01:00Z').getTime()
   document.dispatchEvent(new Event('visibilitychange'))
 })))
 await Promise.race(tabs.map(p=>p.getByText('Dismiss alarm').waitFor()))
 await a.waitForTimeout(1100)
 const counts=await Promise.all(tabs.map(p=>p.evaluate(()=>({writes:window.completions,locks:!!navigator.locks,alarms:document.querySelectorAll('[role=dialog]').length}))))
 assert.equal(counts[0].writes+counts[1].writes,1)
 assert.equal(counts[0].alarms+counts[1].alarms,1)
 results.dual=counts;save()
 await a.context().close()
 assert.ok(results.views.every(v=>v.overflow===0))
}
new Function('require','check',setup+'await check(open,snapshot,results,save,browser)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})')(require,check)
