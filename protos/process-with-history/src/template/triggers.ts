// One trigger per leaf state. A trigger observes the state's declared outputs — files, their
// changes, variables, what the executor returned — and returns the event that moves the process.
// A trigger never trusts an agent's claim: it reads the artifacts.

import { changedFiles } from "../observe.ts";
import type { RuntimeApi, Trigger, TriggerContext, TriggerOutcome } from "../types.ts";
import {
  type Anchors,
  type ExampleDescription,
  isParseError,
  openQuestions,
  P,
  PHASES,
  type Review,
  type Structure,
  stemOf,
  type TemplateJson,
} from "./package.ts";
import { MAX_GATE_ATTEMPTS } from "./tools.ts";

/** Retry once through the self-loop, then fail. */
function retryOrFail(ctx: TriggerContext, retryEvent: string, reason: string): TriggerOutcome {
  return ctx.attempt < 2 ? { event: retryEvent, reason } : { event: "failed", reason };
}

const notChanged = (ctx: TriggerContext, path: string) => ctx.changes.files.every((f) => f.path !== path || f.change === "removed");

export const triggers: Record<string, Trigger> = {
  checkExisting: {
    emits: ["templateReusable", "buildRequired"],
    run({ workspace, vars }) {
      if (vars.forceRebuild === true || vars.forceRebuild === "true") return { event: "buildRequired", reason: "rebuild asked" };
      const anchors = workspace.readJson<Anchors>(P.anchors);
      const template = workspace.readJson(P.template);
      if (anchors && !isParseError(anchors) && anchors.gatePassed && template && !isParseError(template))
        return { event: "templateReusable", reason: `gate passed at ${anchors.checkedAt}` };
      return { event: "buildRequired", reason: anchors ? "the home's gate did not pass" : "the home is empty" };
    },
  },

  collectExamples: {
    emits: ["examplesFound", "examplesMissing"],
    run({ vars }) {
      const examples = Array.isArray(vars.examples) ? vars.examples : [];
      return examples.length
        ? { event: "examplesFound", reason: `${examples.length} example(s)` }
        : { event: "examplesMissing", reason: "examples/ holds no report" };
    },
  },

  requestExamples: {
    emits: ["examplesProvided", "failed"],
    run(ctx) {
      const added = changedFiles(ctx.changes, P.examples);
      return added.length
        ? { event: "examplesProvided", reason: `added ${added.join(", ")}` }
        : { event: "failed", reason: "no example report was provided" };
    },
  },

  describeExamples: {
    emits: ["examplesDescribed", "descriptionIncomplete", "failed"],
    run(ctx) {
      const examples = (ctx.vars.examples as string[]) ?? [];
      const problems: string[] = [];
      for (const file of examples) {
        const path = `${P.descriptionsDir}/${stemOf(file)}.json`;
        const d = ctx.workspace.readJson<ExampleDescription>(path);
        if (!d) problems.push(`${path} is missing`);
        else if (isParseError(d)) problems.push(`${path} does not parse`);
        else if (!Array.isArray(d.outline) || d.outline.length === 0) problems.push(`${path} has no outline`);
        else if (d.outline.some((o) => typeof o.heading !== "string" || !o.heading)) problems.push(`${path} has an entry with no heading`);
      }
      return problems.length
        ? retryOrFail(ctx, "descriptionIncomplete", problems.join("; "))
        : { event: "examplesDescribed", reason: `${examples.length} description(s)` };
    },
  },

  inferStructure: {
    emits: ["structureInferred", "ambiguitiesFound", "structureInvalid", "failed"],
    run(ctx) {
      const s = ctx.workspace.readJson<Structure>(P.structure);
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
      if (!(ctx.workspace.readText(P.notes) ?? "").trim()) problems.push("derivation_notes.md is empty");
      if (problems.length) return retryOrFail(ctx, "structureInvalid", problems.join("; "));
      const open = openQuestions(s, ctx.workspace.readJson(P.answers));
      // After three rounds of questions, what is still open stays a recorded judgement.
      const rounds = ctx.runtime.visitsOf("ResolveAmbiguities");
      if (open.length && rounds < 3) return { event: "ambiguitiesFound", reason: `${open.length} open question(s)` };
      return { event: "structureInferred", reason: `${s?.sections.length} sections` };
    },
  },

  resolveAmbiguities: {
    emits: ["ambiguitiesResolved", "failed"],
    run(ctx) {
      const open = openQuestions(ctx.workspace.readJson(P.structure), ctx.workspace.readJson(P.answers));
      return open.length
        ? { event: "failed", reason: `unanswered: ${open.map((q) => q.id).join(", ")}` }
        : { event: "ambiguitiesResolved" };
    },
  },

  writeTemplate: {
    emits: ["templateWritten", "templateInvalid", "failed"],
    run(ctx) {
      const t = ctx.workspace.readJson<TemplateJson>(P.template);
      const s = ctx.workspace.readJson<Structure>(P.structure);
      const problems: string[] = [];
      if (!t) problems.push("template.json is missing");
      else if (isParseError(t)) problems.push("template.json does not parse");
      else {
        if (notChanged(ctx, P.template)) problems.push("template.json was not written in this stage");
        const text = ctx.workspace.readText(P.template) ?? "";
        if (/<<[A-Z0-9_:\- ]+>>/.test(text)) problems.push("a <<PLACEHOLDER>> is left");
        const ids = new Set(Object.keys(t.sections ?? {}));
        for (const sec of (s && !isParseError(s) ? s.sections : []) ?? [])
          if (!ids.has(sec.id)) problems.push(`section "${sec.id}" of structure.json is missing`);
        if (!Array.isArray(t.layout?.flow)) problems.push("layout.flow is missing");
      }
      return problems.length ? retryOrFail(ctx, "templateInvalid", problems.join("; ")) : { event: "templateWritten" };
    },
  },

  writeStyleGuide: {
    emits: ["styleGuideWritten", "styleGuideIncomplete", "failed"],
    run(ctx) {
      const t = ctx.workspace.readJson<TemplateJson>(P.template);
      const guide = ctx.workspace.readText(P.styleGuide);
      if (!guide) return retryOrFail(ctx, "styleGuideIncomplete", "style_guide.md is missing");
      const headings = new Set([...guide.matchAll(/^###\s+(.+?)\s*$/gm)].map((m) => m[1]));
      const missing = Object.values(t && !isParseError(t) ? t.sections : {})
        .map((s) => s.heading)
        .filter((h) => !headings.has(h));
      return missing.length
        ? retryOrFail(ctx, "styleGuideIncomplete", `no checklist for: ${missing.join(", ")}`)
        : { event: "styleGuideWritten" };
    },
  },

  writeContentSchema: {
    emits: ["contentSchemaWritten", "contentSchemaIncomplete", "failed"],
    run(ctx) {
      const t = ctx.workspace.readJson<TemplateJson>(P.template);
      const schema = ctx.workspace.readText(P.contentSchema);
      if (!schema) return retryOrFail(ctx, "contentSchemaIncomplete", "content_schema.md is missing");
      const ids = t && !isParseError(t) ? [...Object.keys(t.sections ?? {}), ...Object.keys(t.info_boxes ?? {})] : [];
      const missing = ids.filter((id) => !schema.includes(`"${id}"`));
      return missing.length
        ? retryOrFail(ctx, "contentSchemaIncomplete", `ids never named: ${missing.join(", ")}`)
        : { event: "contentSchemaWritten" };
    },
  },

  renderSkeleton: {
    emits: ["skeletonRendered", "failed"],
    run(ctx) {
      const t = ctx.workspace.readJson<TemplateJson>(P.template);
      const md = ctx.workspace.readText(P.skeleton);
      if (!ctx.result.ok || !md || !t || isParseError(t)) return { event: "failed", reason: ctx.result.error ?? "no skeleton" };
      const missing = Object.values(t.sections).filter((s) => !md.includes(`## ${s.heading}`));
      return missing.length
        ? { event: "failed", reason: `skeleton lacks ${missing.map((s) => s.heading).join(", ")}` }
        : { event: "skeletonRendered" };
    },
  },

  runGate: {
    emits: ["gatePassed", "gateFailed", "gateExhausted"],
    run(ctx) {
      const a = ctx.workspace.readJson<Anchors>(P.anchors);
      if (!a || isParseError(a)) return { event: "gateExhausted", reason: "anchors.json was not written" };
      if (a.gatePassed) return { event: "gatePassed", reason: `attempt ${a.attempts}` };
      const reason = a.failures.map((f) => `[${f.group}] ${f.message}`).join("; ");
      return a.attempts >= MAX_GATE_ATTEMPTS ? { event: "gateExhausted", reason } : { event: "gateFailed", reason };
    },
  },

  repairPackage: {
    emits: ["packageRepaired", "repairIneffective"],
    run(ctx) {
      const changed = ctx.changes.files.filter((f) => f.change !== "removed").map((f) => f.path);
      return changed.length
        ? { event: "packageRepaired", reason: `changed ${changed.join(", ")}` }
        : { event: "repairIneffective", reason: "no package file changed" };
    },
  },

  review: {
    emits: ["approved", "revisionRequested", "failed"],
    run(ctx) {
      const r = ctx.workspace.readJson<Review>(P.review);
      if (!r || isParseError(r) || notChanged(ctx, P.review)) return { event: "failed", reason: "no review decision recorded" };
      if (r.decision === "approve") return { event: "approved", reason: r.reviewer };
      if (r.decision === "revise" && r.revisions <= 2) return { event: "revisionRequested", reason: r.feedback };
      if (r.decision === "revise") return { event: "failed", reason: "more than two revisions asked" };
      return { event: "failed", reason: `unknown decision "${r.decision}"` };
    },
  },

  handover: {
    emits: ["completed", "failed"],
    run: (ctx) =>
      ctx.workspace.exists(P.handover) && !notChanged(ctx, P.handover) ? "completed" : { event: "failed", reason: "no hand-over note" },
  },

  failure: {
    emits: ["reported"],
    run: () => "reported",
  },
};

export function registerTemplateTriggers(rt: RuntimeApi): void {
  for (const [name, trigger] of Object.entries(triggers)) rt.registerTrigger(name, trigger);
}
