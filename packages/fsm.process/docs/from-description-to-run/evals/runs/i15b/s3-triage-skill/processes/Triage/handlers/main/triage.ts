// Handlers of the Triage process: each opens its state's form.
type Display = { kind: "file"; path: string; label?: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: Display }): unknown;
  show(key: string, content: string): void;
};

export function AskLabels(ctx: Ctx) {
  ctx.show("notice", "Run /setup-matt-pocock-skills to record the label mapping for this repository.");
  ctx.form("labels");
}
export function Pick(ctx: Ctx) {
  const note = ctx.variables.pickNote;
  ctx.form("pick", {
    message: note ? `${note} Which item do you want to triage?` : undefined,
    display: { kind: "file", path: "attention.md", label: "What needs your attention" },
  });
}
export function ResolveConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.stateRoles ?? [];
  ctx.form("conflict", { message: `#${ctx.variables.issue} carries conflicting state roles: ${roles.join(", ")}. Which one holds?` });
}
export function Direction(ctx: Ctx) {
  ctx.form("direction", {
    default: { category: ctx.variables.recCategory, outcome: ctx.variables.recOutcome },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}
export function Decide(ctx: Ctx) {
  ctx.form("decide", {
    message: ctx.previousReason ? `The unusual transition was rejected: ${ctx.previousReason} Choose the outcome again.` : undefined,
    default: { category: ctx.variables.directedCategory, outcome: ctx.variables.directedOutcome, grill: ctx.variables.needsGrilling === true },
    display: { kind: "file", path: "verify.md", label: "What the verification found" },
  });
}
export function ConfirmUnusual(ctx: Ctx) {
  ctx.form("unusual", {
    message: `Moving #${ctx.variables.issue} from ${ctx.variables.currentState} to ${ctx.variables.targetState} looks unusual. Proceed?`,
  });
}
export function AskBrief(ctx: Ctx) {
  ctx.form("brief");
}
export function ConfirmActions(ctx: Ctx) {
  ctx.form("actions", { display: { kind: "file", path: "actions.md", label: "What will be done" } });
}
