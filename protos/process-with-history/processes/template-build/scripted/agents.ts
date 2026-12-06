// Scripted stand-ins for the agent states (prompts/): a deterministic layer that derives the
// house format of Markdown examples with plain parsing and writes exactly the artifacts an agent
// would, so the whole process runs offline. Faults are injected through the run variable
// `faults` ({skipDeskRules: true, …}) to drive the gate and retry paths in tests.

import type { ProcessContext } from "../../../contract/context.ts";
import { readDescriptions } from "../lib/gate.ts";
import {
  type Anchors,
  type ExampleDescription,
  isParseError,
  type OutlineEntry,
  P,
  type Review,
  type Structure,
  type StructureSection,
  stemOf,
  type TemplateJson,
} from "../lib/package.ts";

export type ScriptedFaults = {
  /** WriteTemplate does not carry desk_rules.md into the home (only the gate sees it). */
  skipDeskRules?: boolean;
  /** RepairPackage changes nothing (drives the gate to exhaustion). */
  repairDoesNothing?: boolean;
  /** DescribeExamples writes an empty outline on its first attempt (drives the retry). */
  emptyOutlineOnce?: boolean;
  /** InferStructure asks no question even where examples disagree. */
  noQuestions?: boolean;
};

const JUDGEMENT_RE =
  /\b(we believe|in our view|we think|we see|vs\.?|versus|relative to|compared (?:with|to)|against the reference suite|peers?|attractive|concern(?:s|ing)?|at odds)\b/i;

