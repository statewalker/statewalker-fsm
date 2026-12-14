// CodeReview handlers: forms for the person's steps, the spawn of the two reviews, the report.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const SETUP_NOTICE =
  "> No issue tracker was provided, so issue references were not fetched. Run `/setup-matt-pocock-skills` to set one up.";

export function AskFixedPoint(ctx: Ctx) {
  const ask = "Review the changes since which fixed point (a commit SHA, branch, tag, main, HEAD~5…)?";
  ctx.form("fixedPoint", { message: ctx.previousReason ? `${ctx.previousReason}\n\n${ask}` : ask });
}

export function AskSpec(ctx: Ctx) {
  const ask = "No spec was found for this change. Give its path in the repository, or say there is none.";
  ctx.form("spec", { message: ctx.previousReason ? `${ctx.previousReason}\n\n${ask}` : ask });
}

// Both reviews start at once, each a child process (its agent has a fresh context).
// No spec: only the Standards review runs.
export async function Review(ctx: Ctx) {
  const { repo, diffCommand, commits, standards } = ctx.variables;
  const common = { repo, diffCommand, commits };
  const keys = ["standards"];
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...common, standards: standards ?? "" } });
  const spec = (await ctx.files.exists("spec.md")) ? await ctx.files.read("spec.md") : undefined;
  if (spec !== undefined) {
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...common, spec } });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
}

type Axis = { findingCount: number; worst: string };

// Light cleaning only: a child's own headings sit under the axis heading (## → ####).
const demote = (text: string) => text.trim().replace(/^(#{1,4}) /gm, "##$1 ");
const clause = (text: string) => text.trim().replace(/[.\s]+$/, "");

async function axis(ctx: Ctx, key: string): Promise<{ text: string; meta?: Axis }> {
  const text = (await ctx.shared.read(`reviews/${key}.md`))?.content ?? "";
  const raw = (await ctx.shared.read(`reviews/${key}.json`))?.content;
  return { text, meta: raw ? (JSON.parse(raw) as Axis) : undefined };
}

// The two reports side by side, never merged or reranked, then one summary line per axis.
export async function Aggregate(ctx: Ctx) {
  const pending: string[] = ctx.variables.pending ?? [];
  const standards = await axis(ctx, "standards");
  const spec = pending.includes("spec") ? await axis(ctx, "spec") : undefined;
  const lines: string[] = ["# Code review", ""];
  if (!ctx.variables.tracker) lines.push(SETUP_NOTICE, "");
  lines.push("## Standards", "", demote(standards.text), "");
  lines.push("## Spec", "", spec ? demote(spec.text) : "No spec available: the Spec review was skipped.", "");
  const part = (name: string, a?: { meta?: Axis }) =>
    a?.meta
      ? `${name}: ${a.meta.findingCount} finding(s), worst: ${clause(a.meta.worst)}`
      : `${name}: skipped (no spec available)`;
  const summary = `${part("Standards", standards)}; ${part("Spec", spec)}.`;
  lines.push(`**Summary:** ${summary}`, "");
  await ctx.files.write("report.md", lines.join("\n"));
  ctx.variables.summary = summary;
}
