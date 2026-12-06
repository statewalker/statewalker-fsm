// Handler layer "tools": the states whose work is deterministic code. Each export named after a
// state runs on that state's entry and sets ctx.result; the state's trigger reads the files.

import type { ProcessContext, StageResult } from "../../../../contract/context.ts";
import { checkPackage } from "../../lib/gate.ts";
import {
  type Anchors,
  isParseError,
  P,
  type Review,
  type TemplateJson,
} from "../../lib/package.ts";

type StageContext = ProcessContext;

function listExamples(ctx: StageContext): StageResult {
  const files = ctx.files.glob(P.examples).map((p) => p.slice(P.examplesDir.length + 1));
  ctx.vars.examples = files;
  return { ok: true, data: { examples: files } };
}

function renderSkeleton(ctx: StageContext): StageResult {
  const t = ctx.files.readJson<TemplateJson>(P.template);
  if (!t || isParseError(t))
    return { ok: false, error: "template.json is missing or does not parse" };
  ctx.files.writeText(P.skeleton, skeletonMarkdown(t));
  return { ok: true };
}

export function skeletonMarkdown(t: TemplateJson): string {
  const out: string[] = [
    `# ${t.name || "Report"} — <Product name>`,
    "",
    `_${t.labels?.date ?? "Date"}: <date>_`,
    "",
  ];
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
    out.push(
      `## ${s.heading}`,
      "",
      `_[${s.type === "views" ? "views" : s.phase}] ${s.guidance} (≈${s.length?.words ?? "?"} words)_`,
      "",
    );
    if (s.analysis) out.push(`_[analysis] ${s.analysis.guidance}_`, "");
    if (s.type === "views" && t.rating)
      out.push(`**${t.rating.label}:** ${t.rating.scale.map((v) => `☐ ${v}`).join("  ")}`, "");
  }
  return `${out.join("\n").trimEnd()}\n`;
}

function runGate(ctx: StageContext): StageResult {
  // A gate entered from the package writer starts a new series of attempts.
  const fresh = ctx.event !== "packageRepaired" && ctx.event !== "repairIneffective";
  const attempts = fresh ? 1 : Number(ctx.vars.gateAttempts ?? 0) + 1;
  const failures = checkPackage(ctx.files);
  const anchors: Anchors = {
    gatePassed: failures.length === 0,
    attempts,
    failures,
    checkedAt: new Date().toISOString(),
  };
  ctx.files.writeJson(P.anchors, anchors);
  ctx.vars.gateAttempts = attempts;
  return { ok: true, data: anchors };
}

function writeHandover(ctx: StageContext): StageResult {
  const ws = ctx.files;
  const t = ws.readJson<TemplateJson>(P.template);
  const anchors = ws.readJson<Anchors>(P.anchors);
  const review = ws.readJson<Review>(P.review);
  const notes = ws.readText(P.notes) ?? "";
  const judgements = notes
    .split("\n")
    .filter((l) => /\[(JUDGEMENT|DESK-CONFLICT|SINGLE-SOURCE)/.test(l));
  const reused = ctx.event === "templateReusable";
  const lines = [
    "# Template package — hand-over",
    "",
    reused
      ? "The template home already held a gated package: it was **reused**, not rebuilt."
      : "A new template package was built.",
    "",
    "## Package",
    "",
    ...[P.template, P.styleGuide, P.contentSchema, P.notes, P.skeleton, P.anchors]
      .filter((p) => ws.exists(p))
      .map((p) => `- \`${p}\``),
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
    review
      ? `${review.decision} by ${review.reviewer ?? "?"}${review.feedback ? `: ${review.feedback}` : ""}`
      : "No review recorded.",
    "",
    "## For you to settle",
    "",
    judgements.length
      ? judgements.map((l) => `- ${l.replace(/^[-*]\s*/, "")}`).join("\n")
      : "Nothing: no judgement was recorded.",
    "",
  ];
  ws.writeText(P.handover, lines.join("\n"));
  return { ok: true };
}

function writeFailure(ctx: StageContext): StageResult {
  const failure = (ctx.vars.failure ?? {}) as { state?: string; reason?: string };
  ctx.files.writeText(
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

export function CollectExamples(ctx: ProcessContext) {
  ctx.result = listExamples(ctx);
}
export function RenderSkeleton(ctx: ProcessContext) {
  ctx.result = renderSkeleton(ctx);
}
export function RunGate(ctx: ProcessContext) {
  ctx.result = runGate(ctx);
}
export function Handover(ctx: ProcessContext) {
  ctx.result = writeHandover(ctx);
}
export function Failed(ctx: ProcessContext) {
  ctx.result = writeFailure(ctx);
}
