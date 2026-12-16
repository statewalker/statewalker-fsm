// The Triage process's handlers: the maintainer's forms, each showing what an agent wrote, and the
// one code step (Settled). The forms of Direction and ConfirmOverride flag a transition the
// source's state machine does not list ("flag transitions that look unusual and ask").
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const USUAL: Record<string, string[]> = {
  unlabeled: ["needs-triage"],
  "needs-triage": ["needs-info", "ready-for-agent", "ready-for-human", "wontfix", "needs-triage"],
  "needs-info": ["needs-triage"],
};
const unusual = (from: string | undefined, to: string | undefined) =>
  !!to && !(USUAL[from ?? "unlabeled"] ?? []).includes(to);

export function Ask(ctx: Ctx) {
  ctx.form("request");
}

export function Pick(ctx: Ctx) {
  ctx.form("pick", { display: { kind: "file", path: "attention.md", label: "Needs attention" } });
}

export function ResolveConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.itemInfo?.stateRoles ?? [];
  ctx.form("conflict", {
    message: `${ctx.variables.item} carries conflicting state roles: ${roles.join(", ")}. Which one holds, or stop?`,
  });
}

export function Direction(ctx: Ctx) {
  const rec = ctx.variables.recommended ?? {};
  const from = ctx.variables.currentState;
  const flag = unusual(from, rec.state)
    ? ` Note: ${from} → ${rec.state} is an unusual transition; confirm it before proceeding.`
    : "";
  ctx.form("direction", {
    message: `Recommended: ${rec.category} / ${rec.state}.${flag} Proceed (with this or another category and state) or stop?`,
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function Reconsider(ctx: Ctx) {
  ctx.form("reconsider", {
    message: `Verification: ${ctx.variables.verdict}. Direction was ${ctx.variables.finalState}. Which state role now?`,
    display: { kind: "file", path: "verification.md", label: "Verification" },
  });
}

export function Answer(ctx: Ctx) {
  ctx.form("answers", {
    message: `Grilling round ${ctx.variables.grillRound}: answer the questions.`,
    display: { kind: "file", path: "questions.md", label: "Questions" },
  });
}

export function Settled(ctx: Ctx) {
  const v = ctx.variables;
  v.decision = { category: v.category, state: v.finalState, wontfixReason: v.wontfixReason ?? "none", verdict: v.verdict };
}

export function ConfirmOverride(ctx: Ctx) {
  const { item, targetState, currentState } = ctx.variables;
  const actions = [`set state role ${targetState} (remove ${currentState})`];
  if (targetState === "wontfix") actions.push("close the item with a comment");
  const flag = unusual(currentState, targetState) ? ` ${currentState} → ${targetState} is an unusual transition.` : "";
  const brief = targetState === "ready-for-agent" ? " No grilling session: write an agent brief?" : "";
  ctx.form("override", { message: `About to, on ${item}: ${actions.join("; ")}.${flag}${brief} Apply?` });
}
