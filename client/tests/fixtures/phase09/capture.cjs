// Run with Node from client using Phase 00 Chrome and isolated data.
const fs=require('node:fs')
const original=fs.readFileSync('../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs','utf8').replaceAll('\r','')
const setup=original.slice(0,original.indexOf('for(const width of [1440,390]'))
 .replace('out=__dirname',"out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/09')")
 .replace('const p=await browser.newPage(', 'const p=shared ? await shared.newPage() : await browser.newPage(')
 .replace("mode='admin'){","mode='admin',shared=null){")
 .replace('viewport:{width,height:', 'hasTouch:width===390,viewport:{width,height:')
 .replace('return p}', 'p.setDefaultTimeout(4000);return p}')


 .replace('await p.addScriptTag({content:code})',`await p.addScriptTag({content:code})
 p.remount=async()=>{
 await p.reload()
 await p.addStyleTag({content:css})
 await p.evaluate(()=>{window.mode='admin'})
 await p.addScriptTag({content:code})
 }`)
 .replace("me.permissions=[];me.role=mode","me.permissions=mode==='member'?['view_settings']:[];me.role=mode")
 .replace("window.mode=mode;", "window.seed=typeof mode==='object'?mode:null;window.mode=window.seed?'member':mode;localStorage.setItem('flowstate:theme',dark?'dark':'light');")
 .replace("window.writes=[]",`
 window.writes=[]
 window.auth=useAuthStore
 window.workspaces=useWorkspaceStore
 window.model=data
 const roles=[{id:'reader',name:'Reader',color:'#0f766e',permissions:['view_boards'],isSystem:false,priority:2},{id:'review',name:'Reviewer',color:'#2563eb',permissions:['view_boards','view_all_due_date_reminders'],priority:1,isSystem:false}]
 const member={...other,roleIds:['reader']}
 if(window.seed){
   member.roleIds=window.seed
   const permissions=['view_settings',...roles.filter(role=>member.roleIds.includes(role.id)).flatMap(role=>role.permissions)]
   useAuthStore.setState({user:{...member,permissions}})
   useWorkspaceStore.setState({active:{...spaces[0],role:'member'}})
 }
 if(mode==='accepted')data['/invites']=[{id:'accepted',acceptedBy:member.id,status:'accepted'}]
 const demo={id:'report-1',title:'Board filter resets',message:'The filter disappears when I return from a card.',createdAt:new Date().toISOString(),reporter:other,status:'open'}
 data['/bug-reports']={items:[demo],openCount:1}
 data['/bug-reports/summary']={openCount:1}
 data['/bug-reports/mine']=[]
 data['/roles']=roles
 data['/roles/assignments']=[member]
 if(mode!=='accepted')data['/invites']=[]
 data['/notifications/preferences']={dueEmailEnabled:true}
 data['/calendar/feeds']={personal:{url:'https://fixture.invalid/personal',type:'personal_due_dates'},manager:{url:'https://fixture.invalid/manager',type:'manager_due_dates'}}
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async url=>{if(window.refuse)throw Error();window.copied=url.endsWith('manager')?'manager':'personal'}}})
 `)
 .replace("if(key==='/boards/cards/move')",`if(key==='/auth/me'){window.savedDate=body.dateOfBirth;result={...me,...body}}
 else if(key==='/roles')result={...body,id:'newrole',priority:0,isSystem:false}
 else if(key.startsWith('/roles/assignments/'))result=data['/roles/assignments'][0]={...member,roleIds:body.roleIds}
 else if(key.startsWith('/roles/'))result={...roles[0],...body}
 else if(key==='/notifications/preferences')result=body
 else if(key.startsWith('/calendar/feeds/'))result={type:key.split('/')[3],url:'https://fixture.invalid/new'}
 else if(key==='/bug-reports'){result={...demo,...body,reporter:me,id:'new'};data['/bug-reports/mine']=[result]}
 else if(key==='/bug-reports/report-1'){result={...demo,...body};data['/bug-reports'].items=[result]}
 else if(key==='/boards/cards/move')`)
