// Builds an agent stage's prompt from the state config: what the stage is for, the declared
// inputs (with whether each exists), the declared outputs the triggers will check, the stage's
// own instructions, and the reply contract.

import type { ProcessContext } from "../../contract/context.ts";

export const REPLY_CONTRACT = `When you are done, reply with ONE JSON object and nothing else:
{"status": "done" | "blocked", "summary": "<one sentence>", "variables": {<declared output variables, if any>}}
The process does not read your summary to decide: a trigger checks the declared output files.`;

export function buildStagePrompt(ctx: ProcessContext, instructions: string): string {
  const { state, files: workspace, vars } = ctx;
  const cfg = state;
  const lines: string[] = [];
  lines.push(`# Stage ${state.path.join(" › ")}`, "");
  if (cfg.description) lines.push(cfg.description, "");
  if (cfg.outcome) lines.push(`Expected outcome: ${cfg.outcome}`, "");
  lines.push("The current directory is the workspace. Every path below is relative to it.", "");

  lines.push("## Inputs", "");
  for (const f of cfg.inputs?.files ?? []) {
    const found = workspace.glob(f.path);
    const status = found.length
      ? `present: ${found.join(", ")}`
      : f.required
        ? "MISSING"
        : "absent";
    lines.push(
      `- \`${f.path}\` (${f.required ? "required" : "optional"}; ${status}) — ${f.description ?? ""}`,
    );
  }
  for (const v of cfg.inputs?.variables ?? [])
    lines.push(
      `- variable \`${v.name}\` = ${JSON.stringify(vars[v.name] ?? null)} — ${v.description ?? ""}`,
    );
  if (!cfg.inputs?.files?.length && !cfg.inputs?.variables?.length) lines.push("- none");
  lines.push("");

  lines.push("## Outputs you must produce", "");
  for (const f of cfg.outputs?.files ?? [])
    lines.push(
      `- \`${f.path}\`${f.required ? "" : " (if it needs changing)"} — ${f.description ?? ""}`,
    );
  for (const v of cfg.outputs?.variables ?? [])
    lines.push(`- variable \`${v.name}\` (return it under "variables") — ${v.description ?? ""}`);
  lines.push("", "Write nothing else in the workspace.", "");

  if (ctx.attempt > 1 && ctx.previousReason) {
    lines.push(
      "## Your previous attempt was rejected",
      "",
      ctx.previousReason,
      "",
      "Fix exactly this.",
      "",
    );
  }
  lines.push("## Instructions", "", instructions.trim(), "", "## Reply", "", REPLY_CONTRACT, "");
  return lines.join("\n");
}

/** The last JSON object of an agent's reply (a ```json block, or the last balanced {...}). */
export function parseAgentReply(text: string): Record<string, unknown> | undefined {
  const fenced = [...text.matchAll(/```(?:json)?\s*\n([\s\S]*?)```/g)].map((m) => m[1]);
  for (const candidate of fenced.reverse()) {
    const v = tryParse(candidate);
    if (v) return v;
  }
  const end = text.lastIndexOf("}");
  for (
    let start = text.lastIndexOf("{", end);
    start >= 0;
    start = text.lastIndexOf("{", start - 1)
  ) {
    const v = tryParse(text.slice(start, end + 1));
    if (v) return v;
  }
  return undefined;
}

function tryParse(s: string): Record<string, unknown> | undefined {
  try {
    const v = JSON.parse(s.trim());
    return v && typeof v === "object" && !Array.isArray(v) ? v : undefined;
  } catch {
    return undefined;
  }
}
