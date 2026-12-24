// Run with Node from client using Phase 00 Chrome and isolated data.
const fs=require('node:fs')
const original=fs.readFileSync('../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs','utf8').replaceAll('\r','')
const setup=original.slice(0,original.indexOf('for(const width of [1440,390]'))
 .replace('out=__dirname',"out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/08')")
 .replace('const p=await browser.newPage(', 'const p=shared ? await shared.newPage() : await browser.newPage(')
 .replace("mode='admin'){","mode='admin',shared=null){")
 .replace('viewport:{width,height:', 'hasTouch:width===390,viewport:{width,height:')
 .replace('return p}', 'p.setDefaultTimeout(4000);return p}')


 .replace('window.mode=mode;', "window.mode=typeof mode==='string'?mode:'admin';window.seed=typeof mode==='object'?mode:null;")
 .replace("let result=data[key]??[]","let result=data[key]??[];if(key.endsWith('/download'))return new Response(Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png'}});if(String(url).includes('cursor='))result=[{...result[0],id:'older',createdAt:'2025-01-01T00:00:00Z'}]")
 .replace("window.writes=[]",`
 const channel=data['/threads/channels'][0]
 const members=[me,other].map(user=>({user,overrides:[],effectivePermissions:{channel_read:true,channel_write:true}}))
 data['/threads/channels/channel-1/members']=members
 const extra={...other,id:'u3',name:'Sam Bell',displayName:'Sam Bell',username:'sam'}
 data['/threads/dms/users'].push(extra)
 if(window.seed){members[1]=window.seed;useAuthStore.setState({user:{...other,permissions:rolePermissions}})}
 channel.memberCount=members.length
 data['/threads/conversations/channel-1/messages']=[{...messages[0],id:'channel-msg',conversationId:channel.id,body:'Channel planning'}]
 const replies=messages.slice(-12).map((m,i)=>({...m,id:'r-'+i,parentMessageId:'msg-24'}))
 data['/threads/messages/msg-24/replies']=replies
 messages[23].replyCount=replies.length
 window.writes=[]
 window.socket=useSocketStore
 window.model=data
 messages[22].createdAt=new Date(Date.now()-60000).toISOString()
 replies[10].createdAt=messages[22].createdAt
 messages[23].createdAt=replies[11].createdAt=new Date().toISOString()
 if(mode==='media'){
 for(const [i,a] of [messages,replies].entries()){
 a.at(-2).attachments=[{id:'img'+i,originalName:'mock.png',mimeType:'image/png'}]
 a.at(-2).body='Review the next release. '.repeat(100)
 }
 window.revoked=[]
 const revoke=URL.revokeObjectURL
 URL.revokeObjectURL=url=>{window.revoked.push(url);revoke(url)}
 }
 if(mode==='history')for(const a of [messages,replies]){
 const count=a===messages?16:18
 a.unshift(...Array.from({length:count},(_,i)=>({...a[0],id:'early-'+i,createdAt:new Date(Date.UTC(2025,5,1,1,i)).toISOString()})))
 }
 window.subscribers=new Set()
 useSocketStore.setState({status:'connected',subscribeThreadEvents:fn=>{window.subscribers.add(fn);return ()=>window.subscribers.delete(fn)}})
 window.notifyThread=()=>window.subscribers.forEach(fn=>fn([{payload:{conversationId:'conv-1'}}]))
 window.voice=async()=>{throw new Error('denied')}
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:()=>window.voice()}})

 `)
 .replace('fields:Object.keys(body)','scope:body.scope,forwarded:body.forwarded,fields:Object.keys(body)')
 .replace("JSON.parse(opts.body||'{}')","opts.body instanceof FormData?JSON.parse(opts.body.get('payload')||'{}'):JSON.parse(opts.body||'{}')")
 .replace("if(key==='/boards/cards/move')",`if(key.endsWith('/messages')||key.endsWith('/replies')){
 result={...messages[0],id:'created-'+window.writes.length,author:me,...body,createdAt:new Date().toISOString(),parentMessageId:key.split('/')[3]}
 if(body.hasVoiceNote){
   if(!opts.body.get('voice')?.size)throw new Error('Missing audio')
   result.voiceNote={id:'voice-'+window.writes.length,durationSec:1}
   window.voicePosts=(window.voicePosts||0)+1
 }
 data[key].push(result);if(window.delaySend)await new Promise(resolve=>window.finish=resolve)
 }else if(key.startsWith('/threads/dms/'))result=dm
 else if(method==='PATCH' && (key.startsWith('/threads/messages/')||key.startsWith('/threads/replies/'))){
 const m=[...messages,...replies].find(m=>m.id===key.split('/')[3])
 result=Object.assign(m,body)
 }
 else if(key.endsWith('/members')){members.push({...members[1],user:extra});result=[...members]}
 else if(key==='/threads/channels')result={...channel,...body,id:'channel-new'}
 else if(method==='DELETE')result={scope:body.scope}
 else if(key.endsWith('/reactions'))result=[{emoji:body.emoji,count:1,reactedByMe:true}]
 else if(key.endsWith('/attachments'))result=[]
 else if(key.endsWith('/voice-note'))result={id:'voice',durationSec:1}
 else if(key.endsWith('/overrides')){result=members.find(m=>m.user.id===key.split('/')[5]);result.overrides=body.overrides;result.effectivePermissions.channel_write=!body.overrides.some(o=>o.permission==="channel_write"&&o.access==="deny")}
 else if(key==='/threads/channels/channel-1')result=Object.assign(channel,body)
 else if(key==='/boards/cards/move')`)
