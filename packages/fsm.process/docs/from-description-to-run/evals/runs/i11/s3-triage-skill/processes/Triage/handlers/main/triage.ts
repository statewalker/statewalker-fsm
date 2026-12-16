// Handlers of the Triage process: the maintainer's forms. Agent states have prompts instead;
// decisions (HasLabels, Conflict, NeedsVerify, NeedsGrill, CheckMove, Plan) have only triggers.
type Ctx = {
  variables: Record<string, any>;
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const NOTICE = "The label mapping was not provided. Run /setup-matt-pocock-skills to set it up, or give it here, one role=label per line.";

export function AskLabels(ctx: Ctx) {
  ctx.form("labels", { message: ctx.variables.note ? `${NOTICE} ${ctx.variables.note}` : NOTICE });
}

export function Pick(ctx: Ctx) {
  ctx.form("pick", {
    message: `Which item do you want to triage?${ctx.variables.note ? ` ${ctx.variables.note}` : ""}`,
    display: { kind: "file", path: "buckets.md", label: "What needs attention" },
  });
}

export function AskConflict(ctx: Ctx) {
  const states: string[] = ctx.variables.stateList ?? [];
  ctx.form("conflict", { message: `#${ctx.variables.number} carries conflicting state roles: ${states.join(", ")}. Which state holds now?` });
}

export function Direction(ctx: Ctx) {
  ctx.form("direction", {
    message: `#${ctx.variables.number} ${ctx.variables.title ?? ""}: I recommend ${ctx.variables.category} / ${ctx.variables.stateRole}. Which category and state?`,
    default: { category: ctx.variables.category, state: ctx.variables.stateRole, grill: false },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function Confirm(ctx: Ctx) {
  ctx.form("confirm", {
    message: `Verification of #${ctx.variables.number}: ${ctx.variables.verificationResult}. Confirm or change the category and state.`,
    default: { ...(ctx.variables.choice ?? {}), grill: ctx.variables.grill === true },
    display: { kind: "file", path: "verify.md", label: "What the verification found" },
  });
}

export function ConfirmOverride(ctx: Ctx) {
  const v = ctx.variables;
  const from = (v.stateList ?? []).join(", ") || "no state role";
  const close = v.targetState === "wontfix" ? " The item will be closed." : "";
  const brief = v.targetState === "ready-for-agent" ? " No grilling happened: tick 'Write an agent brief' to post one." : " No comment will be posted.";
  ctx.form("override", { message: `Move #${v.number} ${v.title ?? ""} from ${from} to ${v.targetState}: the state label${from === "no state role" ? " is added" : "s change"}.${close}${brief}` });
}

export function AskUnusual(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("unusual", { message: `#${v.number} is already ${v.priorState}; moving it to ${v.choice?.state} looks unusual. Proceed?` });
}
