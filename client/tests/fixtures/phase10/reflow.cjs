const fs=require("node:fs")
const base=fs.readFileSync("../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs","utf8").replaceAll("\r","")
const pass=process.env.FLOWSTATE_REFINEMENT ? "refinement" : "10"
const setup=base.slice(0,base.indexOf("for(const width of [1440,390]"))
 .replace("out=__dirname","out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/"+pass+"')")
 .replace("viewport:{width,height:", "hasTouch:true,viewport:{width,height:")
 .replace("window.mode=mode;", "window.mode=mode;localStorage.setItem('flowstate:theme','dark');")
async function check(open,B,T,out){
 const rows=[]
 for(const url of [B,T,"/settings/profile","/settings/general","/settings/advanced","/","/focus","/boards","/help?doc=index","/workspaces","/login","/register"]){
  const p=await open(url,390,true,["/login","/register"].includes(url)?"anon":"admin")
  await p.emulateMedia({reducedMotion:"reduce"})
  for(const [width,height] of [[320,640],[768,1024],[1024,768],[844,390]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>{const d=document.documentElement.dataset;d.font="merriweather";d.spacing="spacious"})
   await p.waitForTimeout(190)
   const info=await p.evaluate(()=>({
    route:location.pathname,overflow:document.documentElement.scrollWidth-innerWidth,
    content:!!document.body.innerText.trim().length,
    native:[...document.querySelectorAll('select,input[type=date],input[type=datetime-local]')].map(e=>({
     tag:e.tagName,ariaHidden:e.getAttribute("aria-hidden"),tab:e.tabIndex,
     width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height
    }))
   }))
   rows.push({url,width,height,...info,errors:p.errors.length})
  }
  await p.close()
 }
 fs.writeFileSync(out+"/reflow.json",JSON.stringify(rows,null,2))
 const bad=rows.filter(x=>x.errors||x.overflow||!x.content||x.native.some(n=>n.ariaHidden!=="true" || n.tab!==-1 || n.width>1 || n.height>1)||x.url.split("?")[0]!==x.route)
 console.log(rows.length,JSON.stringify(bad))
 if(bad.length)process.exitCode=1
}
new Function("require","check",setup+"await check(open,B,T,out)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})")(require,check)
