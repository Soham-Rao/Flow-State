// Run from client with Node. All page requests use the isolated Phase 00 fixture.
const fs=require('node:fs')
const original=fs.readFileSync('../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs','utf8').replaceAll('\r','')
const setup=original.slice(0,original.indexOf('for(const width of [1440,390]'))
 .replace('out=__dirname',"out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/05')")
 .replace('viewport:{width,height:', 'hasTouch:width===390,viewport:{width,height:')
 .replace('return p}', 'p.setDefaultTimeout(4000);return p}')
 .replace("else result={...cards[0],...body}", "else if(key==='/workspaces')result=spaces[1];else result={...cards[0],...body}")
 .replace('createRoot(document',`if(mode==='anon'){
   const complete=async()=>{useAuthStore.setState({status:'loading'});await new Promise(done=>setTimeout(done,30));useAuthStore.setState({user:me,status:'authenticated'})}
   useAuthStore.setState({login:complete,register:complete})
 }
 if(mode==='empty'){
 useWorkspaceStore.setState({workspaces:[],active:null})
 useAuthStore.setState({user:{...me,workspaceAssignment:{expiresAt:'2026-03-15T10:30:00Z',hasEverBeenAssigned:false,protectedReason:'pending_invite',retentionHours:48}}})
 }
 createRoot(document`)
async function check(open,snapshot,results,save){
 const assert=require('node:assert/strict')
 for(const [width,dark] of [[390,false],[1440,true],[390,true],[1440,false]]){
 for(const [name,url,mode] of [
 ['login','/login','anon'],['register','/register','anon'],['picker','/workspaces','creator'],
 ['create','/workspaces/new','creator'],['empty','/workspaces','empty'],
 ['privacy','/privacy','anon'],['terms','/terms','anon'],['help','/help?doc=index','admin']]){
  const p=await open(url,width,dark,mode)
  const id=name+'-'+width+(dark?'-dark':'-light')
  console.log(id)
  assert.equal(await p.locator('h1').count(),1)
  assert.equal(await p.evaluate(()=>location.pathname),url.split('?')[0])
  await snapshot(p,id)
  if(name==='login'){
   await p.getByLabel('Work email').press('Enter')
   await p.getByRole('alert').waitFor()
   assert.ok(await p.getByRole('alert').evaluate(el=>el===document.activeElement))
   assert.equal(await p.evaluate(()=>window.writes.length),0)
  }
  if(name==='register'||name==='login'){
   await p.evaluate(()=>{
    const value=crypto.randomUUID()
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set
    for(const input of document.querySelectorAll('input[required]')){
     if(input.type==='checkbox'){input.click();continue}
     set.call(input,input.type==='password'?value:input.type==='email'?'sam@example.org':'Sam')
     input.dispatchEvent(new Event('input',{bubbles:true}))
    }
   })
   await p.locator('input[type=password]').last().press('Enter')
   await p.waitForURL('**/workspaces')
  }
  if(name==='create'){
   await p.getByText('Back to workspaces').click()
   await p.waitForURL('**/workspaces')
   await p.getByText('Create a new workspace').click()
   await p.getByLabel('Workspace name').fill('Archive')
   await p.evaluate(()=>{
     for(const input of document.querySelectorAll('input[type=password]')){
       Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,crypto.randomUUID())
       input.dispatchEvent(new Event('input',{bubbles:true}))
     }
   })
   await p.getByRole('button',{name:'Create workspace',exact:true}).click()
   await p.waitForURL('https://fixture.invalid/')
   assert.equal(await p.evaluate(()=>localStorage.getItem('flowstate_active_workspace')),'ws-2')
   await p.reload()
   assert.equal(await p.evaluate(()=>localStorage.getItem('flowstate_active_workspace')),'ws-2')
  }
  if(name==='help'){
   if(width===390){
    await p.getByText('Browse guides').tap()
    await p.getByRole('navigation',{name:'Guides'}).waitFor()
    await p.getByText('Browse guides').tap()
   }
   await p.locator('article a').first().click()
   await p.waitForURL(/doc=fundamentals/)
   await p.goBack()
   await p.waitForURL('**/help?doc=index')
  }
  if(name==='privacy'||name==='terms'){
   await p.getByText(/Back to top/).click()
   await p.waitForURL('**#page-title')
   await p.goBack()
   assert.equal(await p.evaluate(()=>location.hash),'')
  }
  assert.deepEqual(p.errors,[])
  results.actions.push(id);save();await p.close()
 }}
 assert.ok(results.views.every(v=>v.overflow===0))
}
new Function('require','check',setup+'await check(open,snapshot,results,save)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})')(require,check)
