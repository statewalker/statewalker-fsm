// Triage's handlers: people's steps open their forms; Record writes the .out-of-scope/ entry at its computed path.
// Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const roles = (v: unknown) => (Array.isArray(v) ? v.join(", ") : String(v ?? ""));

export function Pick(ctx: Ctx) {
  const note = ctx.variables.note;
  const listed = `Listed: #${(ctx.variables.candidateList ?? []).join(", #")}.`;
  ctx.form("pick", { message: `${note ? `${note} ` : ""}${listed} Which item do you want to triage?`, display: { kind: "file", path: "buckets.md", label: "What needs attention" } });
}

export function Conflict(ctx: Ctx) {
  ctx.form("conflict", { message: `#${ctx.variables.item} carries conflicting state roles: ${roles(ctx.variables.stateList)}. Nothing is changed until you say which one stands.` });
}

// Shows the recommendation; a send-back from FlagDirection arrives as the reason, a re-ask as the trigger's note.
export function Direction(ctx: Ctx) {
  const v = ctx.variables;
  const dflt: Record<string, unknown> = { category: v.category ?? v.recCategory, state: v.target ?? v.recState };
  if (v.recReason && (v.target ?? v.recState) === "wontfix") dflt.wontfixReason = v.wontfixReason || v.recReason;
  ctx.form("direction", {
    default: dflt,
    message: ctx.previousReason || v.note || `Recommendation for #${v.item}: ${v.recCategory}, ${v.recState}. Category and state for this item? For wontfix, say why.`,
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function FlagDirection(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("unusual", { message: `Moving #${v.item} from ${v.currentState} to ${v.target} looks unusual: ${v.unusualWhy}. Proceed?` });
}

export function FlagOverride(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("unusualOverride", { message: `Moving #${v.item} from ${v.currentState} to ${v.target} looks unusual: ${v.unusualWhy}. Proceed?` });
}

export function AskBrief(ctx: Ctx) {
  ctx.form("brief", { message: `Moving #${ctx.variables.item} to ready-for-agent without a grilling session. Write an agent brief?` });
}

// The plan: role changes, comment, close.
export function Confirm(ctx: Ctx) {
  const v = ctx.variables;
  const from = v.currentState === "unlabeled" ? "no state role" : String(v.currentState).split("+").join(" and ");
  const plan = [
    `Plan for #${v.item}${v.itemTitle ? ` (${v.itemTitle})` : ""}:`,
    `role changes: ${from} → ${v.target}; category ${v.currentCategory || "(none yet: choose one)"};`,
    `comment: ${v.briefWanted ? "an agent brief" : "none"};`,
    `close: ${v.target === "wontfix" ? "yes" : "no"}.`,
    "Apply this plan?",
  ].join(" ");
  ctx.form("confirm", { message: plan, default: v.currentCategory ? { category: v.currentCategory } : undefined });
}

export async function Record(ctx: Ctx) {
  let e = ctx.variables.outOfScopeEntry;
  if (typeof e === "string" && e.trim().startsWith("{")) e = JSON.parse(e);
  if (!e || typeof e !== "object" || !e.slug) { ctx.variables.outOfScopeFile = ""; return; }
  const path = `.out-of-scope/${e.slug}.md`;
  await ctx.files.write(path, String(e.body).endsWith("\n") ? String(e.body) : `${e.body}\n`);
  ctx.variables.outOfScopeFile = path;
}
