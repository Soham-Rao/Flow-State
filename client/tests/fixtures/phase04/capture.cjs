// Run with Node from client. Reuse the isolated Phase 00 data and Chrome setup.
const fs=require("node:fs")
const original=fs.readFileSync('../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs','utf8').replaceAll('\r','')
const setup=original.slice(0,original.indexOf('for(const width of [1440,390]'))
 .replace('out=__dirname',"out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/04')")
 .replace('viewport:{width,height:', 'hasTouch:true,viewport:{width,height:')
 .replace('return p}', 'p.setDefaultTimeout(3500);return p}')
 .replace('createRoot(document',`import {useAppFeedbackStore} from '@/stores/app-feedback-store'
 import {usePermissionErrorStore} from '@/stores/permission-error-store'
 import {usePresenceStore} from '@/stores/presence-store'
 import {getFocusStorageKey,FOCUS_STATE_CHANGED_EVENT} from '@/lib/focus-timer'
 usePresenceStore.setState({workspace:[me,other]})
 window.switches=[]
 useWorkspaceStore.setState({switchWorkspace:id=>window.switches.push(id)})
 window.events={connect:0,disconnect:0,actions:0}
 useSocketStore.setState({connect:()=>window.events.connect++,disconnect:()=>window.events.disconnect++})
 window.notify=()=>useAppFeedbackStore.getState().openDialog({title:'Check connection',description:'Fixture',onConfirm:()=>window.events.actions++})
 window.deny=()=>usePermissionErrorStore.getState().setError('Ask an owner')
 window.timer=(expired)=>{
   const key=getFocusStorageKey(me.id)
   localStorage.setItem(key,JSON.stringify({mode:'focus',focusMinutes:25,breakMinutes:5,isRunning:true,hasStarted:true,remainingSeconds:10,history:[],updatedAt:Date.now()-(expired?20000:0)}))
   window.dispatchEvent(new Event(FOCUS_STATE_CHANGED_EVENT))
   return key
 }
 createRoot(document`)
async function checks(open,B,T,snapshot,results,save){
 const assert=require('node:assert/strict')
 for(const dark of [false,true]){
  const p=await open(B,1440,dark)
  const theme=dark?'dark':'light'
  await p.locator('[data-card-id]').first().waitFor()
  await snapshot(p,'desktop-'+theme)
  await p.getByLabel('Active workspace: Studio').click()
  await p.getByRole('menuitemradio',{name:'Archive'}).waitFor()
  await snapshot(p,'workspace-'+theme)
  await p.getByRole('menuitemradio',{name:'Archive'}).click()
  assert.deepEqual(await p.evaluate(()=>window.switches),['ws-2'])
  await p.evaluate(()=>{window.timer(false);window.notify()})
  await p.setViewportSize({width:820,height:900})
  await snapshot(p,'notice-'+theme)
  // Completion now runs under a Web Lock. Check persisted history after the alarm renders.
  const key=await p.evaluate(()=>window.timer(true))
  await p.getByText('Dismiss alarm').waitFor()
  assert.equal(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).history.length,key),1)
  await p.getByText('Dismiss alarm').click()
  await p.keyboard.press('Escape')
  await p.getByRole('button',{name:'OK',exact:true}).click()
  await p.setViewportSize({width:390,height:844})
  await snapshot(p,'phone-'+theme)
  const trigger=p.getByLabel('Open navigation')
  await trigger.click()
  await snapshot(p,'drawer-'+theme)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>document.activeElement?.ariaLabel==='Open navigation')
  await p.getByLabel('2 online').tap()
  await p.getByRole('dialog').getByText('Grace Chen',{exact:true}).waitFor()
  await p.keyboard.press('Escape')
  await trigger.tap()
  await p.getByRole('link',{name:/DMs/}).tap()
  await p.getByRole('dialog').waitFor({state:'hidden'})
  await p.locator('.fs-shell').waitFor()
  await trigger.tap()
  await p.setViewportSize({width:1280,height:800})
  const active=p.locator('.fs-link[aria-current=page]')
  await active.filter({hasText:'DMs'}).waitFor()
  await p.locator('.fs-link').filter({hasText:'Channels'}).click()
  await active.filter({hasText:'Channels'}).waitFor()
  await p.goBack();await active.filter({hasText:'DMs'}).waitFor()
  await p.goForward();await active.filter({hasText:'Channels'}).waitFor()
  await p.getByLabel(/^Account:/).click()
  await p.getByRole('menuitem',{name:'Log out'}).click()
  await p.getByRole('button',{name:'Cancel',exact:true}).click()
  await p.evaluate(()=>window.deny())
  await p.getByRole('button',{name:'OK',exact:true}).click()
  const events=await p.evaluate(()=>window.events)
  assert.deepEqual(events,{connect:1,disconnect:0,actions:1})
  assert.deepEqual(p.errors,[])
  results.actions.push({theme,events});save();await p.close()
 }
 for(const [mode,url,expected] of [['guest','/boards/board-1','/focus'],['guest','/settings/general','/focus'],['member','/settings/advanced','/'],['anon','/boards','/login'],['none','/focus','/workspaces'],['admin','/unknown','/'],['admin',T,T],['guest','/settings/profile','/settings/profile']]){
  const p=await open(url,1280,false,mode)
  assert.equal(p.url().split('fixture.invalid')[1],expected)
  if(mode==='guest')assert.equal(await p.locator('.fs-link[href="/settings/general"],.fs-link[href="/boards"]').count(),0)
  results.routes.push({mode,url,expected,errors:p.errors});save();await p.close()
 }
 assert.ok(results.views.every(v=>v.overflow===0))
 console.log(results.actions,results.routes)
}
new Function('require','checks',setup+'await checks(open,B,T,snapshot,results,save)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})')(require,checks)
