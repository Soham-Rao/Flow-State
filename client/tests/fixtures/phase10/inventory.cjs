// Run in client. Report textual occurrences and paths without copying field values.
const fs=require("node:fs"), path=require("node:path"), crypto=require("node:crypto");
const files=fs.readdirSync("src",{recursive:true}).map(f=>"src/"+f.replaceAll("\\","/")).filter(f=>fs.statSync(f).isFile()).sort();
const patterns={
 button:/<button/g, input:/<input/g, textarea:/<textarea/g, select:/<select\b/g,
 nativeDate:/type\s*=\s*["'](?:date|datetime-local|time)["']/g, color:/type=["']color["']/g,
 nativePrompt:/\b(?:alert|prompt|confirm)\s*\(/g,
 blur:/backdrop-blur/g,gradient:/gradient/g,overlay:/fixed inset-0/g,
 form:/<form\b/g, validationOff:/<form\b[^>]*noValidate/g, required:/\srequired(?:\s|=|\/?>)/g,
 legacy:/from ["'][^"']*(?:glassmorphism|board-glass|home-page)\.styles["']/g
};
const counts={}, byFile={};
for(const key of Object.keys(patterns)) counts[key]=0;
const hash=crypto.createHash("sha256");
for(const f of [...files,"package.json","../bun.lock","tailwind.config.ts"]){
 const bytes=fs.readFileSync(f);
 hash.update(f+"\0").update(bytes).update("\0");
 if(!files.includes(f)) continue;
 for(const [key,re] of Object.entries(patterns)){
   const n=(bytes.toString().match(re)||[]).length;
   if(n)(byFile[f]??={})[key]=n;
   counts[key]+=n;
 }
}
const fingerprint=hash.digest("hex");
fs.writeFileSync(path.resolve("../My_Docs/Plans/UI-Refactor/evidence/10/inventory.json"),JSON.stringify({fingerprint,counts,byFile},null,2));
console.log(fingerprint,counts);
