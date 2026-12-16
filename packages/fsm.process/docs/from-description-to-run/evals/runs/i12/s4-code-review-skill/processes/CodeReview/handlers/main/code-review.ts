// CodeReview's handlers: the user's forms, the two reviews spawned at once, and the report
// assembled verbatim from the reviews' shared results (no reranking across axes).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  show(key: string, content: string): void;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskTracker(ctx: Ctx) {
  ctx.show("notice", "The issue tracker was not provided: run /setup-matt-pocock-skills.");
  ctx.form("tracker");
}

export function AskSpec(ctx: Ctx) {
  const { specNote, userSpecPath } = ctx.variables;
  const message = specNote
    ? specNote
    : ctx.previousReason
      ? `${ctx.previousReason}. Where is the spec? Choose none if there isn't one.`
      : undefined;
  ctx.form("spec", { message, default: userSpecPath ? { decision: "path", path: userSpecPath } : undefined });
}

export async function Reviews(ctx: Ctx) {
  const v = ctx.variables;
  const base = { repo: v.repo, diffCommand: String(v.diffCommand), commits: String(v.commitLog ?? "") };
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...base, standardsSources: v.standardsList ?? [] } });
  const keys = ["standards"];
  if (v.specStatus === "found") {
    const spec = (await ctx.files.read("spec.md")) ?? "";
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...base, spec, specSource: String(v.specFrom ?? v.specSource) } });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
}

export async function Aggregate(ctx: Ctx) {
  const v = ctx.variables;
  const read = async (axis: string) => {
    const md = await ctx.shared.read(`reports/${axis}.md`);
    const meta = await ctx.shared.read(`reports/${axis}.json`);
    return { text: (md?.content ?? "").trim(), meta: meta ? JSON.parse(meta.content) : { findings: 0, worst: "none" } };
  };
  const std = await read("standards");
  const spec = (v.pending ?? []).includes("spec") ? await read("spec") : undefined;
  const why = v.specStatus === "declined" ? "the user declined to say where the spec is" : "the user said there is none";
  const specLine = spec
    ? `Spec: ${spec.meta.findings} findings (worst: ${spec.meta.worst})`
    : "Spec: skipped, no spec available";
  const text = [
    `# Code review: ${v.diffCommand}`, "",
    "## Standards", "", std.text, "",
    "## Spec", "", spec ? spec.text : `No spec available: ${why}, so the Spec review was skipped.`, "",
    `Summary: Standards: ${std.meta.findings} findings (worst: ${std.meta.worst}). ${specLine}.`, "",
  ].join("\n");
  await ctx.files.write("review.md", text);
}
