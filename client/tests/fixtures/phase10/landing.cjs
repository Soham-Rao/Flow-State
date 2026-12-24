const fs=require("node:fs")
const base=fs.readFileSync("../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs","utf8").replaceAll("\r","")
const setup=base.slice(0,base.indexOf("for(const width of [1440,390]"))
 .replace("out=__dirname","out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/refinement')")
 .replace("viewport:{width,height:", "hasTouch:true,viewport:{width,height:")
 .replace("window.mode=mode;", "window.mode=mode;localStorage.setItem('flowstate:theme',dark?'dark':'light');")
 .replace("window.writes=[]",`
 const replies=Array.from({length:34},(_,i)=>({...messages[0],id:'r-'+i,body:'Reply '+i,parentMessageId:'msg-24',createdAt:new Date(1700000000000+i*1000).toISOString()}))
 messages[23].replyCount=replies.length
 window.writes=[]`)
 .replace("let result=data[key]??[]","let result=data[key]??[];if(key==='/threads/messages/msg-24/replies')result=String(url).includes('cursor=')?replies.slice(0,4):replies.slice(4)")
 .replace("const board={...baseBoard,", `cards[8].comments=Array.from({length:4},(_,i)=>({
    id:'note-'+i,boardId:'board-1',listId:'list-3',cardId:'card-9',body:'Review note '+i,
    author:other,createdAt:baseCard.createdAt,updatedAt:baseCard.updatedAt,reactions:[],mentions:[me]
  }));const board={...baseBoard,`)
async function check(open,B,T,out){
 const assert=require("node:assert/strict")
 for(const hash of ["card-card-9","comment-note-3"]){
  const p=await open(B+"#"+hash,390,false,"admin")
  p.setDefaultTimeout(5000)
  const target=p.locator("#"+hash+"[data-revealed]")
  await target.waitFor()
  await p.waitForTimeout(750)
  assert(await target.evaluate(el=>{
   const b=el.getBoundingClientRect()
   return b.top>=50 && b.bottom<=innerHeight && b.left>=0 && b.right<=innerWidth
  }),"visible "+hash)
  await p.screenshot({path:out+"/"+hash+".png"})
  await target.waitFor({state:"detached"})
  assert.equal(await p.locator("#"+hash).count(),1)
  assert.deepEqual(p.errors,[])
  await p.close()
 }
 for (const [query,id] of [["&mention=msg-3","message-msg-3"],["&reply=msg-24&replyMention=r-1","reply-r-1"]]){
  const p=await open(T+query,390,true,"admin")
  p.setDefaultTimeout(5000)
  const target=p.locator("#"+id+"[data-revealed]")
  await target.waitFor()
  await p.waitForTimeout(850)
  await p.screenshot({path:out+"/"+id+".png"})
  assert(await target.evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.top>=50 && r.bottom<=innerHeight && el.contains(document.elementFromPoint(r.left+10,r.top+10))
  }),"visible "+id)
  assert.deepEqual(p.errors,[])
  await p.close()
 }
 const board=await open(B,390,false,"admin")
 board.setDefaultTimeout(4000)
 const drag=async (axis,dx,dy)=>{
  const bar=board.locator(".fs-scrollbars [data-axis="+axis+"]").first()
  await bar.waitFor()
  const box=await bar.boundingBox()
  assert(box)
  await board.mouse.move(box.x+5,box.y+5)
  await board.mouse.down()
  await board.mouse.move(box.x+5+dx,box.y+5+dy,{steps:6})
  await board.mouse.up()
 }
 await board.locator(".lane-strip").waitFor()
 await drag("x",120,0)
 assert(await board.locator(".lane-strip").evaluate(el=>el.scrollLeft>0),"horizontal drag")
 await board.locator(".task-title").first().click()
 await board.locator(".board-panel-body").waitFor()
 await board.waitForTimeout(400)
 await drag("y",0,80)
 assert(await board.locator(".board-panel-body").evaluate(el=>el.scrollTop>0),"dialog drag")
 assert.deepEqual(board.errors,[])
 await board.close()
 const p=await open("/settings/profile",1440,true,"admin")
 p.setDefaultTimeout(5000)
 await p.locator(".settings-hub").waitFor()
 const name=p.locator("#profile-name")
 await name.fill("Unsaved test")
 await p.locator(".settings-hub nav a").nth(1).click()
 assert.equal(await name.inputValue(),"Unsaved test")
 await p.evaluate(()=>window.scrollTo(0,0))
 await p.waitForTimeout(200)
 const before=await p.evaluate(()=>document.documentElement.clientWidth)
 const bar=p.locator(".fs-scrollbars [data-axis=y]").first()
 const box=await bar.boundingBox()
 assert(box)
 await p.mouse.move(box.x+5,box.y+6)
 await p.mouse.down()
 await p.mouse.move(box.x+5,box.y+100,{steps:5})
 await p.mouse.up()
 assert(await p.evaluate(()=>scrollY>0),"page drag")
 const widths=await p.evaluate(()=>{
  const el=document.createElement("div")
  el.style.cssText="overflow:auto;width:150px;height:50px;position:fixed;top:100px;left:200px"
  document.body.append(el)
  const a=el.clientWidth
  el.innerHTML="<div style='height:300px'></div>"
  return [a,el.clientWidth,document.documentElement.clientWidth]
 })
 assert.deepEqual(widths,[150,150,before])
 assert.deepEqual(p.errors,[])
 await p.close()
 console.log("Card, chat, paged reply, collapsed mention, expiry, draft, scrollbar drag and stable geometry passed")
}
new Function("require","check",setup+"await check(open,B,T,out)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})")(require,check)
