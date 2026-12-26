// Triage's handlers: the maintainer's steps open their forms. Set values, never increment; write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

// The notice ("tell the user to run /setup-matt-pocock-skills") is the chart's message; a blank answer's note replaces it.
export function Configure(ctx: Ctx) {
  ctx.form("config", { message: ctx.variables.note || undefined });
}

export function Pick(ctx: Ctx) {
  const items = (ctx.variables.itemList ?? []).join(", ");
  ctx.form("pick", {
    message: ctx.variables.note || `Which item do you want to triage? On the list: ${items}.`,
    display: { kind: "file", path: "list.md", label: "What needs attention" },
  });
}

export function Resolve(ctx: Ctx) {
  const roles = (ctx.variables.stateRoleList ?? []).join(", ");
  ctx.form("conflict", { message: `${ctx.variables.target} carries conflicting state roles: ${roles}. Which one does it hold now?` });
}

// Pre-filled with the recommendation; a rejected unusual move comes back with its reason.
export function Direction(ctx: Ctx) {
  const v = ctx.variables;
  const why = ctx.previousReason ? `${ctx.previousReason} ` : "";
  ctx.form("direction", {
    message: `${why}Recommended for ${v.target}: ${v.recCategory}, ${v.recState}${v.recGrill ? ", grill it" : ""}. Category, state, and whether to grill it?`,
    default: { category: v.chosenCategory ?? v.recCategory, state: v.targetState ?? v.recState, grill: v.grill ?? v.recGrill },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function ConfirmUnusual(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("unusual", { message: `Moving ${v.target} from ${v.current} to ${v.targetState} looks unusual. Go ahead?` });
}

export function OverrideConfirm(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("override", { message: `Moving ${v.target} from ${v.current} to ${v.targetState} looks unusual. Go ahead?` });
}

export function WantBrief(ctx: Ctx) {
  ctx.form("brief", { message: `Moving ${ctx.variables.target} to ready-for-agent without a grilling session. Write an agent brief?` });
}

// "Confirm what you're about to do (role changes, comment, close), then act."
export function ConfirmPlan(ctx: Ctx) {
  const v = ctx.variables;
  const p = v.planned ?? {};
  const roles = `add ${(p.add ?? []).join(", ") || "nothing"}, remove ${(p.remove ?? []).join(", ") || "nothing"}`;
  const message = `About to change ${v.target}: ${roles}; ${p.comment ? "post the comment shown" : "post no comment"}; ${p.close ? "close it" : "leave it open"}. Apply?`;
  ctx.form("plan", p.comment ? { message, display: { kind: "file", path: "comment.md", label: "Comment" } } : { message });
}
