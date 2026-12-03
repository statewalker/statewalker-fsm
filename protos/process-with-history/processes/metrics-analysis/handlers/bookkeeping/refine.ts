// Handler layer "bookkeeping": run state the chart's guards read. Refine runs once per run: the
// auditor's trigger reads `refined` to decide between another pass and shipping with findings.

import type { ProcessContext } from "../../../../contract/context.ts";

export function Refine(ctx: ProcessContext) {
  ctx.vars.refined = true;
  return () => ctx.log(`refinement pass done (${ctx.changes.files.length} file change(s))`);
}
