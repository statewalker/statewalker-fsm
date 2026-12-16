// Handlers of IssueTriage: the maintainer's forms. Decisions and agent states have none.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};
const yes = (v: any) => v === true || String(v).trim().toLowerCase() === "true";

export function AskLabels(ctx: Ctx) {
  ctx.form("labels", {
    default: { bug: "bug", enhancement: "enhancement", needsTriage: "needs-triage", needsInfo: "needs-info", readyForAgent: "ready-for-agent", readyForHuman: "ready-for-human", wontfix: "wontfix" },
  });
}
export function Pick(ctx: Ctx) {
  const note = ctx.variables.pickNote;
  ctx.form("pick", {
    display: { kind: "file", path: "queue.md", label: "What needs your attention" },
    message: note ? `${note}. Which item do you want to triage? Give its #number from the list.` : undefined,
  });
}
export function AskConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.roleList ?? [];
  ctx.form("conflict", {
    display: { kind: "file", path: "context.md", label: "What I gathered" },
    message: `${ctx.variables.itemRef} carries conflicting state roles: ${roles.join(", ")}. Which state is it in? I will do nothing else before you answer.`,
  });
}
export function Direction(ctx: Ctx) {
  ctx.form("direction", {
    display: { kind: "file", path: "recommendation.md", label: "My recommendation" },
    default: { category: ctx.variables.recCategory, state: ctx.variables.recState },
  });
}
export function Decide(ctx: Ctx) {
  ctx.form("decide", {
    display: { kind: "file", path: "verify.md", label: "What the verification found" },
    default: { category: ctx.variables.directedCategory, state: ctx.variables.directedState, grill: yes(ctx.variables.recGrill) },
  });
}
export function FlagUnusual(ctx: Ctx) {
  ctx.form("unusual", {
    message: `Moving ${ctx.variables.itemRef} from ${ctx.variables.nowState} to ${ctx.variables.targetRole} is not one of the usual transitions. Proceed anyway?`,
  });
}
export function Confirm(ctx: Ctx) {
  ctx.form("confirm", {
    display: { kind: "file", path: "plan.md", label: "What I am about to do" },
    message: `I am about to move ${ctx.variables.itemRef} to ${ctx.variables.targetRole} as plan.md says (role changes, comment, close). Go ahead?`,
  });
}
export function AskBrief(ctx: Ctx) {
  ctx.form("brief");
}
