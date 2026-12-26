// CodeReview's handlers: forms open, children spawn, the report is put together. Set values, never increment.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint", { message: ctx.variables.note || undefined });
}

// A send-back from FindSpec names the path not found; the trigger's own note names an unusable answer.
export function AskSpec(ctx: Ctx) {
  const why = ctx.previousReason && ctx.previousReason !== "No spec was found" ? `${ctx.previousReason}. ` : "";
  const msg = why || ctx.variables.note ? `${why}${ctx.variables.note ?? ""} Where is the spec? Give its path, or tick none if there isn't one.`.trim() : undefined;
  ctx.form("spec", { message: msg, default: ctx.variables.userSpecPath ? { path: ctx.variables.userSpecPath, none: false } : undefined });
}

// Both sub-agents at once, each a fresh instance seeing only its parameters; the Spec one only with a spec.
export async function Reviews(ctx: Ctx) {
  const v = ctx.variables;
  const base = { repo: v.repo, diffCommand: v.diffCommand, commits: v.commitList };
  const keys = ["standards"];
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...base, standardsFiles: v.standardsList ?? [] } });
  const spec = v.specStatus === "found" ? await ctx.files.read("spec.md") : undefined;
  if (spec?.trim()) {
    keys.push("spec");
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...base, spec } });
  }
  v.pending = keys;
}

// Side by side, verbatim, unmerged and unranked; the summary counts per axis and names each axis' own worst.
export async function Aggregate(ctx: Ctx) {
  const v = ctx.variables;
  const read = async (axis: string) => {
    const text = (await ctx.shared.read(`reports/${axis}.md`))?.content;
    const meta = JSON.parse((await ctx.shared.read(`reports/${axis}.json`))?.content ?? "null");
    return text === undefined ? undefined : { text: text.trim(), count: Number(meta?.count ?? 0), worst: String(meta?.worst ?? "none") };
  };
  const std = await read("standards");
  const spec = await read("spec");
  const n = (c: number) => `${c} finding${c === 1 ? "" : "s"}`;
  const worst = (w: string) => w.replace(/^- /, "").replace(/\.$/, "");
  const commits = (Array.isArray(v.commitList) ? v.commitList : []).map((c: string) => `- ${c}`).join("\n");
  const summary = [
    std ? `Standards: ${n(std.count)}${std.count ? `, worst: ${worst(std.worst)}` : ""}.` : "Standards: no report.",
    spec ? `Spec: ${n(spec.count)}${spec.count ? `, worst: ${worst(spec.worst)}` : ""}.` : "Spec: skipped, no spec available.",
  ].join(" ");
  const body = [
    `# Code review`,
    `Diff: \`${v.diffCommand}\``,
    `Commits:\n\n${commits}`,
    `## Standards`,
    std?.text ?? "No report.",
    `## Spec`,
    spec?.text ?? "No spec available: the Spec review was skipped.",
    summary,
  ];
  await ctx.files.write("review.md", `${body.join("\n\n")}\n`);
}
