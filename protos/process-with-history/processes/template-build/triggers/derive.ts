// Triggers of Derive: descriptions, structure, questions.

import type { ProcessContext } from "../../../contract/context.ts";
import { retryOr } from "../lib/events.ts";
import {
  type ExampleDescription,
  isParseError,
  openQuestions,
  P,
  PHASES,
  type Structure,
  stemOf,
} from "../lib/package.ts";

export async function* describeExamples(ctx: ProcessContext) {
  const examples = (ctx.vars.examples as string[]) ?? [];
  const problems: string[] = [];
  for (const file of examples) {
    const path = `${P.descriptionsDir}/${stemOf(file)}.json`;
    const d = ctx.files.readJson<ExampleDescription>(path);
    if (!d) problems.push(`${path} is missing`);
    else if (isParseError(d)) problems.push(`${path} does not parse`);
    else if (!Array.isArray(d.outline) || d.outline.length === 0)
      problems.push(`${path} has no outline`);
    else if (d.outline.some((o) => typeof o.heading !== "string" || !o.heading))
      problems.push(`${path} has an entry with no heading`);
  }
  if (problems.length) yield retryOr(ctx, "descriptionIncomplete", "failed", problems.join("; "));
  else yield { event: "examplesDescribed", reason: `${examples.length} description(s)` };
}

export async function* inferStructure(ctx: ProcessContext) {
  const s = ctx.files.readJson<Structure>(P.structure);
  const problems: string[] = [];
  if (!s) problems.push("structure.json is missing");
  else if (isParseError(s)) problems.push("structure.json does not parse");
  else {
    if (!Array.isArray(s.sections) || !s.sections.length) problems.push("no section");
    for (const sec of s.sections ?? []) {
      if (!sec.id || !sec.heading) problems.push("a section has no id or heading");
      if (!PHASES.includes(sec.phase)) problems.push(`section ${sec.id}: phase "${sec.phase}"`);
    }
    if (!Array.isArray(s.questions)) problems.push("questions is not a list");
  }
  if (!(ctx.files.readText(P.notes) ?? "").trim()) problems.push("derivation_notes.md is empty");
  if (problems.length) {
    yield retryOr(ctx, "structureInvalid", "failed", problems.join("; "));
    return;
  }
  const open = openQuestions(s, ctx.files.readJson(P.answers));
  // After three rounds of questions, what is still open stays a recorded judgement.
  if (open.length && ctx.visitsOf("ResolveAmbiguities") < 3)
    yield { event: "ambiguitiesFound", reason: `${open.length} open question(s)` };
  else yield { event: "structureInferred", reason: `${s?.sections.length} sections` };
}

export async function* resolveAmbiguities(ctx: ProcessContext) {
  const open = openQuestions(ctx.files.readJson(P.structure), ctx.files.readJson(P.answers));
  if (open.length)
    yield { event: "failed", reason: `unanswered: ${open.map((q) => q.id).join(", ")}` };
  else yield "ambiguitiesResolved";
}
