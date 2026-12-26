// Triage's handlers: the maintainer's forms, each showing the work it judges, and the override's announcement.
type Json = Record<string, any>;
type Block = { kind: "file"; path: string; label?: string };
type Ctx = {
  variables: Json;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, o?: { message?: string; default?: Json; display?: Block | Block[] }): unknown;
};

const rows = (v: unknown): any[] => (Array.isArray(v) ? v : []);

async function readJson(ctx: Ctx, path: string): Promise<Json> {
  try {
    return JSON.parse((await ctx.files.read(path)) ?? "{}") ?? {};
  } catch {
    return {}; // the state before checked it
  }
}
const nameOf = (item: Json): string => `${/pr/i.test(String(item.kind)) ? "PR" : "Issue"} #${item.number} "${item.title}"`;

const OUTCOME_BY_REASON: Record<string, string> = {
  alreadyImplemented: "wontfix-already-implemented",
  rejectedBug: "wontfix-rejected-bug",
  rejectedEnhancement: "wontfix-rejected-enhancement",
};
/** The forms' outcome option for a direction. */
const optionOf = (direction: Json): string => (direction.state === "wontfix" ? OUTCOME_BY_REASON[direction.reason] : direction.state);

export function ClarifyRequest(ctx: Ctx) {
  const asked = `You asked: "${ctx.variables.request}".`;
  const lead = ctx.variables.note || "It fits no single triage action. Which one do you mean?";
  ctx.form("clarify", { message: `${asked} ${lead} An item action needs its number, a role list and an override need a state role.` });
}

export async function PickItem(ctx: Ctx) {
  const list = (await ctx.files.read("list.md")) ?? "";
  const lead = ctx.variables.note || "Which of the listed items do you want to triage?";
  ctx.form("pick", { message: `${lead}\n\n${list}`, display: { kind: "file", path: "list.md", label: "What needs attention" } });
}

export async function SettleConflict(ctx: Ctx) {
  const item = await readJson(ctx, "item.json");
  const order = ctx.variables.triageRequest?.route === "override" ? ` You ordered ${ctx.variables.triageRequest.state}.` : "";
  ctx.form("settle", {
    message: `${nameOf(item)} carries conflicting state roles: ${rows(item.stateRoles).join(", ")}.${order} Which one is its current state? Nothing is changed before you answer.`,
  });
}

export async function GiveDirection(ctx: Ctx) {
  const recommendation = (await ctx.files.read("recommendation.md")) ?? "";
  const picture = await ctx.files.read("picture.md");
  const value = (name: string) => new RegExp(`^\\s*\\*\\*${name}:?\\*\\*:?[ \\t]*([\\w-]+)`, "im").exec(recommendation)?.[1];
  const outcome = optionOf({ state: value("State"), reason: value("Reason") });
  const display: Block[] = [{ kind: "file", path: "recommendation.md", label: "Recommendation" }];
  if (picture) display.push({ kind: "file", path: "picture.md", label: "Where the prior triage stands" });
  ctx.form("direction", {
    message: `Here is the recommendation. Which category and state do you want?\n\n${picture ? `${picture.trim()}\n\n` : ""}${recommendation.trim()}`,
    default: { ...(value("Category") ? { category: value("Category") } : {}), ...(outcome ? { outcome } : {}), verify: false },
    display,
  });
}

export async function RedirectAfterVerification(ctx: Ctx) {
  const v = await readJson(ctx, "verification.json");
  const direction: Json = ctx.variables.direction ?? {};
  const failed = v.result === "failed";
  const steps = rows(v.steps).map((s) => `- ${s.did}: ${s.gave}`).join("\n");
  const sign = failed ? "The claim failed verification." : "There is not enough detail to verify the claim, a strong sign for needs-info.";
  ctx.form("redirect", {
    message: `${sign}\n\n${steps}\n\nThe verification recommends ${v.recommendedState}; grilling: ${v.needsGrillingReason} Which category and state do you want, and should the request be grilled first?`,
    default: {
      ...(direction.category ? { category: direction.category } : {}),
      ...(v.recommendedState && v.recommendedState !== "wontfix" ? { outcome: v.recommendedState } : {}),
      ...(direction.additions ? { additions: direction.additions } : {}),
    },
    display: [
      { kind: "file", path: "verification.json", label: "Verification" },
      { kind: "file", path: "recommendation.md", label: "Recommendation" },
    ],
  });
}

export async function AnswerRound(ctx: Ctx) {
  const last = rows((await readJson(ctx, "rounds.json")).rounds).at(-1) ?? {};
  const questions = rows(last.questions).map((q, i) => `${i + 1}. ${q}`).join("\n");
  const direction = ctx.variables.direction ?? {};
  ctx.form("answers", {
    message: `${ctx.variables.note ? `${ctx.variables.note}\n\n` : ""}Round ${last.round}:\n\n${questions}\n\nAnswer one per line; write "only the reporter can answer" where that holds. Then say whether another round is needed, or which state the request in shape goes to (so far: ${optionOf(direction)}).`,
  });
}

export async function AnswerOverrideQuestions(ctx: Ctx) {
  const item = await readJson(ctx, "item.json");
  const override = await readJson(ctx, "override.json");
  const direction: Json = ctx.variables.direction ?? {};
  const questions = rows(override.questions);
  const asksCategory = questions.some((q) => q.about === "category");
  const list = questions.map((q) => `- ${q.question}`).join("\n");
  const flagged = String(override.unusual) === "true" ? `\n\nThis transition looks unusual: ${override.why}` : "";
  ctx.form("override", {
    message: `${ctx.variables.note ? `${ctx.variables.note}\n\n` : ""}Before ${nameOf(item)} moves to ${direction.state}:${flagged}\n\n${list}\n\nLeave the other fields empty.`,
    ...(asksCategory && direction.category ? { default: { category: direction.category } } : {}),
  });
}

// The announcement states what ApplyOutcome is about to do, in the canonical role names and the tracker's labels.
export async function AnnounceChanges(ctx: Ctx) {
  const item = await readJson(ctx, "item.json");
  const labels: Json = (await readJson(ctx, "setup.json")).labels ?? {};
  const direction: Json = ctx.variables.direction ?? {};
  const closes = direction.state === "wontfix";
  const comments = closes || direction.writeBrief === true;
  const carried = [...rows(item.categoryRoles), ...rows(item.stateRoles)].map(String);
  const wanted = [...(direction.category ? [direction.category] : rows(item.categoryRoles)), direction.state].map(String);
  const show = (roles: string[]) => roles.map((r) => `${r} (label "${labels[r]}")`).join(", ") || "none";
  const reopens = !closes && String(item.open) === "false";
  const lines = [
    `# Changes to ${nameOf(item)}`,
    "",
    `- Roles to add: ${show(wanted.filter((r) => !carried.includes(r)))}`,
    `- Roles to remove: ${show(carried.filter((r) => !wanted.includes(r)))}`,
    `- Comment: ${closes ? `yes, a closing comment (${direction.reason})` : comments ? "yes, an agent brief" : "none"}`,
    `- Close: ${closes ? "yes" : reopens ? "no, the item is reopened" : "no"}`,
  ];
  await ctx.files.write("announcement.md", `${lines.join("\n")}\n`);
}
