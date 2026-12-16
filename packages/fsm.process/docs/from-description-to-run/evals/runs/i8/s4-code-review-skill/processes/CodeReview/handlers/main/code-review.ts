// CodeReview's handlers: the three forms, the parallel start of both review sub-agents, and the
// aggregation of their reports (side by side, never merged or reranked).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskSpec(ctx: Ctx) {
  const note = ctx.variables.askNote || ctx.variables.specNote;
  ctx.form("spec", {
    message: `${note ? `${note} ` : ""}I found no spec for this change. Where is it? Give a path, or say there isn't one.`,
    default: ctx.variables.specPath ? { decision: "path", path: ctx.variables.specPath } : undefined,
  });
}

// Both sub-agents start together; the Spec one only when there is a spec.
export async function Review(ctx: Ctx) {
  const { repo, diffCommand, commits, standardsFiles, specSource } = ctx.variables;
  const base = { repo, diffCommand, commits };
  const pending = [`standards-r${ctx.visit}`];
  ctx.spawn(pending[0], { process: "StandardsReview", parameters: { ...base, standardsFiles } });
  const spec = specSource && specSource !== "none" ? await ctx.files.read("spec.md") : undefined;
  if (spec) {
    pending.push(`spec-r${ctx.visit}`);
    ctx.spawn(pending[1], { process: "SpecReview", parameters: { ...base, spec } });
  }
  ctx.variables.pending = pending;
}

type Counts = { findings?: number; worst?: string };
async function axis(ctx: Ctx, name: string) {
  const report = (await ctx.shared.read(`reports/${name}.md`))?.content?.trim();
  const json = (await ctx.shared.read(`reports/${name}.json`))?.content;
  const counts: Counts = json ? JSON.parse(json) : {};
  return { report, counts };
}
const one = (label: string, c: Counts) => {
  const n = c.findings ?? 0;
  const worst = c.worst && c.worst !== "none" ? `, worst: ${c.worst}` : "";
  return `${label}: ${n} finding${n === 1 ? "" : "s"}${worst}`;
};

export async function Aggregate(ctx: Ctx) {
  const pending: string[] = ctx.variables.pending ?? [];
  const standards = await axis(ctx, "standards");
  const hasSpec = pending.some((k) => k.startsWith("spec-"));
  const spec = hasSpec ? await axis(ctx, "spec") : undefined;
  const parts = [
    "## Standards",
    "",
    standards.report ?? "The Standards sub-agent returned no report.",
    "",
    "## Spec",
    "",
    spec ? (spec.report ?? "The Spec sub-agent returned no report.") : "no spec available",
    "",
    `Summary: ${one("Standards", standards.counts)}; ${spec ? one("Spec", spec.counts) : "Spec: skipped (no spec available)"}.`,
    "",
  ];
  await ctx.files.write("review.md", parts.join("\n"));
}
