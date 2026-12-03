// The TS tools of the process: stages that need no agent.

import type { RuntimeApi, StageContext, StageResult } from "../types.ts";
import { checkPackage } from "./gate.ts";
import { type Anchors, isParseError, P, type Review, type TemplateJson } from "./package.ts";

export const MAX_GATE_ATTEMPTS = 3;

export function listExamples(ctx: StageContext): StageResult {
  const files = ctx.workspace.glob(P.examples).map((p) => p.slice(P.examplesDir.length + 1));
  ctx.vars.examples = files;
  return { ok: true, data: { examples: files } };
}

export function renderSkeleton(ctx: StageContext): StageResult {
  const t = ctx.workspace.readJson<TemplateJson>(P.template);
  if (!t || isParseError(t)) return { ok: false, error: "template.json is missing or does not parse" };
  ctx.workspace.writeText(P.skeleton, skeletonMarkdown(t));
  return { ok: true };
}

export function skeletonMarkdown(t: TemplateJson): string {
  const out: string[] = [`# ${t.name || "Report"} — <Product name>`, "", `_${t.labels?.date ?? "Date"}: <date>_`, ""];
  for (const id of t.layout?.flow ?? []) {
    const box = t.info_boxes?.[id];
    if (box) {
      out.push(`## ${box.title}`, "", "| Field | Value |", "|---|---|");
      for (const f of box.fields ?? []) out.push(`| ${f} | … |`);
      out.push("");
      continue;
    }
    const s = t.sections?.[id];
    if (!s) continue;
    out.push(`## ${s.heading}`, "", `_[${s.type === "views" ? "views" : s.phase}] ${s.guidance} (≈${s.length?.words ?? "?"} words)_`, "");
    if (s.analysis) out.push(`_[analysis] ${s.analysis.guidance}_`, "");
    if (s.type === "views" && t.rating) out.push(`**${t.rating.label}:** ${t.rating.scale.map((v) => `☐ ${v}`).join("  ")}`, "");
  }
  return `${out.join("\n").trimEnd()}\n`;
}

export function runGate(ctx: StageContext): StageResult {
  // A gate entered from the package writer starts a new series of attempts.
  const fresh = ctx.event !== "packageRepaired" && ctx.event !== "repairIneffective";
  const attempts = fresh ? 1 : Number(ctx.vars.gateAttempts ?? 0) + 1;
  const failures = checkPackage(ctx.workspace);
  const anchors: Anchors = { gatePassed: failures.length === 0, attempts, failures, checkedAt: new Date().toISOString() };
  ctx.workspace.writeJson(P.anchors, anchors);
  ctx.vars.gateAttempts = attempts;
  return { ok: true, data: anchors };
}

export function writeHandover(ctx: StageContext): StageResult {
  const ws = ctx.workspace;
  const t = ws.readJson<TemplateJson>(P.template);
  const anchors = ws.readJson<Anchors>(P.anchors);
  const review = ws.readJson<Review>(P.review);
  const notes = ws.readText(P.notes) ?? "";
  const judgements = notes.split("\n").filter((l) => /\[(JUDGEMENT|DESK-CONFLICT|SINGLE-SOURCE)/.test(l));
  const reused = ctx.event === "templateReusable";
  const lines = [
    "# Template package — hand-over",
    "",
    reused ? "The template home already held a gated package: it was **reused**, not rebuilt." : "A new template package was built.",
    "",
    "## Package",
    "",
    ...[P.template, P.styleGuide, P.contentSchema, P.notes, P.skeleton, P.anchors].filter((p) => ws.exists(p)).map((p) => `- \`${p}\``),
    "",
    `Template: **${t && !isParseError(t) ? t.name : "?"}**, ${t && !isParseError(t) ? Object.keys(t.sections ?? {}).length : 0} sections. The companion stage (report from template) consumes it.`,
    "",
    "## Gate",
    "",
    anchors?.gatePassed
      ? `Passed (attempt ${anchors.attempts}).`
      : `**Not passed** after ${anchors?.attempts ?? 0} attempts. Failures:\n\n${(anchors?.failures ?? []).map((f) => `- [${f.group}] ${f.message}`).join("\n")}`,
    "",
    "## Review",
    "",
    review ? `${review.decision} by ${review.reviewer ?? "?"}${review.feedback ? `: ${review.feedback}` : ""}` : "No review recorded.",
    "",
    "## For you to settle",
    "",
    judgements.length ? judgements.map((l) => `- ${l.replace(/^[-*]\s*/, "")}`).join("\n") : "Nothing: no judgement was recorded.",
    "",
  ];
  ws.writeText(P.handover, lines.join("\n"));
  return { ok: true };
}

export function writeFailure(ctx: StageContext): StageResult {
  const failure = (ctx.vars.failure ?? {}) as { state?: string; reason?: string };
  ctx.workspace.writeText(
    P.failure,
    [
      "# Template build stopped",
      "",
      `- Stage: **${failure.state ?? "?"}**`,
      `- Reason: ${failure.reason ?? "unknown"}`,
      "",
      "Stage records are in `.process/stages/`.",
      "",
    ].join("\n"),
  );
  return { ok: true };
}

export function registerTemplateTools(rt: RuntimeApi): void {
  rt.registerTool("listExamples", listExamples);
  rt.registerTool("renderSkeleton", renderSkeleton);
  rt.registerTool("runGate", runGate);
  rt.registerTool("writeHandover", writeHandover);
  rt.registerTool("writeFailure", writeFailure);
}
