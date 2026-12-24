// Reuse the deterministic browser exercises without overwriting earlier captures.
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const pass = process.env.FLOWSTATE_REFINEMENT ? "refinement" : "10";
const root = "../My_Docs/Plans/UI-Refactor/evidence/" + pass;
const phases = ["04","05","06","07a","07b","08","09"];
const failures = [];
for (const phase of phases) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(phase)) continue;
  const file = path.resolve(__dirname, "../phase" + phase, "capture.cjs");
  const source = fs.readFileSync(file,"utf8");
  const dest = root + "/" + phase;
  const script = source.replace("evidence/" + phase + "'", "evidence/" + pass + "/" + phase + "'");
  if (source === script) throw new Error("Unknown output location for " + phase);
  fs.mkdirSync(dest,{recursive:true});
  const result = spawnSync(process.execPath, ["-"], { input:script, encoding:"utf8",timeout:180000 });
  if (result.error || result.status !== 0) {
    failures.push(phase);
    console.error(phase, result.error ?? result.stderr.slice(-1250));
  } else console.log(phase,"passed");
}
if (failures.length) process.exitCode = 1;
