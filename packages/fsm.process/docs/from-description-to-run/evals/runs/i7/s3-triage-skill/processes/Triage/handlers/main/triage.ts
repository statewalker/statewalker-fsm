// Handlers of the Triage process: the maintainer's forms.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

export function AskLabels(ctx: Ctx) {
  ctx.show("notice", "The label mapping should have been provided. If not, run /setup-matt-pocock-skills.");
  ctx.form("labels");
}

export function Pick(ctx: Ctx) {
  ctx.form("pick", { display: { kind: "file", path: "attention.md", label: "Needs attention" } });
}

export function AskConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.currentRoles ?? [];
  ctx.form("conflict", { message: `${ctx.variables.item} carries conflicting state roles: ${roles.join(", ")}. Which one holds?` });
}

export function Direction(ctx: Ctx) {
  const r = ctx.variables.recommended ?? {};
  const value: Record<string, unknown> = { category: r.category, state: r.state, grill: r.grill === true };
  if (r.wontfixReason) value.wontfixReason = r.wontfixReason;
  ctx.form("direction", {
    message: `${ctx.variables.item}: recommended ${r.category}, ${r.state}${r.wontfixReason ? ` (${r.wontfixReason})` : ""}. Your direction?`,
    default: value,
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function ConfirmUnusual(ctx: Ctx) {
  ctx.form("unusual", { message: `${ctx.variables.unusualNote} Proceed?` });
}

export function ConfirmState(ctx: Ctx) {
  ctx.form("weak", {
    message: `Verification of ${ctx.variables.item} found insufficient detail, a strong needs-info signal. Keep ${ctx.variables.stateRole}? Reject moves it to needs-info.`,
    display: { kind: "file", path: "verify.md", label: "Verification" },
  });
}

export function GrillAnswers(ctx: Ctx) {
  ctx.form("answers", { message: `Round ${ctx.variables.grillTurn}:\n${ctx.variables.questions}` });
}

export function ConfirmOverride(ctx: Ctx) {
  const to = ctx.variables.overrideTo;
  const lines = [ctx.variables.unusualNote, ctx.variables.confirmNote, `Move ${ctx.variables.item} to ${to} as planned?`];
  if (to === "ready-for-agent") lines.push("There was no grilling session: write an agent brief?");
  if (to === "wontfix") lines.push("Why wontfix: already implemented, rejected bug or rejected enhancement?");
  ctx.form("confirm", {
    message: lines.filter((l) => l).join(" "),
    default: { decision: "proceed", writeBrief: false },
    display: { kind: "file", path: "plan.md", label: "Plan" },
  });
}
