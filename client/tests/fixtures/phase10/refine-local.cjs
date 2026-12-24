// Keep Phase 10 evidence immutable while checking the refinement pass.
process.env.FLOWSTATE_REFINEMENT = "1";
require("./replay.cjs");
if (!process.exitCode && process.argv.length === 2) require("./reflow.cjs");
