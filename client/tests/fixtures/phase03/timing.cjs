const fs=require('node:fs'),path=require('node:path')
const script=fs.readFileSync(path.resolve(__dirname,'capture.cjs'),'utf8')
const prefix=script.slice(0,script.indexOf('const actions=original'))
const measure=`
const timing={}
for(const width of [1440,390]){
const p=await open(B,width)
await p.locator(card).waitFor()
await p.locator(card).evaluate(e=>e.scrollIntoView({block:'center'}))
const cardOpen=[],typing=[]
for(let i=0;i<6;i++){
 const delta=await p.evaluate(async sel=>{
 const target=document.querySelector(sel)
 const start=performance.now()
 target.click()
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
 if(!document.querySelector('[placeholder="Card title"]'))throw Error('No editor')
 return performance.now()-start
 },card)
 if(i)cardOpen.push(delta)
 await p.getByRole('button',{name:'Close',exact:true}).last().click()
 await p.waitForTimeout(170)
}
await p.close()
const q=await open(T,width)
const input=q.getByPlaceholder('Write a message...').first()
await input.focus()
for(let i=0;i<6;i++){
 await q.evaluate(()=>{window.elapsed=null;document.addEventListener('input',()=>{const start=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>window.elapsed=performance.now()-start))},{once:true,capture:true})})
 await q.keyboard.type('a')
 await q.waitForFunction(()=>window.elapsed!==null)
 if(i)typing.push(await q.evaluate(()=>window.elapsed))
}
await q.close()
timing[width]={cardOpen,typing}
}
const result=path.resolve('../My_Docs/Plans/UI-Refactor/evidence/03/timing-'+process.argv[2]+'.json')
fs.writeFileSync(result,JSON.stringify(timing,null,2));console.log(timing)
}finally{await browser.close()}}
main().catch(e=>{console.error(e);process.exitCode=1})
`
new Function('require','__dirname','measure',prefix+"\nif(process.argv[2]==='base')setup=original.slice(0,original.indexOf('for(const width of [1440,390]'));new Function('require','__dirname',setup+measure)(require,__dirname)")(require,__dirname,measure)
