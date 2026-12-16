// Handlers of IssueTriage: the maintainer's forms, and Record (a code state writing the
// .out-of-scope entry at its computed path).
type Shared = { content: string; version: string };
type Display = { kind: "file"; path: string; label?: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: Display }): unknown;
  show(key: string, content: string): void;
};

const norm = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "").toLowerCase();

export function AskConfig(ctx: Ctx) {
  ctx.form("labels", { default: ctx.variables.labelMap });
}

export function AskRequest(ctx: Ctx) {
  const read = ctx.variables.summary ? ` (I read "${ctx.variables.request}" as: ${ctx.variables.summary})` : "";
  ctx.form("request", {
    message: `I could not tell what you want from triage${read}. What should I do? For example "Show me anything that needs my attention", "Let's look at #42", "Move #42 to ready-for-agent".`,
  });
}

export function Pick(ctx: Ctx) {
  const note = ctx.variables.pickNote ? `${ctx.variables.pickNote} ` : "";
  ctx.form("pick", {
    message: `${note}Pick an item to triage, or none.`,
    display: { kind: "file", path: "attention.md", label: "What needs your attention" },
  });
}

export function AskConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.stateRoles ?? [];
  ctx.form("conflict", {
    message: `#${ctx.variables.item} carries conflicting state roles: ${roles.join(", ")}. Which one holds?`,
  });
}

export function Direction(ctx: Ctx) {
  ctx.form("direction", {
    message: `My recommendation for #${ctx.variables.item}: ${ctx.variables.recCategory}, ${ctx.variables.recState}. Which category and state do you want?`,
    default: { category: norm(ctx.variables.recCategory), state: norm(ctx.variables.recState) },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function Confirm(ctx: Ctx) {
  const dir = ctx.variables.direction ?? {};
  ctx.form("confirm", {
    message: `Verification of #${ctx.variables.item}: ${ctx.variables.verification}. Keep or change ${dir.category}, ${dir.state}; grill the request first?`,
    default: { category: dir.category, state: dir.state, grill: String(ctx.variables.needsGrilling) === "true" },
    display: { kind: "file", path: "verify.md", label: "What the verification found" },
  });
}

export function GrillAnswer(ctx: Ctx) {
  ctx.form("answers", { display: { kind: "file", path: "grill.md", label: "This round's questions" } });
}

export function AskBrief(ctx: Ctx) {
  ctx.form("brief", {
    message: `Moving #${ctx.variables.item} to ready-for-agent without a grilling session. Write an agent brief?`,
  });
}

export function ConfirmOverride(ctx: Ctx) {
  const flag = ctx.variables.flag ? `${ctx.variables.flag} ` : "";
  ctx.form("override", {
    message: `${flag}Move #${ctx.variables.item} to ${ctx.variables.targetState} as planned?`,
    display: { kind: "file", path: "plan.md", label: "What I am about to do" },
  });
}

export async function Record(ctx: Ctx) {
  const path = String(ctx.variables.outOfScopePath ?? "").replace(/^["'`\s/]+|["'`\s]+$/g, "");
  if (ctx.variables.action === "closeEnhancement" && path) {
    const text = (await ctx.files.read("out-of-scope.md")) ?? "";
    await ctx.files.write(path, text);
    ctx.variables.recorded = path;
  } else ctx.variables.recorded = "none";
}
