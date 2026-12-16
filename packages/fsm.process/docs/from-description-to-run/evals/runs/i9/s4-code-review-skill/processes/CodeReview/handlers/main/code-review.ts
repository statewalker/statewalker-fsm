// CodeReview handlers: the user's forms, the spawn of both axes, and the side-by-side report.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function AskTracker(ctx: Ctx) {
  const note = ctx.variables.trackerNote ? `${ctx.variables.trackerNote} ` : "";
  ctx.form("tracker", {
    message: `${note}The issue tracker should have been provided to you. Run /setup-matt-pocock-skills, then give the path of the tracker doc (decline if you cannot).`,
  });
}

export function AskFixedPoint(ctx: Ctx) {
  const note = ctx.variables.fixedPointNote ? `${ctx.variables.fixedPointNote} ` : "";
  ctx.form("fixedPoint", {
    message: `${note}Review the changes since which fixed point (a commit SHA, branch, tag, main, HEAD~5)?`,
  });
}

export function AskSpec(ctx: Ctx) {
  const note = ctx.variables.specNote ? `${ctx.variables.specNote} ` : "";
  const searched = ctx.variables.searched ? `Searched: ${ctx.variables.searched} ` : "";
  ctx.form("spec", {
    message: `${note}${searched}Where is the spec for this change? Give its path, or choose none if there is no spec.`,
    default: ctx.variables.specPath ? { decision: "path", path: ctx.variables.specPath } : undefined,
  });
}

export async function Review(ctx: Ctx) {
  const v = ctx.variables;
  const base = { repo: v.repo, diffCommand: v.diffCommand, commits: v.commits };
  const keys = [`standards-r${ctx.visit}`];
  ctx.spawn(keys[0], { process: "StandardsReview", parameters: { ...base, standards: v.standards } });
  const spec = v.specFound ? await ctx.files.read("spec.md") : undefined;
  if (spec && spec.trim()) {
    keys.push(`spec-r${ctx.visit}`);
    ctx.spawn(keys[1], { process: "SpecReview", parameters: { ...base, spec, specSource: v.specSource } });
  }
  ctx.variables.pending = keys;
}

type Meta = { findings?: number; worst?: string };
const meta = (s?: Shared): Meta => {
  try { return s ? JSON.parse(s.content) : {}; } catch { return {}; }
};

export async function Aggregate(ctx: Ctx) {
  const std = await ctx.shared.read("reviews/standards.md");
  const stdMeta = meta(await ctx.shared.read("reviews/standards.json"));
  const pending: string[] = ctx.variables.pending ?? [];
  const specRan = pending.some((k) => k.startsWith("spec-"));
  const spec = specRan ? await ctx.shared.read("reviews/spec.md") : undefined;
  const specMeta = specRan ? meta(await ctx.shared.read("reviews/spec.json")) : {};
  const axis = (name: string, m: Meta) =>
    `${name}: ${m.findings ?? 0} findings${m.findings ? `, worst: ${m.worst}` : ""}`;
  const summary = specRan
    ? `${axis("Standards", stdMeta)}; ${axis("Spec", specMeta)}`
    : `${axis("Standards", stdMeta)}; Spec: skipped, no spec available`;
  const text = [
    "# Code review",
    "",
    `Diff: \`${ctx.variables.diffCommand}\``,
    "",
    "## Standards",
    "",
    (std?.content ?? "").trim(),
    "",
    "## Spec",
    "",
    specRan ? (spec?.content ?? "").trim() : "no spec available (the user said there is none): the Spec sub-agent was skipped.",
    "",
    "---",
    "",
    summary,
    "",
  ].join("\n");
  await ctx.files.write("review.md", text);
  ctx.variables.summary = summary;
}
