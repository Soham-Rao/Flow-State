const fs=require("node:fs")
const base=fs.readFileSync("../My_Docs/Plans/UI-Refactor/evidence/00/6fb61fd/capture.cjs","utf8").replaceAll("\r","")
const setup=base.slice(0,base.indexOf("for(const width of [1440,390]"))
 .replace("out=__dirname","out=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/refinement')")
 .replace("viewport:{width,height:", "hasTouch:true,viewport:{width,height:")
 .replace("window.mode=mode;", "window.mode=mode;localStorage.setItem('flowstate:theme',dark?'dark':'light');")
 .replace("const board={...baseBoard,", "cards[0].coverColor='blue';cards[1].coverColor='amber';const board={...baseBoard,background:window.mode,")
async function check(open,B,T,out){
 const assert=require("node:assert/strict")
 const results=[]
 fs.mkdirSync(out,{recursive:true})
 for(const preset of ["ember-horizon","teal-gradient","ocean-glow","slate-minimal","mint-breeze","rose-aurora","cobalt-dawn","sunset-grid"]){
  for(const dark of [false,true]){
   const p=await open(B,1440,dark,preset)
   await p.locator(".board-surface-"+preset).waitFor()
   for(const [width,height] of [[1440,900],[390,844]]){
    await p.setViewportSize({width,height})
    await p.waitForTimeout(225)
    const name=preset+"-"+width+(dark?"-dark":"-light")
    const info=await p.evaluate(()=>({
     overflow:document.documentElement.scrollWidth-innerWidth,
     visible:[...document.querySelectorAll("[data-card-id]")].filter(el=>{
      const r=el.getBoundingClientRect(),a=el.closest(".lane-scroll").getBoundingClientRect()
      return r.left>=0&&r.top>=a.top&&r.right<=innerWidth&&r.bottom<=Math.min(a.bottom,innerHeight)
     }).length
    }))
    assert.equal(info.overflow,0)
    assert.ok(info.visible>0)
    await p.screenshot({path:out+"/"+name+".png"})
    results.push({name,...info})
   }
   if(preset==="ember-horizon"){
    const trigger=p.locator(".lane-controls").first().getByLabel(/^More actions for/)
    await trigger.tap()
    await p.getByRole("menuitem",{name:"Archive list"}).waitFor()
    await p.getByRole("menuitem",{name:"Delete list"}).click()
    await p.getByRole("button",{name:"Keep",exact:true}).last().click()
    assert.equal(await p.evaluate(()=>writes.length),0)
    await trigger.focus()
    await p.keyboard.press("Enter")
    await p.getByRole("menuitem",{name:"Archive list"}).click()
    await p.waitForFunction(()=>writes.length===1)
    assert.match(await p.evaluate(()=>writes[0].key),/list/)
   }
   assert.deepEqual(p.errors,[])
   await p.close()
  }
 }
 fs.writeFileSync(out+"/boards.json",JSON.stringify(results,null,2))
 console.log(results.length+" board views passed")
}
new Function("require","check",setup+"await check(open,B,T,out)}finally{await browser.close()}}main().catch(e=>{console.error(e);process.exitCode=1})")(require,check)
