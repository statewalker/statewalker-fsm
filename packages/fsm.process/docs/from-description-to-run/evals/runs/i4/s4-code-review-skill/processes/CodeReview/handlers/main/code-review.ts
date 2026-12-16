// CodeReview handlers: the forms, the parallel start of the two reviews, and the side-by-side report.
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

const NOTICE = "Notice: no issue tracker was provided to this review. Run `/setup-matt-pocock-skills` to set one up.";

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskSpec(ctx: Ctx) {
  const why = ctx.previousReason ? `${ctx.previousReason} ` : "";
  const request = ctx.variables.specRequest as { path?: string } | undefined;
  ctx.form("spec", {
    message: `${why}Where is the spec? Give its path in the repository, or choose "none" if there isn't one.`,
    default: request?.path ? { decision: "path", path: request.path } : undefined,
  });
}

export async function Reviews(ctx: Ctx) {
  const pin = ctx.variables.pin as { diffCommand: string; commits: string };
  const common = { repo: ctx.variables.repo, diffCommand: pin.diffCommand, commits: pin.commits };
  const sources = ((ctx.variables.standardsSources as string[] | undefined) ?? []).join("\n");
  const keys = ["standards"];
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...common, standardsSources: sources } });
  const spec = ctx.variables.spec as { source?: string } | undefined;
  const specText = spec && spec.source !== "none" ? await ctx.files.read("spec.md") : undefined;
  if (specText) {
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...common, specText, specSource: spec?.source ?? "unknown" } });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
}

type Result = { count: number; worst: string };
const result = async (ctx: Ctx, axis: string) => {
  const md = (await ctx.shared.read(`reviews/${axis}.md`))?.content;
  const json = (await ctx.shared.read(`reviews/${axis}.json`))?.content;
  return md !== undefined && json ? { md: md.trim(), ...(JSON.parse(json) as Result) } : undefined;
};

export async function Aggregate(ctx: Ctx) {
  const standards = await result(ctx, "standards");
  const spec = await result(ctx, "spec");
  const lines: string[] = [];
  if (!ctx.variables.tracker) lines.push(NOTICE, "");
  lines.push("## Standards", "", standards?.md ?? "The Standards review returned nothing.", "");
  lines.push("## Spec", "", spec?.md ?? "No spec available: the Spec review was skipped.", "");
  const axis = (name: string, r?: Result) =>
    r ? `${name}: ${r.count} finding${r.count === 1 ? "" : "s"} (worst: ${r.worst})` : `${name}: no spec available`;
  const summary = `Summary: ${axis("Standards", standards)}; ${axis("Spec", spec)}.`;
  lines.push(summary, "");
  await ctx.files.write("report.md", lines.join("\n"));
  ctx.variables.summary = summary;
}
