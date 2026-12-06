// Handler layer "inputs": the states that need data a person would give. Each asks through
// ctx.ask() with a generic kind (files, questions, approval) — whoever answers (a person, an
// agent, a script) is the engine's business — and writes the answer as the state's outputs.

import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ProcessContext } from "../../../../contract/context.ts";
import {
  isParseError,
  openQuestions,
  P,
  type Review as ReviewRecord,
  type Structure,
} from "../../lib/package.ts";

export async function RequestExamples(ctx: ProcessContext) {
  const response = await ctx.ask({
    kind: "files",
    prompt:
      "No example report of the house was found. Provide at least one house-format example report (Markdown).",
    payload: { targetDir: P.examplesDir, pattern: "*.md" },
  });
  ctx.result = { ok: !!response, data: response };
  if (!response) return;
  for (const [name, content] of Object.entries((response.files ?? {}) as Record<string, string>)) {
    const safe = name.replace(/^.*[\\/]/, "");
    if (safe.endsWith(".md")) ctx.files.writeText(`${P.examplesDir}/${safe}`, content);
  }
  if (typeof response.copyFrom === "string") {
    const dir = resolve(response.copyFrom);
    if (existsSync(dir)) {
      mkdirSync(join(ctx.files.root, P.examplesDir), { recursive: true });
      for (const name of readdirSync(dir).filter((n) => n.endsWith(".md")))
        copyFileSync(join(dir, name), join(ctx.files.root, P.examplesDir, name));
    }
  }
}

export async function ResolveAmbiguities(ctx: ProcessContext) {
  const structure = ctx.files.readJson<Structure>(P.structure);
  const previous = ctx.files.readJson<Record<string, unknown>>(P.answers);
  const answers = { ...(previous && !isParseError(previous) ? previous : {}) };
  const questions = openQuestions(
    structure && !isParseError(structure) ? structure : undefined,
    answers,
  );
  const response = await ctx.ask({
    kind: "questions",
    prompt: "The examples leave these format questions open. Answer each one.",
    payload: { questions },
    files: [P.structure, P.notes, P.descriptions],
    role:
      "You stand in for the house's analyst, who knows its report format. Answer every question from what the examples show; " +
      "where they cannot settle it, choose the answer that keeps the format closest to the majority of the examples.",
  });
  ctx.result = { ok: !!response, data: response };
  for (const [id, a] of Object.entries((response?.answers ?? {}) as Record<string, unknown>))
    if (a !== undefined && a !== null && String(a).trim() !== "") answers[id] = a;
  if (response) ctx.files.writeJson(P.answers, answers);
}

export async function Review(ctx: ProcessContext) {
  const notes = ctx.files.readText(P.notes) ?? "";
  const gate = ctx.files.readJson<{
    gatePassed?: boolean;
    failures?: { group: string; message: string }[];
  }>(P.anchors);
  const judgements = notes
    .split("\n")
    .filter((l) => /\[(JUDGEMENT|SINGLE-SOURCE|DESK-CONFLICT)/.test(l));
  const summary = [
    ctx.files.readText(P.skeleton) ?? "",
    `Gate: ${gate?.gatePassed ? "passed" : `NOT passed — ${(gate?.failures ?? []).map((f) => `[${f.group}] ${f.message}`).join("; ")}`}`,
    ...judgements,
  ].join("\n");
  const response = await ctx.ask({
    kind: "approval",
    prompt: "Review the template package: approve it, or ask for a revision with feedback.",
    payload: { summary, revisions: Number(ctx.vars.revisions ?? 0) },
    files: [P.template, P.styleGuide, P.contentSchema, P.notes, P.skeleton, P.anchors],
    role:
      "You stand in for the desk reviewing a report template package. Approve when the skeleton shows every section the examples " +
      "print, in their order, with sensible guidance; otherwise ask for a revision with concrete feedback.",
  });
  ctx.result = { ok: !!response, data: response };
  const decision =
    response?.decision === "revise"
      ? "revise"
      : response?.decision === "approve"
        ? "approve"
        : undefined;
  if (!decision) return;
  const revisions = Number(ctx.vars.revisions ?? 0) + (decision === "revise" ? 1 : 0);
  ctx.vars.revisions = revisions;
  const review: ReviewRecord = {
    decision,
    feedback: typeof response?.feedback === "string" ? response.feedback : undefined,
    reviewer: response?.respondent,
    revisions,
  };
  ctx.files.writeJson(P.review, review);
}
