// The Triage process's handlers: the maintainer's forms (with what they need to see) and the two code
// states that put together what Outcome applies.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
};

const ASK =
  'What do you want from triage? (e.g. "Show me anything that needs my attention", "Let\'s look at #42", "Move #42 to ready-for-agent", "What\'s ready for agents to pick up?")';

export function AskLabels(ctx: Ctx) {
  ctx.form("labels", {
    message:
      "The label mapping (canonical role → the tracker's label string) was not provided. Run /setup-matt-pocock-skills to set it up, or give it here as role=label pairs.",
  });
}

export function Request(ctx: Ctx) {
  ctx.form("request", { message: ctx.previousReason ? `${ctx.previousReason}\n\n${ASK}` : ASK });
}

export function Pick(ctx: Ctx) {
  ctx.form("pick", {
    message: "Which item do you want to triage? Leave empty for none.",
    display: { kind: "file", path: "attention.md", label: "Needs your attention" },
  });
}

export function AskConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.roleConflict ?? [];
  ctx.form("conflict", {
    message: `${ctx.variables.item} carries conflicting state roles: ${roles.join(", ")}. Which state holds? (stop to leave it as it is)`,
  });
}

export function Direction(ctx: Ctx) {
  const rec = ctx.variables.recommendation ?? {};
  ctx.form("direction", {
    message: `Recommendation for ${ctx.variables.item}: ${rec.category} / ${rec.state}${rec.wontfixReason ? ` (${rec.wontfixReason})` : ""}. Accept, or choose another category and state.`,
    default: { decision: "accept", category: rec.category, state: rec.state },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function ConfirmUnusual(ctx: Ctx) {
  ctx.form("unusual", {
    message: `${ctx.variables.item} is ${ctx.variables.currentState}; moving it to ${ctx.variables.direction?.state} looks unusual. Proceed?`,
  });
}

export function Reconsider(ctx: Ctx) {
  ctx.form("reconsider", {
    message: `The claim of ${ctx.variables.item} could not be verified: insufficient detail, a strong needs-info signal. Keep ${ctx.variables.direction?.state}, or move it to needs-info?`,
    display: { kind: "file", path: "verification.md", label: "Verification" },
  });
}

export function GrillAnswers(ctx: Ctx) {
  ctx.form("grill", {
    message: `Grilling ${ctx.variables.item}, round ${ctx.variables.grillRound}:\n${ctx.variables.grillQuestions}`,
  });
}

const COMMENT_BY_STATE: Record<string, string> = {
  "ready-for-agent": "agentBrief",
  "ready-for-human": "humanBrief",
  "needs-info": "needsInfoNotes",
};

export function Prepared(ctx: Ctx) {
  const d = ctx.variables.direction ?? {};
  const grilled = (ctx.variables.grillLog ?? []).length > 0;
  let comment = COMMENT_BY_STATE[d.state] ?? "none";
  if (d.state === "wontfix") {
    comment = d.wontfixReason === "implemented" ? "implemented" : d.category === "enhancement" ? "rejectedEnhancement" : "rejectedBug";
  }
  if (d.state === "needs-triage") comment = grilled ? "progress" : "none";
  ctx.variables.action = {
    item: ctx.variables.item,
    kind: ctx.variables.kind,
    category: d.category,
    state: d.state,
    wontfixReason: d.wontfixReason,
    comment,
    close: d.state === "wontfix",
    source: "triage",
  };
}

export function ConfirmOverride(ctx: Ctx) {
  const v = ctx.variables;
  const changes = [
    `set the state role of ${v.item} to ${v.targetState}, removing any other state role`,
    v.targetCategory ? `set its category to ${v.targetCategory}` : "keep its category",
    v.targetState === "ready-for-agent" ? "post an agent brief only if you want one (asked next)" : "post no comment",
    v.targetState === "wontfix" ? `close ${v.item}` : `leave ${v.item} open`,
  ];
  ctx.form("confirm", { message: `About to: ${changes.join("; ")}. Proceed?` });
}

export function AskBrief(ctx: Ctx) {
  ctx.form("brief", {
    message: `Moving ${ctx.variables.item} to ready-for-agent without a grilling session. Write an agent brief?`,
  });
}

export function OverrideReady(ctx: Ctx) {
  const v = ctx.variables;
  ctx.variables.action = {
    item: v.item,
    category: v.targetCategory,
    state: v.targetState,
    comment: v.targetState === "ready-for-agent" && v.wantBrief === true ? "agentBrief" : "none",
    close: v.targetState === "wontfix",
    source: "override",
  };
}
