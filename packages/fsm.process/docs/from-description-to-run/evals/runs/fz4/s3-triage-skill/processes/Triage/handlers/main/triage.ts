// Triage's handlers: the maintainer's forms, each showing what is to be judged. The charts' tables read the answers.
// Handlers run on every visit and after a reload: they only read the run's data and open the form.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};
type Bucket = { role: string; count: number; items: { line: string }[] };
type Decision = { question: string; decision: string };

const PUSH_NOTE = "wontfix-rejected for an enhancement also commits and pushes its .out-of-scope/ entry.";

// The parts of a message, the empty ones left out.
const compose = (...parts: (string | undefined)[]) => parts.map((p) => p?.trim()).filter(Boolean).join("\n\n");
const roleNames = (roles?: string[]) => (roles?.length ? roles.join(", ") : "none (unlabeled)");
const read = async (ctx: Ctx, path: string) => (await ctx.files.read(path)) ?? "";
const direction = (v: Record<string, any>) =>
  `${v.directionState}${v.directionReason ? ` (${v.directionReason})` : ""}, category ${v.directionCategory}`;

export async function PickItem(ctx: Ctx) {
  const buckets: Bucket[] = ctx.variables.buckets ?? [];
  const lines = buckets.map((b) => [`## ${b.role} (${b.count})`, ...b.items.map((i) => i.line)].join("\n")).join("\n\n");
  const list = (await read(ctx, "attention.md")).trim() || lines;
  ctx.form("pick", { message: compose(ctx.previousReason, list, "Which item of the list do you want to triage?") });
}

export function ResolveConflict(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("resolve", {
    message: compose(
      ctx.previousReason,
      `#${v.itemNumber} "${v.itemTitle}" carries more than one state role: ${roleNames(v.stateRoles)}.`,
      "Which one is its state?",
    ),
  });
}

// What applying the role does besides the labels.
function announcedActions(state: string): string[] {
  if (state === "ready-for-agent")
    return ["Comment: an agent brief, if you want one written (writeBrief); no comment otherwise.", "Close: no."];
  if (state === "ready-for-human") return ["Comment: a brief for a human, saying why it cannot be delegated.", "Close: no."];
  if (state === "needs-info") return ["Comment: triage notes with the questions to the reporter.", "Close: no."];
  if (state === "wontfix")
    return [
      "Comment: a closing comment saying why (give the reason: alreadyImplemented or rejected).",
      "Close: yes.",
      "Push: for a rejected enhancement, its .out-of-scope/ entry is committed and pushed; nothing otherwise.",
    ];
  return ["Comment: only if there is partial progress to note.", "Close: no."];
}

// Usual: from needs-triage to any role, from unlabeled or needs-info to needs-triage, or no change.
function isUnusual(roles: string[], to: string): boolean {
  if (roles.length > 1) return true;
  const from = roles[0];
  if (from === "needs-triage" || from === to) return false;
  return !(to === "needs-triage" && (from === undefined || from === "needs-info"));
}

export function ConfirmOverride(ctx: Ctx) {
  const v = ctx.variables;
  const roles: string[] = v.stateRoles ?? [];
  const categories: string[] = v.categoryRoles ?? [];
  const to = String(v.requestedState ?? "");
  const actions = [
    `State role: ${roleNames(roles)} -> ${to}.`,
    `Category role: ${categories.length ? categories.join(", ") : "none"} -> the category you choose below.`,
    ...announcedActions(to),
  ];
  const kind = v.itemType === "pr" ? "PR" : "issue";
  ctx.form("confirm", {
    message: compose(
      ctx.previousReason,
      `Move ${kind} #${v.itemNumber} "${v.itemTitle}" to ${to}:`,
      actions.map((a) => `- ${a}`).join("\n"),
      isUnusual(roles, to) ? `Unusual transition: ${roleNames(roles)} -> ${to}.` : "",
      "Confirm these actions?",
    ),
    // Several categories on the item: none is proposed, the maintainer chooses.
    default: { writeBrief: true, ...(categories.length === 1 ? { category: categories[0] } : {}) },
  });
}

export async function Direct(ctx: Ctx) {
  const v = ctx.variables;
  const recommendation = await read(ctx, "recommendation.md");
  const picture = await read(ctx, "updated-picture.md"); // only when the item had prior triage notes
  // The form splits wontfix by its reason. "Rejected" can push a commit: it is never proposed, the maintainer chooses it.
  const implemented = /^## Already implemented\s*[:\-*_\s]*yes\b/im.test(recommendation);
  const proposed = v.recommendedState !== "wontfix" ? v.recommendedState : implemented ? "wontfix-already-implemented" : undefined;
  ctx.form("direct", {
    message: compose(
      recommendation,
      picture.trim() ? `# Updated picture of the prior triage notes\n\n${picture.trim()}` : "",
      `Recommended: ${v.recommendedState}, category ${v.recommendedCategory}.`,
      `Which category and state should the item have? ${PUSH_NOTE}`,
    ),
    default: { category: v.recommendedCategory, ...(proposed ? { direction: proposed } : {}) },
  });
}

export async function Redirect(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("redirect", {
    message: compose(
      `The claim was not confirmed: ${v.verificationResult}.`,
      await read(ctx, "verification.md"),
      `Present direction: ${v.directionState}, category ${v.directionCategory}.`,
      `Keep the direction, or change it? ${PUSH_NOTE}`,
    ),
    // Verify follows no wontfix direction, so directionState is one of the form's values.
    default: { direction: v.directionState, category: v.directionCategory },
  });
}

export function AnswerRound(ctx: Ctx) {
  const v = ctx.variables;
  const questions: string[] = v.openQuestions ?? [];
  const decisions: Decision[] = v.decisions ?? [];
  ctx.form("answers", {
    message: compose(
      `Questions of this round:\n${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`,
      decisions.length ? `Decided so far:\n${decisions.map((d) => `- ${d.question} ${d.decision}`).join("\n")}` : "",
      `Present direction: ${direction(v)}.`,
      `Answer the questions, or leave some to the reporter. Change the direction if the answers call for it; ${PUSH_NOTE}`,
    ),
    default: { endGrilling: false }, // a pre-filled direction would read as a change
  });
}

export function ConfirmTransition(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("transition", {
    message: compose(
      `#${v.itemNumber}: ${roleNames(v.stateRoles)} -> ${v.directionState} (category ${v.directionCategory}).`,
      "This transition looks unusual. Apply it all the same?",
    ),
  });
}
