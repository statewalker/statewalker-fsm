// Triage's handlers: the maintainer's steps open their forms, each showing the work it judges.
// Handlers run on every visit and after a reload: they only read and open.
type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
  form(id: string, o?: { message?: string; default?: unknown; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

/** A value an agent returned, which may be JSON text. */
function data(v: unknown): any {
  if (typeof v !== "string" || !/^\s*[[{]/.test(v)) return v;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
}
const list = (v: unknown): any[] => (Array.isArray(data(v)) ? data(v) : []);
const clean = (v: unknown): string => String(v ?? "").replace(/["'`\s]/g, "");

export function AskRephrase(ctx: Ctx) {
  const said = ctx.variables.rephrasedRequest || ctx.variables.request;
  ctx.form("rephrase", {
    message: `I could not tell what you want from "${said}". I can show what needs attention, show what is ready for agents, triage an issue or PR you name, or move one to a state. What should I do?`,
  });
}

export function PickItem(ctx: Ctx) {
  ctx.form("pick", {
    message: ctx.variables.note || undefined, // a re-ask says what was wrong
    display: { kind: "file", path: "attention.md", label: "What needs attention" },
  });
}

export function SettleStateRole(ctx: Ctx) {
  const note = ctx.variables.note ? `${ctx.variables.note} ` : "";
  ctx.form("stateRole", {
    message: `${note}#${clean(ctx.variables.itemNumber)} carries conflicting state roles: ${list(ctx.variables.stateRoles).join(", ")}. Which one holds?`,
  });
}

export async function Direct(ctx: Ctx) {
  const picture = await ctx.files.read("updated-picture.md");
  const resumed = picture ? `Since the last triage notes:\n\n${picture.trim()}\n\n` : "";
  const category = clean(ctx.variables.recommendedCategory);
  const state = clean(ctx.variables.recommendedState);
  ctx.form("direction", {
    message: `${resumed}I recommend ${category}, ${state}. Which category and state should the item get?`,
    default: { category, state },
    display: { kind: "file", path: "recommendation.md", label: "My recommendation" },
  });
}

export function RedirectClaim(ctx: Ctx) {
  const insufficient = clean(ctx.variables.verificationResult) === "insufficient";
  const found = insufficient
    ? "There is not enough detail to verify the claim; I recommend needs-info."
    : "The claim did not hold up when I checked it.";
  ctx.form("redirect", {
    message: `${found} Your direction was ${ctx.variables.direction?.category}, ${ctx.variables.direction?.state}. What state should the item get, and should I apply it now or go on evaluating?`,
    display: { kind: "file", path: "verification.md", label: "The verification" },
  });
}

export function AnswerRound(ctx: Ctx) {
  const questions = list(ctx.variables.roundQuestions).map((q, i) => `${i + 1}. ${typeof q === "object" ? q?.question : q}`);
  ctx.form("round", {
    message: `Please answer this round's questions, one answer per line, or end the grilling with a state (now ${ctx.variables.direction?.state}).\n\n${questions.join("\n")}`,
  });
}

/** What an override is about to do, from its plan. */
function planned(plan: any): string {
  const p = data(plan) ?? {};
  const roles = (names: string[]) => (names?.length ? names.join(", ") : "none");
  return [
    `- remove state roles: ${roles(p.removeStateRoles)}`,
    `- add state roles: ${roles(p.addStateRoles)}`,
    `- comment: ${p.comment || "none"}`,
    `- close the item: ${p.close ? "yes" : "no"}`,
  ].join("\n");
}
export function AskUnusual(ctx: Ctx) {
  const { itemNumber, currentState, requestedState, overridePlan } = ctx.variables;
  ctx.form("confirmUnusual", {
    message: `Moving #${clean(itemNumber)} from ${currentState} to ${clean(requestedState)} is unusual: triage has no such step. Go ahead with these changes?\n\n${planned(overridePlan)}`,
  });
}
export function ConfirmOverride(ctx: Ctx) {
  const { itemNumber, currentState, requestedState, overridePlan } = ctx.variables;
  ctx.form("confirmOverride", {
    message: `Move #${clean(itemNumber)} from ${currentState || "unlabeled"} to ${clean(requestedState)}. Go ahead with these changes?\n\n${planned(overridePlan)}`,
  });
}
export function AskBrief(ctx: Ctx) {
  ctx.form("brief", {
    message: `#${clean(ctx.variables.itemNumber)} moves to ${clean(ctx.variables.requestedState)} without a grilling session. Should I write an agent brief for it?`,
  });
}
