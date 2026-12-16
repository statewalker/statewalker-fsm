// Handlers of the Triage process: the maintainer's forms. Agent states have prompts instead.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; exists(p: string): Promise<boolean> };
  form(
    id: string,
    overrides?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
};

export function Request(ctx: Ctx) {
  ctx.form("request");
}

export async function Pick(ctx: Ctx) {
  const n = ctx.variables.count;
  ctx.form("pick", {
    message: `${n ?? 0} item(s) listed. Pick one to triage (e.g. #42), or choose "done".`,
    display: { kind: "file", path: "survey.md", label: "What needs attention" },
  });
}

export function Direct(ctx: Ctx) {
  const v = ctx.variables;
  const lines: string[] = [];
  if (v.roleConflict) lines.push(`State roles conflict: ${v.roleConflict}. Choose the one state this item should carry before anything else.`);
  if (v.unusual) lines.push(`Unusual transition: ${v.unusual}. Confirm before proceeding.`);
  if (v.implementedAt) lines.push(`Already implemented at ${v.implementedAt}.`);
  if (v.priorRejection) lines.push(`Resembles a prior rejection: ${v.priorRejection}.`);
  lines.push(`${v.item} "${v.title}": recommended ${v.category} / ${v.recommendedState}. Category and state?`);
  ctx.form("direction", {
    message: lines.join("\n"),
    default: { decision: "apply", category: v.category, state: v.recommendedState, grill: false },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function Reconsider(ctx: Ctx) {
  const v = ctx.variables;
  const signal = v.verdict === "insufficient" ? " Insufficient detail is a strong needs-info signal." : "";
  ctx.form("reconsider", {
    message: `Verification of ${v.item}: ${v.verdict}.${signal} Keep ${v.finalState} or choose another state.`,
    default: { state: v.finalState },
    display: { kind: "file", path: "verification.md", label: "Verification" },
  });
}

export async function Answer(ctx: Ctx) {
  const v = ctx.variables;
  const questions = (await ctx.files.read("questions.md")) ?? "";
  const lead = ctx.previousReason ? `${ctx.previousReason}\n` : "";
  const timedOut = v.askedRound === v.round ? "" : "The grilling agent wrote no questions this round (it may have timed out). Answer with what you know, or choose \"enough\".\n";
  ctx.form("answers", {
    message: `${lead}${timedOut}Round ${v.round} questions for ${v.item}:\n${questions}`,
    display: { kind: "file", path: "questions.md", label: `Round ${v.round} questions` },
  });
}

export function ConfirmOverride(ctx: Ctx) {
  const v = ctx.variables;
  const message = `Move ${v.item} "${v.title}" to ${v.targetState}? See the plan (role changes, comment, close).`;
  const display = { kind: "file" as const, path: "plan.md", label: "Override plan" };
  if (v.targetState === "ready-for-agent") {
    ctx.form("confirmBrief", {
      message: `${message} No grilling session happened: do you want an agent brief written?`,
      display,
    });
  } else {
    ctx.form("confirm", { message, display });
  }
}
