// The Triage process's handlers: the maintainer's forms. Each opens its form on every visit, with
// the reason of a send-back (an unclear request, a pick without an item) in the message.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const again = (ctx: Ctx, message: string) => (ctx.previousReason ? `${ctx.previousReason} ${message}` : message);

export function Request(ctx: Ctx) {
  ctx.form("request", {
    message: again(
      ctx,
      'What do you want to do? (e.g. "Show me anything that needs my attention", "Let\'s look at #42", "Move #42 to ready-for-agent", "What\'s ready for agents to pick up?")',
    ),
  });
}

export function Pick(ctx: Ctx) {
  const b = ctx.variables.buckets ?? {};
  ctx.form("pick", {
    message: again(
      ctx,
      `Unlabeled: ${b.unlabeled ?? 0}, needs-triage: ${b.needsTriage ?? 0}, needs-info with reporter activity: ${b.needsInfo ?? 0}. Pick an item to triage, or finish.`,
    ),
    display: { kind: "file", path: "attention.md", label: "What needs attention" },
  });
}

export function AskConflict(ctx: Ctx) {
  const states: string[] = ctx.variables.context?.states ?? [];
  ctx.form("conflict", {
    message: `${ctx.variables.target} carries conflicting state roles (${states.join(", ")}). Which state stands?`,
    display: { kind: "file", path: "context.md", label: "Context" },
  });
}

export function Recommend(ctx: Ctx) {
  const c = ctx.variables.context ?? {};
  const rec = c.recommendation ?? {};
  const keep = ctx.variables.keepState ? ` You kept ${ctx.variables.keepState}.` : "";
  ctx.form("direction", {
    message: `${ctx.variables.target} [${c.kind ?? "issue"}]: I recommend ${rec.category} / ${rec.state}: ${rec.reason ?? ""}${keep} Proceed with which category and state? (empty fields take the recommendation)`,
    display: { kind: "file", path: "context.md", label: "Context and codebase summary" },
  });
}

export function Decide(ctx: Ctx) {
  const v = ctx.variables.verification ?? {};
  ctx.form("verdict", {
    message: `Verification: ${v.result}${v.codePath ? ` (${v.codePath})` : ""}. Go on with ${ctx.variables.direction?.state}, move to needs-info, or stop?`,
    display: { kind: "file", path: "verify.md", label: "Verification" },
  });
}

export function GrillAnswer(ctx: Ctx) {
  ctx.form("grill", {
    message: `Grilling round ${ctx.variables.grillTurn}: answer the questions, or end the grilling.`,
    display: { kind: "file", path: "questions.md", label: "Questions" },
  });
}

export function Confirm(ctx: Ctx) {
  const unusual = ctx.variables.unusual ? ` Unusual: ${ctx.variables.unusual}.` : "";
  ctx.form("confirm", {
    message: `Move ${ctx.variables.target} to ${ctx.variables.direction?.state}?${unusual}`,
    display: { kind: "file", path: "plan.md", label: "What will be done" },
  });
}

export function AskBrief(ctx: Ctx) {
  ctx.form("brief");
}
