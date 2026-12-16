// The Triage process's handlers: each person's step opens its form, showing what the agent before it wrote.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

export function AskLabels(ctx: Ctx) {
  ctx.form("labels");
}

export function AskRequest(ctx: Ctx) {
  ctx.form("restate", { message: `I could not tell what you want from "${ctx.variables.request ?? ""}". What do you want to do? (e.g. "Let's look at #42", "Move #42 to ready-for-agent", "Show me anything that needs my attention")` });
}

export function PickItem(ctx: Ctx) {
  ctx.form("pick", { display: { kind: "file", path: "attention.md", label: "What needs your attention" } });
}

export function AskConflict(ctx: Ctx) {
  ctx.form("conflict", { message: `#${ctx.variables.item} carries conflicting state roles (${ctx.variables.conflicting ?? "more than one"}). Which one holds now? Nothing else happens until you choose.` });
}

export function Direction(ctx: Ctx) {
  const rec = ctx.variables.recommended ?? {};
  ctx.form("direction", {
    message: `#${ctx.variables.item}: I recommend ${rec.category} / ${rec.state} (see the recommendation). Your direction?`,
    default: { category: rec.category, state: rec.state },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function Settle(ctx: Ctx) {
  const earlier = ctx.variables.decision ?? ctx.variables.direction ?? {};
  ctx.form("settle", {
    message: `${ctx.previousReason ? `${ctx.previousReason} ` : ""}Verification: ${ctx.variables.verified}. Settle the category and state, and say whether to grill the request first.`,
    default: { category: earlier.category, state: earlier.state, note: earlier.note ?? "", grill: earlier.grill ?? false },
    display: { kind: "file", path: "verify.md", label: "What the verification found" },
  });
}

export function ConfirmUnusual(ctx: Ctx) {
  ctx.form("unusual", { message: `This transition looks unusual: ${ctx.variables.transitionNote}. Proceed?` });
}

export function GrillAnswers(ctx: Ctx) {
  ctx.form("answers", {
    message: `Round ${ctx.visit} of grilling: ${ctx.variables.questions ?? ""}`,
    display: { kind: "file", path: "grill.md", label: "Grilling so far" },
  });
}

export function ConfirmOverride(ctx: Ctx) {
  const brief = ctx.variables.target === "ready-for-agent" ? " You are moving it to ready-for-agent without a grilling session: do you want an agent brief written?" : "";
  ctx.form("confirm", {
    message: `Move #${ctx.variables.item} to ${ctx.variables.target}: this is what I am about to do (plan).${brief}`,
    display: { kind: "file", path: "plan.md", label: "What will change" },
  });
}
