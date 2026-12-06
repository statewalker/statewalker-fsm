// Triggers of FillTabs: the tab loop, the per-tab worker's output, the analyst's answers.

import type { ProcessContext } from "../../../contract/context.ts";
import {
  MAX_QUESTION_ROUNDS,
  MAX_TAB_ATTEMPTS,
  openQuestions,
  Q,
  readAnswers,
  readPart,
  readTemplate,
  retryOr,
  validatePart,
  written,
} from "../lib/model.ts";

export async function* nextTab({ vars }: ProcessContext) {
  if (typeof vars.currentTab === "string") yield { event: "tabSelected", reason: vars.currentTab };
  else
    yield {
      event: "allTabsWritten",
      reason: `passed over: ${(vars.passedOver as string[] | undefined)?.join(", ") || "none"}`,
    };
}

export async function* fillTab(ctx: ProcessContext) {
  const { files, vars, changes } = ctx;
  const tab = String(vars.currentTab);
  const t = readTemplate(files);
  const part = readPart(files, tab);
  const problems = t ? validatePart(t, tab, part) : ["the template is not usable"];
  if (!written(changes, Q.tab(tab)))
    problems.unshift(`${Q.tab(tab)} was not written in this stage`);
  if (problems.length) {
    yield retryOr(ctx, "tabIncomplete", "tabPassedOver", problems.join("; "), MAX_TAB_ATTEMPTS);
    return;
  }
  const open = openQuestions([part], readAnswers(files));
  if (open.length && ctx.visitsOf("AskAnalyst") < MAX_QUESTION_ROUNDS)
    yield { event: "questionsRaised", reason: open.map((q) => q.id).join(", ") };
  else
    yield {
      event: "tabWritten",
      reason: open.length
        ? `${tab}; questions left open: ${open.map((q) => q.id).join(", ")}`
        : tab,
    };
}

export async function* askAnalyst({ files }: ProcessContext) {
  const parts = files
    .glob(Q.tabs)
    .map((p) => readPart(files, p.slice(Q.tabsDir.length + 1, -".json".length)));
  const open = openQuestions(parts, readAnswers(files));
  if (open.length)
    yield { event: "failed", reason: `unanswered: ${open.map((q) => q.id).join(", ")}` };
  else yield "answersGiven";
}
