// CodeReview's handlers: the three forms, the spawn of the two axes, and the aggregation.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const withNote = (base: string, note?: string) => (note ? `${note}\n\n${base}` : base);

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint", {
    message: withNote("Review the changes since which fixed point (a commit SHA, branch, tag, main, HEAD~5)?", ctx.variables.note),
  });
}

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function AskSpec(ctx: Ctx) {
  const tried = ctx.variables.specPath ? `The path ${ctx.variables.specPath} held no spec. ` : "";
  ctx.form("spec", {
    message: withNote(
      `${tried}I found no spec (no issue reference in the commits, no path given, nothing under docs/, specs/ or .scratch/ matching the branch). Where is the spec? Choose none if there isn't one: the Spec review is then skipped.`,
      ctx.variables.note,
    ),
  });
}

export async function Reviews(ctx: Ctx) {
  const v = ctx.variables;
  const common = { repo: v.repo, fixedPoint: v.fixedPoint, diffCommand: String(v.diffCommand), commitList: String(v.commitList) };
  ctx.spawn("standards", {
    process: "StandardsReview",
    parameters: { ...common, standardsFiles: String(v.standardsFiles ?? "none") },
  });
  const keys = ["standards"];
  const source = String(v.specSource ?? "none").replace(/["'`\s]/g, "").toLowerCase();
  const specText = source !== "none" ? await ctx.files.read("spec.md") : undefined;
  if (specText && specText.trim()) {
    ctx.spawn("spec", {
      process: "SpecReview",
      parameters: { ...common, specText, specRef: String(v.specRef ?? source) },
    });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
}

export async function Aggregate(ctx: Ctx) {
  const read = async (p: string) => (await ctx.shared.read(p))?.content;
  const meta = async (p: string) => {
    const t = await read(p);
    return t ? (JSON.parse(t) as { count: number; worst: string }) : undefined;
  };
  const standards = (await read("reports/standards.md")) ?? "";
  const sMeta = await meta("reports/standards.json");
  const spec = await read("reports/spec.md");
  const pMeta = await meta("reports/spec.json");
  const worst = (w?: string) => (w && w.toLowerCase() !== "none" ? w : "none");
  const summary =
    `Summary: Standards: ${sMeta?.count ?? 0} findings (worst: ${worst(sMeta?.worst)}). ` +
    (spec !== undefined
      ? `Spec: ${pMeta?.count ?? 0} findings (worst: ${worst(pMeta?.worst)}).`
      : "Spec: skipped, no spec available.");
  const text = [
    `# Code review since ${ctx.variables.fixedPoint}`,
    "",
    "## Standards",
    "",
    standards.trim(),
    "",
    "## Spec",
    "",
    spec !== undefined ? spec.trim() : "No spec available: the Spec review was skipped.",
    "",
    summary,
    "",
  ].join("\n");
  await ctx.files.write("review.md", text);
  ctx.variables.summary = summary;
}
