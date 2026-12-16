// CodeReview handlers: the two forms, the spawn of the two axes, and the report that puts them side by side.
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
  ctx.form("fixedPoint");
}

export function AskSpec(ctx: Ctx) {
  const base = "Where is the spec for these changes? Choose none if there is no spec.";
  // The engine gives a trigger's reason only to a state visited before (FRICTION in LOG.md):
  // FindSpec's trigger also keeps it in searchNote, cleared when the user names a new path.
  const reason = ctx.variables.searchNote ?? ctx.previousReason ?? "The spec search could not be completed.";
  ctx.form("spec", {
    message: `${reason} ${base}`,
    default: ctx.variables.specPath ? { decision: "path", path: ctx.variables.specPath } : undefined,
  });
}

export async function Review(ctx: Ctx) {
  const v = ctx.variables;
  const common = { repo: v.repo, diffCommand: v.diffCommand, commits: String(v.commits ?? "") };
  const keys = [`standards-r${ctx.visit}`];
  ctx.spawn(keys[0], {
    process: "StandardsReview",
    parameters: { ...common, standardsSources: String(v.standardsSources ?? "") },
  });
  if (v.hasSpec === true) {
    const spec = (await ctx.files.read("spec.md")) ?? "";
    keys.push(`spec-r${ctx.visit}`);
    ctx.spawn(keys[1], {
      process: "SpecReview",
      parameters: { ...common, spec, specSource: String(v.specSource ?? "") },
    });
  }
  ctx.variables.pending = keys;
}

type Summary = { findings?: number; worst?: string; failed?: boolean };
const axis = async (ctx: Ctx, name: string) => {
  const report = (await ctx.shared.read(`reviews/${name}.md`))?.content;
  const raw = (await ctx.shared.read(`reviews/${name}.json`))?.content;
  const summary: Summary = raw ? JSON.parse(raw) : {};
  return { report, summary };
};
const line = (label: string, s: Summary) =>
  s.failed ? `${label}: review failed` : `${label}: ${s.findings ?? 0} findings, worst: ${s.worst || "none"}`;

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const out: string[] = [];
  if (!v.tracker) out.push("> No issue tracker was provided: run `/setup-matt-pocock-skills` to set one up.", "");
  const standards = await axis(ctx, "standards");
  out.push("## Standards", "", (standards.report ?? "The Standards review published no report.").trim(), "");
  let specLine = "Spec: no spec available";
  if (v.hasSpec === true) {
    const spec = await axis(ctx, "spec");
    out.push("## Spec", "", (spec.report ?? "The Spec review published no report.").trim(), "");
    specLine = line("Spec", spec.summary);
  } else {
    out.push("## Spec", "", "no spec available: the Spec review was skipped.", "");
  }
  const summary = `Summary: ${line("Standards", standards.summary)}; ${specLine}`.replace(/\.*$/, "") + ".";
  out.push(summary, "");
  await ctx.files.write("review.md", out.join("\n"));
  ctx.variables.summary = summary;
}
