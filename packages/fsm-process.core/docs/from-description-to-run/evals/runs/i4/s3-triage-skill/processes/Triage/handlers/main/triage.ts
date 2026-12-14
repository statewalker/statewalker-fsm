// Handlers of the Triage process: the notice and the maintainer's forms.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
};

export async function TellSetup(ctx: Ctx) {
  const missing: string[] = ctx.variables.missingRoles ?? [];
  await ctx.files.write(
    "notice.md",
    [
      "The mapping from canonical triage roles to this tracker's label strings was not provided.",
      "",
      "Run `/setup-matt-pocock-skills` to set it up, then run `/triage` again.",
      "",
      `Roles without a label: ${missing.join(", ")}`,
      "",
    ].join("\n"),
  );
}

export function AskRequest(ctx: Ctx) {
  const intent = ctx.variables.intent;
  const why = intent?.why ? `I could not act on "${intent.request ?? ""}": ${intent.why}\n\n` : "";
  ctx.form("request", { message: `${why}What do you want to do?` });
}

export function Pick(ctx: Ctx) {
  const why = ctx.previousReason ? `${ctx.previousReason}. ` : "";
  ctx.form("pick", {
    message: `${why}Which item do you want to triage? (${ctx.variables.attention?.count ?? 0} need attention)`,
    display: { kind: "file", path: "attention.md", label: "Needs attention" },
  });
}

export function ResolveConflict(ctx: Ctx) {
  const f = ctx.variables.findings ?? {};
  ctx.form("conflict", {
    message: `#${f.number} carries conflicting state roles: ${(f.roles?.states ?? []).join(", ")}. Which one holds? Nothing else is done until you answer.`,
  });
}

export function Recommend(ctx: Ctx) {
  const rec = ctx.variables.findings?.recommendation ?? {};
  const kept = ctx.variables.stateRole ? ` (current state role kept: ${ctx.variables.stateRole})` : "";
  ctx.form("direction", {
    message: `I recommend ${rec.category} / ${rec.state}${rec.wontfixReason && rec.wontfixReason !== "none" ? ` (${rec.wontfixReason})` : ""}${kept}: ${rec.reasoning ?? ""}${rec.unusual ? ` Note: ${rec.unusual}` : ""} Set the category and state to proceed.`,
    default: {
      category: rec.category,
      state: rec.state,
      wontfixReason: rec.wontfixReason ?? "none",
      grill: rec.grill === true,
    },
    display: { kind: "file", path: "context.md", label: "Context and recommendation" },
  });
}

export function GrillAnswer(ctx: Ctx) {
  ctx.form("answers", {
    message: `Round ${ctx.variables.grillRound ?? 1}: answer the questions (one answer per line), or choose "enough".`,
    display: { kind: "file", path: "questions.md", label: "Questions" },
  });
}

export function AskBrief(ctx: Ctx) {
  ctx.form("brief", {
    message: `#${ctx.variables.overridePlan?.number} moves to ready-for-agent without a grilling session. Write an agent brief?`,
  });
}

export function ConfirmOverride(ctx: Ctx) {
  const p = ctx.variables.overridePlan ?? {};
  const parts = [
    `#${p.number}: remove ${(p.from ?? []).join(", ") || "no state role"}, add ${p.to}`,
    ctx.variables.wantBrief === "yes" ? "post an agent brief" : "post no comment",
    p.to === "wontfix" ? "close it" : "keep it open",
  ];
  const flag = p.unusual ? ` Unusual transition: ${p.unusualWhy}.` : "";
  ctx.form("confirm", { message: `About to ${parts.join("; ")}.${flag} Apply?` });
}