export function describeMarkdown(file: string, text: string): ExampleDescription {
  const lines = text.split(/\r?\n/);
  const title = (lines.find((l) => /^#\s/.test(l)) ?? "").replace(/^#\s+/, "").trim();
  const outline: OutlineEntry[] = [];
  let rating: ExampleDescription["rating"] = null;
  let current: { heading: string; level: number; body: string[] } | undefined;
  const flush = () => {
    if (!current) return;
    const body = current.body.join("\n").trim();
    const fieldLines = current.body.filter((l) => /^\s*[-*]\s+\*\*[^*]+:\*\*/.test(l));
    const fields = fieldLines.map((l) =>
      (l.match(/\*\*([^*]+):\*\*/) as RegExpMatchArray)[1].trim(),
    );
    const r = body.match(/\*\*Rating:\*\*\s*([^(\n]+?)\s*(?:\(Scale:\s*([^)]+)\))?\s*$/m);
    const kind: OutlineEntry["kind"] = r ? "views" : fieldLines.length >= 2 ? "infobox" : "prose";
    if (r)
      rating = {
        label: "Rating",
        scale: (r[2] ?? r[1])
          .split("/")
          .map((s) => s.trim())
          .filter(Boolean),
      };
    const prose = body
      .replace(/^\s*[-*]\s+\*\*[^*]+:\*\*.*$/gm, "")
      .replace(/\*\*Rating:\*\*.*$/m, "");
    const sentences = prose
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 12);
    outline.push({
      heading: current.heading,
      level: current.level,
      kind,
      words: body.split(/\s+/).filter(Boolean).length,
      judgement: kind === "views" || JUDGEMENT_RE.test(prose),
      facts: sentences.slice(0, 4).map(factKind),
      ...(kind === "infobox" ? { fields } : {}),
    });
  };
  for (const line of lines) {
    const m = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (m) {
      flush();
      current = { heading: m[2], level: m[1].length - 1, body: [] };
    } else current?.body.push(line);
  }
  flush();
  const voice = /\b(we|our)\b/i.test(text)
    ? "first person plural (the house speaks as 'we'), formal"
    : "third person, formal";
  return { file, title, language: "en", outline, rating, voice };
}

/** A kind of fact, never a value: the sentence's opening words, figures masked. */
function factKind(sentence: string): string {
  return sentence
    .replace(/[0-9][0-9.,%]*/g, "<n>")
    .split(/\s+/)
    .slice(0, 8)
    .join(" ")
    .replace(/[.,;:]$/, "");
}

export function slug(heading: string): string {
  return heading
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function inferStructure(
  descriptions: ExampleDescription[],
  answers: Record<string, unknown>,
  faults: ScriptedFaults = {},
) {
  const n = descriptions.length;
  type Seen = { entry: OutlineEntry; files: string[]; order: number };
  const seen = new Map<string, Seen>();
  // Union order: a heading first seen in a later example goes right after its predecessor there.
  descriptions.forEach((d, di) => {
    let previous = -1;
    for (const o of d.outline.filter((x) => x.level === 1)) {
      const id = slug(o.heading);
      const s = seen.get(id);
      if (s) {
        s.files.push(d.file);
        s.entry = {
          ...s.entry,
          judgement: s.entry.judgement || o.judgement,
          words: s.entry.words + o.words,
          facts: [...new Set([...s.entry.facts, ...o.facts])],
        };
        previous = s.order;
      } else {
        const order = di === 0 ? previous + 1 : previous + 0.01 * di;
        seen.set(id, { entry: { ...o }, files: [d.file], order });
        previous = order;
      }
    }
  });
  const notes: string[] = [];
  const questions: Structure["questions"] = [];
  const sections: StructureSection[] = [];
  const infoBoxes: Structure["infoBoxes"] = [];
  if (n === 1)
    notes.push(
      `- [SINGLE-SOURCE] One example (${descriptions[0].file}): every element is that document's.`,
    );
  for (const [id, s] of [...seen.entries()].sort((a, b) => a[1].order - b[1].order)) {
    const files = s.files;
    if (files.length < n) {
      const qid = `include_${id}`;
      const a = answers[qid];
      if (a === undefined && !faults.noQuestions) {
        questions.push({
          id: qid,
          question: `"${s.entry.heading}" is printed by ${files.length} of ${n} examples (${files.join(", ")}). Include it as a section of the template?`,
          options: ["yes", "no"],
        });
        continue;
      }
      if (a !== undefined && !/^(y|yes|include|true)/i.test(String(a))) {
        notes.push(`- [JUDGEMENT:${qid}] "${s.entry.heading}" left out (answer: ${a}).`);
        continue;
      }
      notes.push(
        `- [JUDGEMENT:${qid}] "${s.entry.heading}" kept although only ${files.join(", ")} print it (answer: ${a ?? "none asked"}).`,
      );
    }
    notes.push(`- [CONFIRMED:${id}] "${s.entry.heading}" printed by ${files.join(", ")}.`);
    if (s.entry.kind === "infobox") {
      infoBoxes.push({ id, title: s.entry.heading, fields: s.entry.fields ?? [] });
      continue;
    }
    const views = s.entry.kind === "views";
    const phase = views ? "analysis" : s.entry.judgement ? "both" : "retrieval";
    if (!views)
      notes.push(
        `- [PHASE:${id}] ${phase}: ${s.entry.judgement ? "an example judges or compares there" : "description throughout"}.`,
      );
    sections.push({
      id,
      heading: s.entry.heading,
      type: views ? "views" : "prose",
      phase,
      guidance: `The facts the examples give under "${s.entry.heading}".`,
      ...(phase !== "retrieval"
        ? {
            analysisGuidance: views
              ? "The house's judgement: pros, points of attention, the rating."
              : "Read the facts against the reference suite or the peers they cite; close on what it means for the strategy.",
          }
        : {}),
      words: Math.round(s.entry.words / files.length),
      facts: s.entry.facts,
      sources: files,
    });
  }
  const rating = descriptions.find((d) => d.rating)?.rating ?? null;
  if (rating) notes.push(`- [CONFIRMED:rating] scale ${rating.scale.join(" / ")}.`);
  const structure: Structure = {
    name: descriptions[0]?.title.replace(/\s*[—–-].*$/, "").trim() || "House report",
    language: descriptions[0]?.language ?? "en",
    layout: "single-column",
    sections,
    infoBoxes,
    rating,
    questions,
  };
  return { structure, notes };
}

export function templateFromStructure(s: Structure): TemplateJson {
  return {
    name: s.name,
    language: s.language,
    layout: {
      mode: s.layout,
      flow: [...s.infoBoxes.map((b) => b.id), ...s.sections.map((x) => x.id)],
    },
    sections: Object.fromEntries(
      s.sections.map((x) => [
        x.id,
        {
          heading: x.heading,
          type: x.type,
          phase: x.phase,
          guidance: x.guidance,
          ...(x.analysisGuidance
            ? {
                analysis: {
                  guidance: x.analysisGuidance,
                  max_words: Math.max(30, Math.round(x.words / 3)),
                },
              }
            : {}),
          length: { words: x.words },
        },
      ]),
    ),
    info_boxes: Object.fromEntries(
      s.infoBoxes.map((b) => [b.id, { title: b.title, fields: b.fields }]),
    ),
    rating: s.rating,
    labels: { date: "Date", sources: "Sources" },
  };
}

export function styleGuideMarkdown(
  t: TemplateJson,
  s: Structure,
  voice: string,
  deskRules?: string,
): string {
  const out = [
    `# Style guide — ${t.name}`,
    "",
    "## Voice",
    "",
    `- ${voice}.`,
    "- Retain enumerations verbatim; each fact said once, in the section that owns it.",
    "",
  ];
  out.push("## Length", "");
  for (const x of s.sections) out.push(`- ${x.heading}: about ${x.words} words.`);
  out.push(
    "",
    "## Rating scale",
    "",
    t.rating
      ? `${t.rating.label}: ${t.rating.scale.join(" / ")}. Propose-and-flag where the examples do not define a grade.`
      : "No rating: invent none.",
    "",
  );
  out.push("## Must-include checklists", "");
  for (const x of s.sections) {
    out.push(`### ${x.heading}`, "");
    for (const f of x.facts.length ? x.facts : ["the facts the examples give here"])
      out.push(`- ${f}`);
    out.push("");
    if (x.analysisGuidance && x.type === "prose")
      out.push(`### ${x.heading} (analysis)`, "", `- ${x.analysisGuidance}`, "");
  }
  if (deskRules)
    out.push("## Desk rules", "", "The rules in `desk_rules.md` win where this guide differs.", "");
  return `${out.join("\n").trimEnd()}\n`;
}

export function contentSchemaMarkdown(t: TemplateJson): string {
  const example = {
    sections: Object.fromEntries(
      Object.keys(t.sections).map((id) => [id, { text: "…", sources: ["<document>#p<page>"] }]),
    ),
    info_boxes: Object.fromEntries(
      Object.entries(t.info_boxes).map(([id, b]) => [
        id,
        Object.fromEntries(b.fields.map((f) => [f, "…"])),
      ]),
    ),
    ...(t.rating ? { rating: t.rating.scale[0] } : {}),
  };
  return [
    `# Content schema — ${t.name}`,
    "",
    "A generator fills `content.json` with this shape, keyed by the template's own ids:",
    "",
    "```json",
    JSON.stringify(example, null, 2),
    "```",
    "",
    "Every `text` carries its sources; a figure without a source is not printed.",
    "",
  ].join("\n");
}

function writeNotes(ctx: ProcessContext, lines: string[], heading: string) {
  const previous = ctx.files.readText(P.notes);
  const block = [`## ${heading}`, "", ...lines, ""].join("\n");
  ctx.files.writeText(
    P.notes,
    previous ? `${previous.trimEnd()}\n\n${block}` : `# Derivation notes\n\n${block}`,
  );
}

export function DescribeExamples(ctx: ProcessContext) {
  const faults = (ctx.vars.faults ?? {}) as ScriptedFaults;
  for (const file of (ctx.vars.examples as string[]) ?? []) {
    const text = ctx.files.readText(`${P.examplesDir}/${file}`) ?? "";
    const d = describeMarkdown(file, text);
    if (faults.emptyOutlineOnce && ctx.attempt === 1) d.outline = [];
    ctx.files.writeJson(`${P.descriptionsDir}/${stemOf(file)}.json`, d);
  }
  ctx.result = { ok: true, data: { status: "done", summary: "examples described" } };
}

export function InferStructure(ctx: ProcessContext) {
  const faults = (ctx.vars.faults ?? {}) as ScriptedFaults;
  const answers = ctx.files.readJson<Record<string, unknown>>(P.answers);
  const { structure, notes } = inferStructure(
    readDescriptions(ctx.files),
    answers && !isParseError(answers) ? answers : {},
    faults,
  );
  const review = ctx.files.readJson<Review>(P.review);
  if (ctx.event === "revisionRequested" && review && !isParseError(review) && review.feedback)
    notes.push(`- [REVISION] ${review.feedback}`);
  ctx.files.writeJson(P.structure, structure);
  writeNotes(ctx, notes, `Structure (round ${ctx.visits})`);
  ctx.result = {
    ok: true,
    data: {
      status: "done",
      summary: `${structure.sections.length} sections, ${structure.questions.length} questions`,
    },
  };
}

export function WriteTemplate(ctx: ProcessContext) {
  const faults = (ctx.vars.faults ?? {}) as ScriptedFaults;
  const s = ctx.files.readJson<Structure>(P.structure) as Structure;
  ctx.files.writeJson(P.template, templateFromStructure(s));
  const desk = ctx.files.readText(P.deskRules);
  if (desk !== undefined && !faults.skipDeskRules) ctx.files.writeText(P.homeDeskRules, desk);
  ctx.result = { ok: true, data: { status: "done" } };
}

export function WriteStyleGuide(ctx: ProcessContext) {
  const t = ctx.files.readJson<TemplateJson>(P.template) as TemplateJson;
  const s = ctx.files.readJson<Structure>(P.structure) as Structure;
  const voice = readDescriptions(ctx.files)[0]?.voice ?? "formal";
  ctx.files.writeText(
    P.styleGuide,
    styleGuideMarkdown(t, s, voice, ctx.files.readText(P.deskRules)),
  );
  ctx.result = { ok: true, data: { status: "done" } };
}

export function WriteContentSchema(ctx: ProcessContext) {
  ctx.files.writeText(
    P.contentSchema,
    contentSchemaMarkdown(ctx.files.readJson<TemplateJson>(P.template) as TemplateJson),
  );
  ctx.result = { ok: true, data: { status: "done" } };
}

export function RepairPackage(ctx: ProcessContext) {
  const faults = (ctx.vars.faults ?? {}) as ScriptedFaults;
  if (faults.repairDoesNothing) {
    ctx.result = { ok: true, data: { status: "blocked", summary: "repair skipped (fault)" } };
    return;
  }
  const a = ctx.files.readJson<Anchors>(P.anchors) as Anchors;
  const fixed: string[] = [];
  for (const f of a.failures) {
    if (f.group === "DESK") {
      ctx.files.writeText(P.homeDeskRules, ctx.files.readText(P.deskRules) ?? "");
      fixed.push("- [REPAIR:DESK] desk_rules.md carried over verbatim.");
    }
  }
  if (fixed.length) writeNotes(ctx, fixed, `Repair (gate attempt ${a.attempts})`);
  ctx.result = { ok: true, data: { status: fixed.length ? "done" : "blocked" } };
}
