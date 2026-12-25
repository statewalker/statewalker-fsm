// Triage's handlers: people's steps open their forms; Plan and Record are code. Handlers run on every visit:
// set values, never increment; write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const STATES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];
const parse = (v: any) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);

// A notice beside the form asking for the value it is about.
export function AskLabels(ctx: Ctx) {
  ctx.show("notice", "The label mapping was not provided. Run /setup-matt-pocock-skills to set it up for this repository.");
  ctx.form("labelMap");
}
export function Restate(ctx: Ctx) {
  ctx.form("restate", { message: `I could not tell what to triage from "${ctx.variables.request}". Ask for what needs attention, name an item (#42), or say which state to move it to.` });
}
export function Pick(ctx: Ctx) {
  ctx.form("pick", { message: ctx.variables.note || undefined, display: { kind: "file", path: "attention.md", label: "Needs attention" } });
}
export function Resolve(ctx: Ctx) {
  const states = (parse(ctx.variables.currentStates) ?? []).join(", ");
  ctx.form("resolve", { message: `#${ctx.variables.issue} carries conflicting state roles: ${states}. Which one holds now?` });
}
// A form to act on earlier work shows it; the recommendation pre-fills the answer.
export function Direction(ctx: Ctx) {
  const r = parse(ctx.variables.recommendation) ?? {};
  const state = ["ready-for-agent", "ready-for-human", "needs-info", "needs-triage", "wontfix-implemented", "wontfix-rejected"].includes(r.state) ? r.state : undefined;
  ctx.form("direction", {
    message: `I recommend ${r.category} / ${r.state} for #${ctx.variables.issue}. Which category and state?`,
    default: { category: r.category === "enhancement" ? "enhancement" : "bug", ...(state ? { state } : {}) },
    display: { kind: "file", path: "recommendation.md", label: "Context and recommendation" },
  });
}
// A report after the decision: confirm or change it, the earlier answer as default.
export function Settle(ctx: Ctx) {
  const dir = ctx.variables.direction ?? {};
  ctx.form("settle", {
    message: `Verification: ${ctx.variables.verified}. Keep ${dir.state} or change it? Does it need grilling?`,
    default: { state: dir.state, grill: false },
    display: { kind: "file", path: "verification.md", label: "Verification" },
  });
}
export function AskBrief(ctx: Ctx) {
  ctx.form("brief", { message: `Moving #${ctx.variables.issue} to ready-for-agent without a grilling session. Write an agent brief?` });
}

// Usual moves of the machine: from unlabeled or needs-triage anywhere, needs-info back to needs-triage, a state to itself.
function usual(from: string, to: string) {
  return from === "none" || from === "needs-triage" || from === to || (from === "needs-info" && to === "needs-triage");
}
function commentKind(mode: string, t: any) {
  if (mode === "override") return t.state === "ready-for-agent" && t.brief ? "brief" : "none";
  switch (t.state) {
    case "ready-for-agent": return "brief";
    case "ready-for-human": return "human-brief";
    case "needs-info": return "notes";
    case "wontfix-implemented": return "implemented";
    case "wontfix-rejected": return t.category === "enhancement" ? "rejected-enhancement" : "rejected-bug";
    default: return "none";
  }
}
export async function Plan(ctx: Ctx) {
  const v = ctx.variables;
  const t = v.target ?? {};
  const labels = parse(v.labels) ?? {};
  const state = String(t.state ?? "").startsWith("wontfix") ? "wontfix" : String(t.state ?? "");
  const states = ((parse(v.currentStates) ?? []) as string[]).filter((s) => STATES.includes(s));
  const from = v.currentState && v.mode !== "override" ? String(v.currentState) : states[0] ?? "none";
  const category = t.category === "bug" || t.category === "enhancement" ? t.category : "";
  const add = [labels[state], ...(category ? [labels[category]] : [])];
  const remove = [
    ...STATES.filter((s) => s !== state).map((s) => labels[s]),
    ...(category ? [labels[category === "bug" ? "enhancement" : "bug"]] : []),
  ];
  const comment = commentKind(v.mode, t);
  const conflict = states.length > 1;
  // In a review the maintainer named the state that holds (Resolve); an override judges every state role it carries.
  const resolved = v.mode !== "override" && !!v.currentState;
  const unusual = conflict && !resolved ? !states.every((s) => usual(s, state)) : !usual(from, state);
  const plan = { issue: String(v.issue), kind: v.kind, from: conflict ? states.join("+") : from, state, category, add, remove, comment, close: state === "wontfix", outOfScope: comment === "rejected-enhancement", unusual, conflict, confirm: v.mode === "override" || unusual };
  const lines = [
    `# Plan for #${plan.issue} (${plan.kind})`,
    "",
    `- State: ${plan.from} → ${state}${unusual ? " (unusual transition: please confirm)" : ""}`,
    ...(conflict ? [`- The item carries conflicting state roles: ${states.join(", ")}; all but ${state} will be removed.`] : []),
    `- Add labels: ${add.join(", ")}`,
    `- Remove labels: ${remove.join(", ")}`,
    `- Comment: ${comment === "none" ? "none" : comment}`,
    `- Close: ${plan.close ? "yes" : "no"}`,
    ...(plan.outOfScope ? ["- Write an entry in .out-of-scope/ and link it from the comment."] : []),
  ];
  await ctx.files.write("plan.md", lines.join("\n") + "\n");
  ctx.variables.plan = plan;
}
export function Confirm(ctx: Ctx) {
  const p = ctx.variables.plan ?? {};
  ctx.form("confirm", {
    message: `${p.unusual ? "This transition looks unusual. " : ""}About to move #${p.issue} from ${p.from} to ${p.state}${p.close ? " and close it" : ""}. Go ahead?`,
    display: { kind: "file", path: "plan.md", label: "Plan" },
  });
}
// A file at a computed path is written by a handler from the agent's returned contents.
export async function Record(ctx: Ctx) {
  const e = parse(ctx.variables.outOfScopeEntry);
  if (ctx.variables.plan?.outOfScope && e?.slug) {
    const path = `.out-of-scope/${e.slug}.md`;
    await ctx.files.write(path, String(e.body).endsWith("\n") ? String(e.body) : `${e.body}\n`);
    ctx.variables.recorded = path;
  } else ctx.variables.recorded = "none";
}
