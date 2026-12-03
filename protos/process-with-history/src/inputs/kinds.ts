// Input kinds: how a human-input stage turns into a request, and how the answer — from a person,
// an agent or a script — becomes the stage's declared artifacts.

import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { isParseError, openQuestions, P, type Review, type Structure } from "../template/package.ts";
import type { InputKind, RuntimeApi } from "../types.ts";

/** Example reports: the answer is `{files: {name: content}}` or `{copyFrom: dir}`. */
export const filesKind: InputKind = {
  prepare: () => ({ targetDir: P.examplesDir, pattern: "*.md" }),
  apply(ctx, response) {
    if (!response) return;
    const files = (response.files ?? {}) as Record<string, string>;
    for (const [name, content] of Object.entries(files)) {
      const safe = name.replace(/^.*[\\/]/, "");
      if (safe.endsWith(".md")) ctx.workspace.writeText(`${P.examplesDir}/${safe}`, content);
    }
    if (typeof response.copyFrom === "string") {
      const dir = resolve(response.copyFrom);
      if (existsSync(dir))
        for (const name of readdirSync(dir).filter((n) => n.endsWith(".md")))
          copyFileSync(join(dir, name), ctx.workspace.abs(`${P.examplesDir}/${name}`));
    }
  },
};

/** Open format questions: the answer is `{answers: {questionId: answer}}`. */
export const questionsKind: InputKind = {
  prepare(ctx) {
    const structure = ctx.workspace.readJson<Structure>(P.structure);
    const answers = ctx.workspace.readJson<Record<string, unknown>>(P.answers);
    const s = structure && !isParseError(structure) ? structure : undefined;
    return {
      questions: openQuestions(s, answers && !isParseError(answers) ? answers : undefined),
      sections: s?.sections.map((x) => x.heading) ?? [],
      files: [P.structure, P.notes, P.descriptions],
    };
  },
  apply(ctx, response) {
    const previous = ctx.workspace.readJson<Record<string, unknown>>(P.answers);
    const answers = { ...(previous && !isParseError(previous) ? previous : {}) };
    for (const [id, a] of Object.entries((response?.answers ?? {}) as Record<string, unknown>)) {
      if (a !== undefined && a !== null && String(a).trim() !== "") answers[id] = a;
    }
    if (response) ctx.workspace.writeJson(P.answers, answers);
  },
};

/** The package review: the answer is `{decision: "approve"|"revise", feedback?}`. */
export const reviewKind: InputKind = {
  prepare(ctx) {
    const notes = ctx.workspace.readText(P.notes) ?? "";
    return {
      skeleton: ctx.workspace.readText(P.skeleton) ?? "",
      gate: ctx.workspace.readJson(P.anchors),
      judgements: notes.split("\n").filter((l) => /\[(JUDGEMENT|SINGLE-SOURCE|DESK-CONFLICT)/.test(l)),
      revisions: Number(ctx.vars.revisions ?? 0),
      files: [P.template, P.styleGuide, P.contentSchema, P.notes, P.skeleton, P.anchors],
    };
  },
  apply(ctx, response) {
    if (!response) return;
    const decision = response.decision === "revise" ? "revise" : response.decision === "approve" ? "approve" : undefined;
    if (!decision) return;
    const revisions = Number(ctx.vars.revisions ?? 0) + (decision === "revise" ? 1 : 0);
    ctx.vars.revisions = revisions;
    const review: Review = {
      decision,
      feedback: typeof response.feedback === "string" ? response.feedback : undefined,
      reviewer: response.respondent,
      revisions,
    };
    ctx.workspace.writeJson(P.review, review);
  },
};

export function registerInputKinds(rt: RuntimeApi): void {
  rt.registerInputKind("files", filesKind);
  rt.registerInputKind("questions", questionsKind);
  rt.registerInputKind("review", reviewKind);
}
