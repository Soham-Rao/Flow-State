// Run from client. Only the historical UI sources are extracted, never the user's files.
const fs = require("node:fs"), path = require("node:path");
const {execFileSync} = require("node:child_process");
const compatibility=process.argv.includes("--preferences");
const editorOnly=process.argv.includes("--editor");
const after = process.argv.includes("--after");
const client = process.cwd();
const evidence = path.resolve("../My_Docs/Plans/UI-Refactor/evidence");
const source = fs.readFileSync(path.join(evidence,"00/6fb61fd/capture.cjs"),"utf8").replaceAll("\r","");
const large=process.argv.includes("--large");
const fixture = source.slice(0,source.indexOf("for(const width of [1440,390]"))
 .replace("length:24","length:"+(large?240:24))
 .replace("await p.addScriptTag({content:code})", `await p.evaluate(()=>{window.shifts=0;new PerformanceObserver(records=>{for(const entry of records.getEntries())if(!entry.hadRecentInput)window.shifts+=entry.value}).observe({type:"layout-shift",buffered:true})});await p.addScriptTag({content:code})`);
const sizes = text => ({raw:Buffer.byteLength(text),gzip:require("node:zlib").gzipSync(text).length});
const median = a => Math.round([...a].sort((a,b)=>a-b)[Math.floor(a.length/2)]*100)/100;
async function run(open,B,T,card,code,css){
 if(compatibility){
   const assert=require("node:assert/strict");
   const p=await open("/settings/general",1440,true,"member");
   await p.locator("select").first().waitFor();
   const saved=await p.evaluate(()=>({
     theme:document.documentElement.dataset.theme,
     font:document.documentElement.dataset.font,
     spacing:document.documentElement.dataset.spacing,
     controls:[...document.querySelectorAll("select")].map(el=>el.value),
     writes:window.writes.length
   }));
   assert.deepEqual(saved,{theme:"dark",font:"plex",spacing:"compact",controls:["plex","compact","never"],writes:0});
   assert.deepEqual(p.errors,[]);
   await p.close();
   return saved;
 }
 const data={js:sizes(code),css:sizes(css)};
 for (const width of [1440,390]){
  const p = await open(B,width);
  p.setDefaultTimeout(4500);
  await p.locator(card).first().evaluate(el=>el.scrollIntoView({block:"center"}));
  const solid=[],cardOpen=[], typing=[], scroll=[], drag=[], frames=[];
  for(let i=0;i<(editorOnly?16:6);i++){
    for(const opaque of (editorOnly && process.cwd()===client ? (i%2?[true,false]:[false,true]) : [false])){
    if(editorOnly)await p.evaluate(flag=>{
      const node=document.getElementById("experiment")||document.head.appendChild(document.createElement("style"));
      node.id="experiment";node.textContent=flag?".board-shade{backdrop-filter:none!important}":"";
    },opaque);
    const delta = await p.evaluate(async sel=>{
      const start=performance.now();
      document.querySelector(sel).click();
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      if(!document.querySelector('[placeholder="Card title"]'))throw Error("No editor");
      return performance.now()-start;
    },card);
    if(i)(opaque?solid:cardOpen).push(delta);
    await p.getByRole("button",{name:"Close",exact:true}).last().click();
    await p.waitForTimeout(200);
    }
  }
  if(editorOnly){
   data[width]={cardOpen:{median:median(cardOpen),samples:cardOpen},solid:solid.length?{median:median(solid),samples:solid}:undefined};
   await p.close();continue;
  }
  const handle=p.locator('[data-card-id="card-1"] [aria-label="Drag to reorder"]').first();
  for(let i=0;i<6;i++){
    await handle.scrollIntoViewIfNeeded();
    const b=await handle.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    await p.mouse.move(x,y);await p.mouse.down();
    await p.evaluate(()=>{window.times=[];window.record=true;const frame=t=>{if(window.record){times.push(t);requestAnimationFrame(frame)}};requestAnimationFrame(frame)});
    await p.mouse.move(x+18,y+50,{steps:10});
    const sample=await p.evaluate(()=>{window.record=false;return times.slice(1).map((t,i)=>t-times[i])});
    if(i && sample.length)drag.push(median(sample));
    await p.keyboard.press("Escape");await p.mouse.up();await p.waitForTimeout(250);
  }
  const boardShift=await p.evaluate(()=>window.shifts);
  await p.close();
  const q=await open(T,width);
  q.setDefaultTimeout(4500);
  await q.getByPlaceholder("Write a message...").first().focus();
  for(let i=0;i<6;i++){
    await q.evaluate(()=>{window.elapsed=null;document.addEventListener("input",()=>{const start=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>window.elapsed=performance.now()-start))},{once:true,capture:true})});
    await q.keyboard.type("a");
    await q.waitForFunction(()=>window.elapsed!==null);
    if(i)typing.push(await q.evaluate(()=>window.elapsed));
    const sample=await q.evaluate(async i=>{
      let el=document.querySelector("[data-message-id]");
      while(el && !(el.scrollHeight>el.clientHeight && /scroll|auto/.test(getComputedStyle(el).overflowY)))el=el.parentElement;
      if(!el)throw Error("Missing scroll container");
      const start=performance.now(), deltas=[];
      let last;
      for(let n=0;n<12;n++){
        el.scrollTop=(el.scrollHeight-el.clientHeight)*(i%2?n/11:1-n/11);
        const now=await new Promise(requestAnimationFrame);
        if(last!==undefined)deltas.push(now-last);
        last=now;
      }
      return [performance.now()-start,deltas];
    },i);
    if(i){scroll.push(sample[0]);frames.push(median(sample[1]))}
  }
  const messages=await q.locator("[data-message-id]").count();
  const threadShift=await q.evaluate(()=>window.shifts);
  await q.close();
  data[width]={boardShift,threadShift,messages};
  for(const [name,samples] of Object.entries({cardOpen,typing,dragFrame:drag,scrollFrame:frames,scroll})){
    if(samples.length!==5)throw Error("Missing samples for "+name);
    data[width][name]={median:median(samples),samples};
  }
 }
 return data;
}
async function benchmark(baseline){
 if(baseline){
  const out=fs.mkdtempSync(path.resolve("node_modules/phase10-base-"));
  const archive=execFileSync("git",["-C","..","archive","6fb61fd:client","src","tailwind.config.ts","tests/pages/boards/board-detail-page.test.tsx"],{maxBuffer:32*1024*1024});
  execFileSync("tar",["-xf","-","-C",out],{input:archive});
  process.chdir(out);
 }
 try {
   const prepared=compatibility?fixture.replace("window.mode=mode;",`window.mode=mode;
    localStorage.setItem("flowstate:theme","dark");
    localStorage.setItem("flowstate:font","plex");
    localStorage.setItem("flowstate:spacing","compact");
    localStorage.setItem("flowstate:threads:badge-mode","never");`).replace("me.permissions=[];me.role=mode","me.permissions=['view_settings'];me.role=mode")
    .replace("window.writes=[]","data['/calendar/feeds']={};data['/notifications/preferences']={dueEmailEnabled:true};window.writes=[]"):fixture;
   const setup=prepared.replace("path.resolve('../node_modules/", "path.resolve(client,'../node_modules/").replace("path.resolve('../Docs/user')","path.resolve(client,'../Docs/user')").replace("const local=p=>require(require.resolve(p,{paths:[cwd]}))","const local=p=>require(require.resolve(p,{paths:[client]}))");
   const data=await new Function("require","__dirname","client","run",setup+"return await run(open,B,T,card,code,css)}finally{await browser.close()}}return main()")(require,evidence,client,run);
   fs.writeFileSync(path.join(evidence,"10",(baseline?"baseline":"candidate")+(large?"-large":"")+(after?"-after":"")+(editorOnly?"-editor":"")+(compatibility?"-preferences":"")+".json"),JSON.stringify(data,null,2));
 }finally{process.chdir(client)}
}
(async()=>{for(const mode of compatibility?["base"]:["base","candidate"])await benchmark(mode==="base")})().catch(e=>{console.error(e);process.exitCode=1});
