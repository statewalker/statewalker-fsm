// CodeReview's handlers: the user's forms, the two sub-agents started at once, and the side-by-side report.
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

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function AskSpec(ctx: Ctx) {
  // An unusable answer: the trigger's note; back from a search that found nothing at the named place: its reason.
  const why = ctx.variables.note || (ctx.visit > 1 ? ctx.previousReason : undefined);
  ctx.form("spec", {
    message: why ? `${why} Where is the spec? Give a path, or tick 'There is no spec'.` : undefined,
    default: ctx.variables.specHint ? { specPath: ctx.variables.specHint, noSpec: false } : undefined,
  });
}

export async function Review(ctx: Ctx) {
  const v = ctx.variables;
  const common = { repo: v.repo, diffCommand: v.diffCommand, commitList: String(v.commitList ?? "") };
  const spec = (await ctx.files.read("spec.md")) ?? "";
  const withSpec = v.specKind !== "none" && spec.trim() !== "";
  const keys = ["standards"];
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...common, standardsFiles: String(v.standardsList ?? "") } });
  if (withSpec) {
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...common, spec, specSource: `${v.specKind} ${v.specRef ?? ""}`.trim() } });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
  ctx.variables.specSkipped = !withSpec;
}

const summaryOf = async (ctx: Ctx, axis: string) => {
  const j = await ctx.shared.read(`reports/${axis}.json`);
  const data = j ? (JSON.parse(j.content) as { findings: number; worst: string }) : { findings: 0, worst: "none" };
  const worst = String(data.worst ?? "none").trim().replace(/\.$/, "");
  return `${data.findings} finding${data.findings === 1 ? "" : "s"} (worst: ${worst || "none"})`;
};

export async function Aggregate(ctx: Ctx) {
  const standards = (await ctx.shared.read("reports/standards.md"))?.content ?? "";
  const skipped = ctx.variables.specSkipped === true;
  const spec = skipped ? "" : ((await ctx.shared.read("reports/spec.md"))?.content ?? "");
  const why = ctx.variables.specStatus === "declined" ? "the user declined to say where the spec is" : "the user says there is none";
  const summary = `Summary: Standards: ${await summaryOf(ctx, "standards")}; Spec: ${
    skipped ? "skipped, no spec available" : await summaryOf(ctx, "spec")
  }.`;
  const text = [
    "## Standards", "", standards.trim(), "",
    "## Spec", "", skipped ? `no spec available (${why}): the Spec sub-agent was skipped.` : spec.trim(), "",
    summary, "",
  ].join("\n");
  await ctx.files.write("review.md", text);
  ctx.variables.summaryLine = summary;
  ctx.variables.aggregated = `review.md@${ctx.visit}`;
}
