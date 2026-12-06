// Handler layer "inputs": the states that need what a person would give. Each asks through
// ctx.ask() with a generic kind; whoever answers (a person, another agent, a script) is decided by
// the input providers plugged into the run.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ProcessContext } from "../../../../contract/context.ts";
import { openQuestions, Q, readAnswers, readPart } from "../../lib/model.ts";

export async function RequestDocuments(ctx: ProcessContext) {
  const response = await ctx.ask({
    kind: "files",
    prompt:
      "The product's document collection is empty. Provide the product's documents (Spec, release history, reports).",
    payload: { targetDir: Q.documentsDir, pattern: "*" },
  });
  ctx.result = { ok: !!response, data: response };
  if (!response) return;
  for (const [name, content] of Object.entries((response.files ?? {}) as Record<string, string>))
    ctx.files.writeText(`${Q.documentsDir}/${name.replace(/^.*[\\/]/, "")}`, content);
  if (typeof response.copyFrom === "string") {
    const dir = resolve(response.copyFrom);
    if (existsSync(dir)) {
      mkdirSync(join(ctx.files.root, Q.documentsDir), { recursive: true });
      for (const name of readdirSync(dir).filter((n) => statSync(join(dir, n)).isFile()))
        copyFileSync(join(dir, name), join(ctx.files.root, Q.documentsDir, name));
    }
  }
}

export async function AskAnalyst(ctx: ProcessContext) {
  const tabFiles = ctx.files.glob(Q.tabs);
  const parts = tabFiles.map((p) =>
    readPart(ctx.files, p.slice(Q.tabsDir.length + 1, -".json".length)),
  );
  const answers = readAnswers(ctx.files);
  const questions = openQuestions(parts, answers);
  const response = await ctx.ask({
    kind: "questions",
    prompt:
      "Filling the analysis raised these questions the documents cannot settle alone. Answer each one.",
    payload: { questions },
    files: [...tabFiles, ...ctx.files.glob(Q.documents)],
    role:
      "You stand in for the analyst who owns this product's metrics analysis. Answer each question from the documents: " +
      "where two documents disagree, prefer the most recent figure the product reports, unless the question shows a reason not to.",
  });
  ctx.result = { ok: !!response, data: response };
  for (const [id, a] of Object.entries((response?.answers ?? {}) as Record<string, unknown>))
    if (a !== undefined && a !== null && String(a).trim() !== "") answers[id] = a;
  if (response) ctx.files.writeJson(Q.answers, answers);
}
