// Handlers of the Triage process: the maintainer's forms and the Plan code state.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  form(
    id: string,
    overrides?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
  show(key: string, content: string): void;
};

const CATEGORY_ROLES = ["bug", "enhancement"];
const STATE_ROLES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];
const DONE = ["ready-for-agent", "ready-for-human", "wontfix"];
const stateRole = (s: string) => (String(s ?? "").startsWith("wontfix") ? "wontfix" : String(s ?? ""));

// The label changes of a decision: add its category and state labels, remove every other role's label.
function labelChanges(labelMap: Record<string, string>, category: string, state: string) {
  const add = [category && labelMap[category], labelMap[state]].filter(Boolean) as string[];
  const roles = [...(category ? CATEGORY_ROLES : []), ...STATE_ROLES];
  const remove = roles.map((r) => labelMap[r]).filter((l) => l && !add.includes(l));
  return { add, remove };
}

export function AskLabels(ctx: Ctx) {
  ctx.show("notice", "The label mapping was not provided: run /setup-matt-pocock-skills to record it.");
  ctx.form("labels");
}

export function Pick(ctx: Ctx) {
  ctx.form("pick", {
    message: ctx.variables.pickNote || undefined,
    display: { kind: "file", path: "attention.md", label: "What needs your attention" },
  });
}

export function AskConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.stateList ?? [];
  ctx.form("conflict", {
    message: `#${ctx.variables.issueRef} carries conflicting state roles: ${roles.join(", ")}. Which state does it hold now?`,
  });
}

export function Direction(ctx: Ctx) {
  ctx.form("direction", {
    default: ctx.variables.recommendation,
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function Confirm(ctx: Ctx) {
  const d = ctx.variables.decision ?? ctx.variables.direction ?? {};
  ctx.form("confirm", {
    message: ctx.previousReason,
    default: { category: d.category, state: d.state, grill: ctx.variables.grill === true },
    display: { kind: "file", path: "verify.md", label: "What the verification found" },
  });
}

export function ConfirmSessionMove(ctx: Ctx) {
  const to = stateRole(ctx.variables.decision?.state);
  ctx.form("sessionMove", {
    message: `#${ctx.variables.issueRef} is ${ctx.variables.currentState}; moving it to ${to} looks unusual. Proceed?`,
  });
}

export function ConfirmOverrideMove(ctx: Ctx) {
  ctx.form("overrideMove", {
    message: `#${ctx.variables.issueRef} is ${ctx.variables.currentState}; moving it to ${ctx.variables.targetState} looks unusual. Proceed?`,
  });
}

export function ConfirmOverride(ctx: Ctx) {
  const { category, state } = ctx.variables.decision ?? {};
  const { add, remove } = labelChanges(ctx.variables.labelMap ?? {}, category, state);
  const lines = [
    `About to change #${ctx.variables.issueRef} (now ${ctx.variables.currentState}) to ${state}:`,
    `- labels: add ${add.join(", ")}; remove ${remove.join(", ") || "none"}`,
    state === "ready-for-agent"
      ? "- comment: an agent brief only if you ask for one below (no grilling session ran)"
      : "- comment: none",
    `- close: ${state === "wontfix" ? "yes" : "no"}`,
    "Apply these changes?",
  ];
  ctx.form("override", { message: lines.join("\n") });
}

export async function Plan(ctx: Ctx) {
  const v = ctx.variables;
  const category: string = v.decision?.category ?? "";
  const choice: string = v.decision?.state ?? "";
  const state = stateRole(choice);
  let action = "none";
  if (v.mode === "override") action = state === "ready-for-agent" && v.writeBrief === true ? "brief" : "none";
  else if (choice === "ready-for-agent") action = "brief";
  else if (choice === "ready-for-human") action = "humanBrief";
  else if (choice === "needs-info") action = "needsInfo";
  else if (choice === "wontfix-implemented") action = "wontfixImplemented";
  else if (choice === "wontfix-rejected") action = category === "bug" ? "wontfixBug" : "wontfixEnhancement";
  else if (choice === "needs-triage") action = v.grilled === true ? "progressNote" : "none";
  const ops = ["label"];
  if (action !== "none") ops.push("comment");
  if (state === "wontfix") ops.push("close");
  if (action === "wontfixEnhancement") ops.push("outOfScope");
  const { add, remove } = labelChanges(v.labelMap ?? {}, category, state);
  const plan = [
    `# Plan for #${v.issueRef} (${v.itemKind})`,
    "",
    `- From: ${v.currentState}${DONE.includes(v.currentState) && v.currentState !== state ? " (unusual move, confirmed)" : ""}`,
    `- To: ${state}${category ? `, category ${category}` : ""}${choice.startsWith("wontfix-") ? ` (${choice.slice(8)})` : ""}`,
    `- Add labels: ${add.join(", ")}`,
    `- Remove labels: ${remove.join(", ") || "none"}`,
    `- Comment: ${action}`,
    `- Close: ${state === "wontfix" ? "yes" : "no"}`,
    `- Out-of-scope entry: ${action === "wontfixEnhancement" ? "yes" : "no"}`,
    `- Operations: ${ops.join(", ")}`,
    "",
  ].join("\n");
  await ctx.files.write("plan.md", plan);
  ctx.variables.tries = 0;
  ctx.variables.lastDraft = "";
  ctx.variables.ops = ops;
  ctx.variables.action = action;
}