async function check(open,snapshot,results,save){
 const assert=require('node:assert/strict')
 const btn=(p,name)=>p.getByRole('button',{name,exact:true})
 const visit=(name,width=390,dark=false,mode='admin')=>open('/settings/'+name,width,dark,mode)
 const g=await visit('general')
 const choose=async (name,value)=>{
 await g.getByRole('combobox',{name}).click()
 await g.getByRole('option',{name:value,exact:true}).click()
 }
 await btn(g,'Dark').click()
 await choose('Font','IBM Plex Sans')
 await choose('Spacing','Compact')
 await btn(g,'Save appearance').click()
 await g.getByText('Settings saved.').waitFor()
 assert.deepEqual(await g.evaluate(()=>{const d=document.documentElement.dataset;return [d.theme,d.font,d.spacing]}),['dark','plex','compact'])
 await g.remount()
 await g.waitForFunction(()=>document.documentElement.dataset.spacing==='compact')
 assert.deepEqual(await g.evaluate(()=>{const d=document.documentElement.dataset;return [d.theme,d.font,d.spacing]}),['dark','plex','compact'])
 assert.match(await g.locator('.settings-page').first().evaluate(e=>getComputedStyle(e).fontFamily),/IBM Plex Sans/)
 await btn(g,'Light').click()
 await btn(g,'Discard changes').click()
 assert.equal(await btn(g,'Dark').getAttribute('aria-pressed'),'true')
 await g.emulateMedia({colorScheme:'light'})
 await btn(g,'System').click()
 await btn(g,'Save appearance').click()
 await g.waitForFunction(()=>document.documentElement.dataset.theme==='light')
 await choose('Thread counters','Hide badges')
 await g.evaluate(()=>window.rejectWrite=true)
 await btn(g,'Email due-date reminders').click()
 await g.getByText('Fixture refused change').waitFor()
 assert.equal(await btn(g,'Email due-date reminders').getAttribute('aria-pressed'),'true')
 await g.evaluate(()=>window.rejectWrite=false)
 await btn(g,'Email due-date reminders').click()
 await g.getByText('Notification settings saved.').waitFor()
 for(const type of ['Personal','Manager']){
 const section=g.getByRole('region',{name:type+' calendar'})
 await g.evaluate(()=>window.refuse=true)
 await btn(section,'Copy').click()
 await g.getByText(/Could not copy/).waitFor()
 await btn(section,'Reveal').click()
 await section.getByRole('textbox').waitFor()
 await btn(section,'Hide').click()
 await g.evaluate(()=>window.refuse=false)
 await btn(section,'Copy').click()
 await btn(section,'Copied').waitFor()
 assert.equal(await g.evaluate(()=>window.copied),type.toLowerCase())
 await btn(section,'Regenerate').click()
 await btn(g,'Cancel').click()
 await btn(section,'Regenerate').click()
 await btn(g,'Replace link').click()
 await g.getByText('Calendar feed updated.').waitFor()
 }
 const dialog=g.getByRole('dialog')
 await btn(g,'Assign roles').click()
 const reviewer=dialog.getByRole('button',{name:/Reviewer/})
 assert.ok(await btn(dialog,'Save roles').isDisabled())
 await reviewer.click()
 await btn(dialog,'Close').click()
 await btn(g,'Assign roles').click()
 assert.ok(await btn(dialog,'Save roles').isDisabled())
 await reviewer.click()
 await g.evaluate(()=>window.rejectWrite=true)
 await btn(dialog,'Save roles').click()
 await dialog.getByText('Fixture refused change').waitFor()
 await g.evaluate(()=>window.rejectWrite=false)
 await btn(dialog,'Save roles').click()
 await g.waitForFunction(()=>writes.filter(w=>w.key.includes('/assignments/users/')).length===2)
 await btn(dialog,'Close').click()
 const ids=await g.evaluate(()=>model['/roles/assignments'][0].roleIds)
 assert.deepEqual(ids.sort(),['reader','review'])
 const recipient=await visit('general',390,false,ids)
 await recipient.getByRole('region',{name:'Manager calendar'}).waitFor()
 assert.equal(await btn(recipient,'Manage roles').count(),0)
 await recipient.close()
 const accepted=await visit('general',390,false,'accepted')
 await btn(accepted,'Assign roles').click()
 await accepted.getByRole('dialog').getByRole('button',{name:/Reviewer/}).click()
 await btn(accepted,'Close').click()
 assert.equal(await accepted.evaluate(()=>writes.length),0)
 await accepted.close()
 results.recipient=true
 await btn(g,'Create role').click()
 await dialog.getByLabel('Role name').fill('Coordinator')
 await snapshot(g,'create-390')
 await btn(dialog,'Create role').click()
 await dialog.waitFor({state:'hidden'})
 await btn(g,'Manage roles').click()
 await dialog.getByLabel('Role name').fill('Updated reader')
 await snapshot(g,'manage-390')
 await btn(dialog,'Save role').click()
 await btn(dialog,'Up to date').waitFor()
 await btn(dialog,'Delete role').click()
 await btn(g,'Cancel').click()
 await g.evaluate(()=>auth.setState({user:{...auth.getState().user,role:'member',permissions:['view_settings']}}))
 await dialog.waitFor({state:'hidden'})
 await g.getByText(/Roles are managed/).waitFor()
 assert.equal(await btn(g,'Manage roles').count(),0)
 results.actions=await g.evaluate(()=>writes)
 assert.equal(results.actions.filter(w=>w.key.includes('/regenerate')).length,2)
 assert.deepEqual(g.errors,[])
 save()
 await g.close()
 const p=await visit('profile')
 await p.getByPlaceholder('YYYY-MM-DD').fill('2000-02-29')
 await btn(p,'Save profile').click()
 await p.waitForFunction(()=>window.savedDate==='2000-02-29')
 await btn(p,'Clear Date of birth').click()
 await btn(p,'Save profile').click()
 await p.waitForFunction(()=>window.savedDate===null)
 assert.deepEqual(p.errors,[])
 await p.close()
 const a=await visit('advanced')
 await a.getByLabel('Title',{exact:true}).fill('Menu alignment')
 await a.getByLabel('Details').fill('The menu scrolls away on a small screen.')
 await btn(a,'Send report').click()
 await a.getByText('Your recent reports',{exact:true}).click()
 await a.getByText('Menu alignment').first().waitFor()
 await a.getByText('Team bug inbox',{exact:true}).click()
 await btn(a,'Triaged').last().click()
 await a.waitForFunction(()=>writes.some(w=>w.key==='/bug-reports/report-1'))
 await a.evaluate(()=>workspaces.setState({active:{id:'ws-2',role:'member',name:'Archive'}}))
 await a.getByText('Team bug inbox').waitFor({state:'hidden'})
 assert.equal(await a.getByText('Board filter resets').count(),0)
 assert.deepEqual(a.errors,[])
 await a.close()
 const home=await open('/',1440,false)
 await btn(home,'View invite status').click()
 await home.getByRole('dialog').getByText('Invite status').waitFor()
 await home.close()
 const restricted=await visit('general',390,false,'member')
 await restricted.getByText(/Roles are managed/).waitFor()
 assert.equal(await restricted.getByRole('region',{name:'Manager calendar'}).count(),0)
 await restricted.close()
 results.interactions=true
 save()
 for(const name of ['profile','general','advanced']){
 for(const width of [390,1440])for(const dark of [false,true]){
 const p=await visit(name,width,dark)
 await p.locator('.settings-page').first().waitFor()
 await snapshot(p,name+'-'+width+(dark?'-dark':'-light'))
 if(name==='general'){
 await btn(p,'Assign roles').click()
 await p.getByRole('dialog').waitFor()
 await snapshot(p,'roles-'+width+(dark?'-dark':'-light'))
 }
 assert.deepEqual(p.errors,[])
 await p.close()
 save()
 }}
 assert.ok(results.views.every(v=>v.overflow===0))
}
new Function('require','check',setup+'await check(open,snapshot,results,save)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})')(require,check)
