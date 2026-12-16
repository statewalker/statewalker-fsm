// CodeReview's handlers: the user's forms, the fan-out to the two reviewers and the aggregate.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const FOUND = ["issue", "path", "file", "asked"];

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function AskSpec(ctx: Ctx) {
  const note = ctx.variables.note || ctx.previousReason;
  const ask = "Where is the spec? Give its path, or choose none if there is none.";
  ctx.form("spec", { message: note ? `${note} ${ask}` : undefined, default: ctx.variables.specHint ? { decision: "path", path: ctx.variables.specHint } : undefined });
}

// Both reviewers start together, each a fresh agent; the Spec reviewer only when a spec was found.
export async function Review(ctx: Ctx) {
  const v = ctx.variables;
  const base = { repo: v.repo, diffCommand: v.diffCommand, commitLog: v.commitList };
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...base, standardsFiles: v.standardsList ?? [] } });
  const keys = ["standards"];
  if (FOUND.includes(String(v.specSource ?? "").toLowerCase())) {
    const spec = (await ctx.files.read("spec.md")) ?? "";
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...base, spec, specRef: String(v.specRef ?? "") } });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
}

async function axis(ctx: Ctx, name: string) {
  const report = (await ctx.shared.read(`reports/${name}.md`))?.content?.trim() ?? "";
  const meta = JSON.parse((await ctx.shared.read(`reports/${name}.json`))?.content ?? "{}");
  return { report, count: Number(meta.count ?? 0), worst: String(meta.worst ?? "none") };
}

// The two reports as they are, under their own headings; no merging, no ranking across axes.
export async function Aggregate(ctx: Ctx) {
  const pending: string[] = ctx.variables.pending ?? [];
  const std = await axis(ctx, "standards");
  const spec = pending.includes("spec") ? await axis(ctx, "spec") : undefined;
  const line = (n: string, a: { count: number; worst: string }) =>
    `${n}: ${a.count} finding${a.count === 1 ? "" : "s"}${a.count ? ` (worst: ${a.worst})` : ""}`;
  const text = [
    "# Code review", "",
    "## Standards", "", std.report, "",
    "## Spec", "", spec ? spec.report : "no spec available", "",
    `Summary: ${line("Standards", std)}; ${spec ? line("Spec", spec) : "Spec: no spec available"}`, "",
  ].join("\n");
  await ctx.files.write("review.md", text);
}