async function check(open,snapshot,results,save,T){
 const assert=require('node:assert/strict')
 const channelUrl='/threads?tab=channels&channel=channel-1'
 const button=(p,name)=>p.getByRole('button',{name,exact:true})
 const m=await open(T,390,true,'media')
 for(const isReply of [false,true]){
 if(isReply)await m.locator('#message-msg-24').getByLabel('Open reply thread').click()
 const field=m.getByPlaceholder(isReply?'Write a reply...':'Write a message...')
 await field.fill('@gra')
 await m.locator('[data-mentions-open] li').first().waitFor()
 await field.press('Enter')
 assert.match(await field.inputValue(),/grace/i)
 assert.equal(await m.evaluate(()=>writes.length),isReply?1:0)
 const own=m.locator(isReply?'#reply-r-10':'#message-msg-23')
 await own.getByText('Read more').click()
 await own.locator('img[alt="mock.png"]').click()
 await m.locator('[role=dialog]').last().locator('img[alt="mock.png"]').waitFor()
 await m.keyboard.press('Escape')
 await own.getByLabel(isReply?'More reply actions':'More message actions').click()
 await m.getByRole('menuitem',{name:'Delete for all',exact:true}).click()
 await button(m.getByRole('dialog').last(),isReply?'Delete reply for all':'Delete for all').click()
 await m.waitForFunction(n=>writes.filter(w=>w.scope==='all').length===n,isReply?2:1)
 }
 await m.keyboard.press('Escape')
 await button(m,'Back to conversations').click()
 await m.waitForFunction(()=>revoked.length>=2)
 results.media=await m.evaluate(()=>({revoked:revoked.length,deleted:writes.filter(w=>w.scope==='all')}))
 assert.deepEqual(m.errors,[])
 await m.close()
 const admin=await open(channelUrl+'&view=manage',390,false)
 const controls=admin.locator('.channel-admin')
 await controls.getByText('+ Sam Bell').click()
 await controls.getByText('Sam Bell',{exact:true}).first().waitFor()
 await button(controls,'Remove').last().click()
 await button(admin.getByRole('dialog'),'Remove').click()
 await controls.getByText('+ Sam Bell').waitFor()
 await controls.locator('textarea').first().fill('Edited description')
 await admin.waitForFunction(()=>writes.some(w=>w.key==='/threads/channels/channel-1'))
 await button(controls,'Permissions').nth(1).click()
 const options=controls.locator('.permission-fields')
 const permission=options.getByRole('combobox',{name:/Send messages/})
 await permission.click()
 await admin.getByRole('option',{name:'Deny',exact:true}).click()
 await permission.getByText('Deny',{exact:true}).waitFor()
 await snapshot(admin,'overrides-390')
 const member=()=>admin.evaluate(()=>model['/threads/channels/channel-1/members'][1])
 const reader=await open(channelUrl,390,false,await member())
 await reader.getByText('This channel is read-only.').waitFor()
 await reader.close()
 await permission.click()
 await admin.getByRole('option',{name:'Inherit',exact:true}).click()
 await permission.getByText(/Inherit \(/).waitFor()
 const writer=await open(channelUrl,390,false,await member())
 await writer.getByPlaceholder('Write a message...').waitFor()
 await writer.getByPlaceholder('Write a message...').fill('Private draft')
 await writer.evaluate(()=>{model['/threads/channels/channel-1/members'][1].effectivePermissions.channel_write=false;dispatchEvent(new Event('focus'))})
 await writer.getByText('This channel is read-only.').waitFor()
 assert.equal(await writer.getByPlaceholder('Write a message...').count(),0)
 await writer.locator('.thread-heading button').first().click()
 await button(writer,'Leave channel').click()
 await button(writer.getByRole('dialog'),'Leave channel').click()
 await writer.waitForFunction(()=>writes.some(w=>w.key.endsWith('/leave')))
 await writer.close()
 await button(controls,'Delete channel').click()
 await button(admin.getByRole('dialog'),'Delete channel').click()
 await admin.waitForFunction(()=>writes.some(w=>w.method==='DELETE'&&w.key==='/threads/channels/channel-1'))
 await admin.getByPlaceholder('Channel name').fill('Disposable')
 await button(admin,'Create').click()
 await admin.waitForFunction(()=>writes.some(w=>w.key==='/threads/channels'))
 results.admin=await admin.evaluate(()=>writes)
 assert.deepEqual(admin.errors,[])
 await admin.close()
 const h=await open(T,390,false,'history')
 await h.locator('#message-msg-24').waitFor()
 const feed=h.locator('.thread-room .thread-feed')
 const anchor=async (list,id,old)=>{
 await h.waitForTimeout(350)
 const before=await list.evaluate((el,id)=>{el.scrollTop=90;return el.querySelector(id).getBoundingClientRect().top},id)
 await h.locator(old).waitFor({state:'attached'})
 await h.waitForTimeout(200)
 const after=await h.locator(id).evaluate(el=>el.getBoundingClientRect().top)
 assert.ok(Math.abs(before-after)<3,JSON.stringify({id,before,after}))
 return after-before
 }
 results.mainDrift=await anchor(feed,'#message-early-2','#message-older')
 await h.evaluate(()=>{const a=model['/threads/conversations/conv-1/messages'];a.push({...a.at(-1),id:'incoming',createdAt:new Date().toISOString()});notifyThread()})
 await h.getByText(/\+1 new messages/).click()
 await h.waitForTimeout(550)
 await h.locator('#message-msg-24').getByLabel('Open reply thread').click()
 await h.locator('#reply-r-11').waitFor()
 await h.waitForTimeout(450)
 results.replyDrift=await anchor(h.locator('.thread-replies .thread-feed'),'#reply-early-2','#reply-older')
 await h.keyboard.press('Escape')
 const draft=h.getByPlaceholder('Write a message...')
 await h.evaluate(()=>window.delaySend=true)
 await draft.fill('Delayed delivery')
 await draft.press('Enter')
 await h.waitForFunction(()=>!!window.finish)
 await h.evaluate(()=>socket.setState({status:'disconnected'}))
 await h.waitForTimeout(100)
 await h.evaluate(()=>socket.setState({status:'connected'}))
 await feed.getByText('Delayed delivery',{exact:true}).waitFor()
 await h.evaluate(()=>window.finish())
 await h.waitForTimeout(350)
 assert.equal(await feed.getByText('Delayed delivery',{exact:true}).count(),1)
 await h.evaluate(url=>{history.pushState({},'',url);dispatchEvent(new PopStateEvent('popstate'))},channelUrl)
 await h.getByText('Channel planning').waitFor()
 assert.equal(await h.locator('#message-msg-24').count(),0)
 assert.deepEqual(h.errors,[])
 await h.close()
 results.reconnect=true
 save()
 for(const width of [390,1440])for(const dark of [false,true]){
 const p=await open(T,width,dark)
 const suffix=width+(dark?'-dark':'-light')
 const main=p.getByPlaceholder('Write a message...')
 const reply=p.getByPlaceholder('Write a reply...')
 const parent=p.locator('#message-msg-24')
 await parent.waitFor()
 await snapshot(p,'dm-'+suffix)
 await main.fill('Main draft')
 await parent.getByLabel('Open reply thread').click()
 await reply.waitFor()
 await p.locator('#reply-r-11').waitFor()
 await snapshot(p,'replies-'+suffix)
 await reply.fill('Reply draft')
 await p.keyboard.press('Escape')
 await main.waitFor()
 assert.equal(await main.inputValue(),'Main draft')
 await parent.getByLabel('Open reply thread').click()
 assert.equal(await reply.inputValue(),'Reply draft')
 await reply.press('Enter')
 await p.locator('[data-reply-id^=created]').waitFor()
 await p.keyboard.press('Escape')
 await main.press('Enter')
 await p.locator('[data-message-id^=created]').waitFor()
 assert.deepEqual(await p.evaluate(()=>writes.map(w=>w.key)),['/threads/messages/msg-24/replies','/threads/conversations/conv-1/messages'])
 if(width===390)await p.getByLabel('Back to conversations').click()
 await p.locator('.thread-index').getByText('Channels',{exact:true}).click()
 await p.locator('.thread-index').getByText('#Design').click()
 await p.locator('.thread-heading button').first().click()
 await p.locator('.channel-admin').waitFor()
 await snapshot(p,'channel-'+suffix)
 assert.deepEqual(p.errors,[])
 await p.close()
 }
 const p=await open(T,390,false)
 const by=(root,name)=>root.getByRole('button',{name,exact:true})
 const row=p.locator('#message-msg-24')
 await row.waitFor()
 const main=p.getByPlaceholder('Write a message...')
 const reply=p.getByPlaceholder('Write a reply...')
 await main.fill('Draft stays here')
 await by(p,'Back to conversations').click()
 await snapshot(p,'index-390')
 await p.goBack()
 assert.equal(await main.inputValue(),'Draft stays here')
 for(const isReply of [false,true]){
 if(isReply)await row.getByLabel('Open reply thread').click()
 const pane=p.locator(isReply?'.thread-replies':'.thread-room')
 const field=isReply?reply:main
 const own=p.locator(isReply?'#reply-r-10':'#message-msg-23')
 const key=isReply?'r-10':'msg-23'
 const menu=async label=>{
 await own.getByLabel(isReply?'More reply actions':'More message actions').click()
 await p.getByRole('menuitem',{name:label,exact:true}).click()
 }
 await own.waitFor()
 await menu('Edit')
 await own.locator('textarea').fill('Edited '+key)
 await by(own,'Save').click()
 await own.getByText('Edited '+key).waitFor()
 await own.getByLabel('Add reaction').click()
 await p.getByRole('menuitem').first().click()
 const incoming=p.locator(isReply?'#reply-r-9':'#message-msg-22')
 await incoming.getByLabel('Add reaction').click()
 await p.getByRole('menuitem').first().click()
 const measure=async target=>{
   await by(target,'View reactions').click()
   const panel=target.locator('.thread-reaction-details')
   await panel.waitFor()
   const widths=[]
   for(const width of [390,320,1440]){
     await p.setViewportSize({width,height:844})
     await p.waitForTimeout(150)
     widths.push(await panel.evaluate(el=>{
       if(el.scrollWidth>el.clientWidth+1 || el.offsetWidth>el.parentElement.clientWidth+1) throw Error('Reaction panel overflow')
       return el.offsetWidth
     }))
   }
   await p.setViewportSize({width:390,height:844})
   await by(target,'Hide reactions').click()
   return widths
 }
 const outgoingWidths=await measure(own)
 assert.deepEqual(await measure(incoming),outgoingWidths)
 assert.deepEqual(outgoingWidths,[180,180,180])
 await menu('Forward')
 await by(p,'Cancel').click()
 await menu('Forward')
 await p.locator('[role=dialog]').last().getByText(isReply?'Grace Chen':'#Design',{exact:true}).first().click()
 await p.getByPlaceholder('Search teammates or channels').waitFor({state:'detached'})
 await menu('Delete for all')
 await by(p,'Cancel').click()
 await menu('Delete for me')
 await by(p.locator('[role=dialog]').last(),isReply?'Delete reply for me':'Delete for me').click()
 await own.waitFor({state:'detached'})
 await by(pane,'Voice').click()
 await pane.getByText(/microphone/i).first().waitFor()
 await p.evaluate(()=>{
 window.voice=async()=>{
 const ctx=new AudioContext()
 await ctx.resume()
 const destination=ctx.createMediaStreamDestination()
 window.meterTrack=destination.stream.getAudioTracks()[0]
 const oscillator=ctx.createOscillator()
 oscillator.connect(destination);oscillator.start()
 return destination.stream
 }
 })
 await by(pane,'Voice').click()
 await pane.getByText(/Recording /).first().waitFor()
 const meter=pane.locator('.voice-meter')
 await p.waitForFunction(()=>[...document.querySelectorAll('.voice-meter i')].some(el=>el.offsetHeight>3))
 await by(pane,'Pause').click()
 await meter.locator('i').first().waitFor()
 await p.waitForTimeout(100)
 const levels=()=>meter.locator('i').evaluateAll(bars=>bars.map(b=>b.offsetHeight))
 const frozen=await levels()
 await p.evaluate(()=>window.meterTrack.enabled=false)
 await p.waitForTimeout(260)
 assert.deepEqual(await levels(),frozen)
 await by(pane,'Resume').click()
 await p.waitForFunction(()=>[...document.querySelectorAll('.voice-meter i')].every(el=>el.offsetHeight===3))
 await p.evaluate(()=>window.meterTrack.enabled=true)
 await p.waitForFunction(()=>[...document.querySelectorAll('.voice-meter i')].some(el=>el.offsetHeight>3))
 await by(pane,'Send voice').click()
 await p.waitForFunction(n=>window.voicePosts===n,isReply?2:1)
 await p.evaluate(()=>window.voice=async()=>{throw new Error('denied')})
 if(isReply){
 await field.fill('Resize draft')
 await pane.locator('input[type=file]').setInputFiles({name:'draft.txt',mimeType:'text/plain',buffer:Buffer.from('sample')})
 await p.setViewportSize({width:1440,height:900})
 assert.equal(await reply.inputValue(),'Resize draft')
 await pane.getByText('draft.txt').waitFor()
 await p.keyboard.press('Escape')
 }
 }
 results.actions=await p.evaluate(()=>writes)
 assert.equal(results.actions.filter(w=>w.scope==='me').length,2)
 assert.equal(results.actions.filter(w=>w.forwarded).length,2)
 assert.ok(!results.actions.some(w=>w.scope==='all'))
 assert.deepEqual(p.errors,[])
 save()
 await p.close()
 assert.ok(results.views.every(v=>v.overflow===0))
}
new Function('require','check',setup+'await check(open,snapshot,results,save,T)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})')(require,check)
