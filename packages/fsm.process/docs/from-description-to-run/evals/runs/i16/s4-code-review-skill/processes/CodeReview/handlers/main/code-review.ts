// CodeReview's handlers: people's steps open their forms; Reviews spawns the two axes; Aggregate writes review.md.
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

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint", { message: ctx.variables.note || undefined });
}

// Re-asked after a path the search could not use: the message names that path.
export function AskSpec(ctx: Ctx) {
  const tried = ctx.variables.specAnswer;
  const message = ctx.variables.note
    ? ctx.variables.note
    : tried
      ? `No spec found at ${tried}. Where is the spec? Choose none if there isn't one.`
      : undefined;
  ctx.form("spec", { message, default: tried ? { decision: "path", path: tried } : undefined });
}

// Both axes at once, each a child with a fresh context; the Spec axis only with a spec.
export async function Reviews(ctx: Ctx) {
  const v = ctx.variables;
  const pin = v.pin ?? {};
  const base = {
    repo: v.repo,
    fixedPoint: v.fixedPoint,
    baseSha: pin.sha,
    diffCommand: `git -C ${v.repo} diff ${v.fixedPoint}...HEAD`,
    commits: pin.commits,
  };
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...base, standardsFiles: v.standardsList ?? [] } });
  const pending = ["standards"];
  if (v.specStatus === "found") {
    const specText = (await ctx.files.read("spec.md")) ?? "";
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...base, specText, specFrom: v.specFrom ?? "" } });
    pending.push("spec");
  }
  v.pending = pending;
}

const readJson = (s?: Shared) => {
  try {
    return s ? JSON.parse(s.content) : undefined;
  } catch {
    return undefined;
  }
};

// The two reports verbatim under their headings, never merged or reranked; one summary line, per axis.
export async function Aggregate(ctx: Ctx) {
  const v = ctx.variables;
  const std = await ctx.shared.read("reviews/standards.md");
  const stdMeta = readJson(await ctx.shared.read("reviews/standards.json")) ?? {};
  const hasSpec = (v.pending ?? []).includes("spec");
  const spec = hasSpec ? await ctx.shared.read("reviews/spec.md") : undefined;
  const specMeta = hasSpec ? readJson(await ctx.shared.read("reviews/spec.json")) ?? {} : {};
  const why = v.specStatus === "declined" ? "the user declined to say where the spec is" : "the user said there is no spec";
  const sha = String(v.pin?.sha ?? "").slice(0, 7);
  const worst = (w: unknown) => String(w ?? "").trim().replace(/[.\s]+$/, ""); // embedded in one sentence: no final period
  const axis = (name: string, m: any) => `${name} ${Number(m.findingCount ?? 0)} finding(s)${worst(m.worst) && worst(m.worst) !== "none" ? `, worst: ${worst(m.worst)}` : ""}`;
  const summary = hasSpec
    ? `Summary: ${axis("Standards", stdMeta)}; ${axis("Spec", specMeta)}.`
    : `Summary: ${axis("Standards", stdMeta)}; Spec skipped: no spec available.`;
  const text = [
    `# Code review since ${v.fixedPoint} (${sha})`,
    "",
    "## Standards",
    "",
    (std?.content ?? "").trim(),
    "",
    "## Spec",
    "",
    hasSpec ? `Spec: ${v.specFrom}\n\n${(spec?.content ?? "").trim()}` : `No spec available: the Spec review was skipped (${why}).`,
    "",
    summary,
    "",
  ].join("\n");
  await ctx.files.write("review.md", text);
}
