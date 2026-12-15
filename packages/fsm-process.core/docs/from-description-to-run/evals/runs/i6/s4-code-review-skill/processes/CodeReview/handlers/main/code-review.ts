// CodeReview's handlers: the forms, the two reviews started at once, and the aggregation.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Tracker(ctx: Ctx) {
  if (!ctx.variables.tracker) {
    ctx.form("tracker", {
      message:
        "The issue tracker was not provided. Run /setup-matt-pocock-skills to set it up, then say where issues live and how to fetch one (or decline to stop).",
    });
  }
}

export function FixedPoint(ctx: Ctx) {
  if (!ctx.variables.fixedPoint) ctx.form("fixedPoint");
}

export function AskSpec(ctx: Ctx) {
  const why = ctx.previousReason ?? ctx.variables.specMissReason;
  ctx.form("askSpec", {
    message: `No spec was found for this change${why ? ` (${why})` : ""}. Where is the spec? Answer "none" if there isn't one.`,
    default: ctx.variables.specAnswer,
  });
}

export function RunReviews(ctx: Ctx) {
  const { repo, diffCommand, commits, standardsSources, spec } = ctx.variables;
  const common = { repo, diffCommand, commits };
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...common, standardsSources } });
  const keys = ["standards"];
  if (spec) {
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...common, spec } });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
}

type Axis = { findings?: number; worst?: string };
async function axis(ctx: Ctx, key: string): Promise<{ text?: string; meta: Axis }> {
  const text = (await ctx.shared.read(`reports/${key}.md`))?.content;
  const raw = (await ctx.shared.read(`reports/${key}.json`))?.content;
  return { text, meta: raw ? (JSON.parse(raw) as Axis) : {} };
}
const line = (name: string, a: Axis) =>
  `${name}: ${a.findings ?? 0} finding${a.findings === 1 ? "" : "s"}${a.worst && a.worst !== "none" ? `, worst: ${a.worst.trim().replace(/\.+$/, "")}` : ""}`;

// Verbatim, unmerged, unranked: each axis keeps its own report and its own worst finding.
export async function Aggregate(ctx: Ctx) {
  const standards = await axis(ctx, "standards");
  const ran = ((ctx.variables.pending as string[] | undefined) ?? []).includes("spec");
  const spec = ran ? await axis(ctx, "spec") : undefined;
  const summary = `Summary: ${line("Standards", standards.meta)}. ${spec ? line("Spec", spec.meta) : "Spec: skipped, no spec available"}.`;
  const body = [
    "## Standards", "", (standards.text ?? "").trim(), "",
    "## Spec", "", spec ? (spec.text ?? "").trim() : "No spec available: the Spec review was skipped.", "",
    summary, "",
  ].join("\n");
  await ctx.files.write("review.md", body);
  ctx.variables.summary = summary;
}
