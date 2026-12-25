// Handlers of the Triage process: they open the maintainer's forms. Agent states and decisions
// have no handler.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

export function AskLabels(ctx: Ctx) {
  ctx.show("notice", "The label mapping was not provided: run /setup-matt-pocock-skills to set it up.");
  ctx.form("labels");
}

export function Pick(ctx: Ctx) {
  ctx.form("pick", { display: { kind: "file", path: "queue.md", label: "What needs attention" }, message: ctx.variables.note || undefined });
}

export function AskConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.currentRoles ?? [];
  ctx.form("conflict", { message: `#${ctx.variables.itemNo} carries conflicting state roles: ${roles.join(", ")}. Which one holds now?` });
}

export function Direction(ctx: Ctx) {
  const rec = ctx.variables.recommendation ?? {};
  const earlier = ctx.variables.targetState
    ? { state: ctx.variables.targetState, category: ctx.variables.targetCategory, grill: ctx.variables.grill, note: ctx.variables.directionNote }
    : { state: rec.state, category: rec.category, grill: rec.grill };
  ctx.form("direction", {
    display: { kind: "file", path: "assessment.md", label: "Recommendation" },
    default: earlier,
    message: ctx.previousReason,
  });
}

export function Reconfirm(ctx: Ctx) {
  ctx.form("reconfirm", {
    display: { kind: "file", path: "verify.md", label: `Verification: ${ctx.variables.verification}` },
    default: { state: ctx.variables.targetState, category: ctx.variables.targetCategory, grill: ctx.variables.grill, note: ctx.variables.directionNote },
  });
}

export function FlagMove(ctx: Ctx) {
  ctx.form("flagMove", {
    message: `Moving #${ctx.variables.itemNo} from ${ctx.variables.currentState} to ${ctx.variables.targetState} looks unusual (it leaves a settled state). Proceed?`,
  });
}

export function FlagOverride(ctx: Ctx) {
  ctx.form("flagOverride", {
    message: `Moving #${ctx.variables.itemNo} from ${ctx.variables.currentState} to ${ctx.variables.targetState} looks unusual (it leaves a settled state). Proceed?`,
  });
}

export function AskBrief(ctx: Ctx) {
  ctx.form("brief");
}

export function ConfirmPlan(ctx: Ctx) {
  const v = ctx.variables;
  const target: string = v.targetState;
  const state = target.startsWith("wontfix") ? "wontfix" : target;
  const remove = ((v.currentRoles as string[] | undefined) ?? []).filter((r) => r !== state);
  const comment = target.startsWith("wontfix") ? `a ${target} comment` : v.wantBrief === true ? "an agent brief" : "no comment";
  const plan = [
    `#${v.itemNo}: set the state role ${state}${remove.length ? ` (removing ${remove.join(", ")})` : ""}`,
    `category: ${v.currentCategory === "none" ? "to choose below" : `${v.currentCategory} (change below if needed)`}`,
    `comment: ${comment}`,
    `close: ${target.startsWith("wontfix") ? "yes" : "no"}`,
  ].join("; ");
  v.planned = plan;
  ctx.form("plan", {
    message: `About to apply: ${plan}. Proceed?`,
    default: v.currentCategory === "none" ? { decision: "approve" } : { decision: "approve", category: v.currentCategory },
  });
}
