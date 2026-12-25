import { slug, type LaneResult } from "../../lib/waiting.ts";

type Ctx = {
  variables: Record<string, any>; visit: number;
  shared: { read(p: string): Promise<{ content: string; version: string } | undefined> };
  form(id: string, o?: { message?: string }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Lanes(ctx: Ctx) {
  const { lanes = [], branch, docs, origin, resume = [] } = ctx.variables;
  const round = ctx.visit;
  const work: { repo: string; branch: string; issues: unknown[] }[] =
    round === 1
      ? lanes.map((l: any) => ({ repo: l.repo, branch, issues: l.issues }))
      : resume.map((r: any) => ({
          repo: r.repo,
          branch: r.branch,
          issues: r.issues.map((ref: string) => lanes.flatMap((l: any) => l.issues).find((i: any) => i.ref === ref) ?? { ref }),
        }));
  const pending = work.map((w) => ({ key: `lane-${slug(w.repo)}-r${round}`, repo: w.repo }));
  work.forEach((w, i) =>
    ctx.spawn(pending[i].key, {
      process: "Lane",
      parameters: { key: pending[i].key, repo: w.repo, issues: w.issues, branch: w.branch, docs, origin, round },
    }),
  );
  ctx.variables.pending = pending;
  ctx.variables.round = round;
}

export async function Sort(ctx: Ctx) {
  const pending: { key: string }[] = ctx.variables.pending ?? [];
  const keys = pending.map((p) => p.key);
  const earlier: LaneResult[] = (ctx.variables.results ?? []).filter((r: LaneResult) => !keys.includes(r.key));
  const now: LaneResult[] = [];
  for (const k of keys) {
    const s = await ctx.shared.read(`lanes/${k}.json`);
    if (s) now.push(JSON.parse(s.content));
  }
  ctx.variables.results = [...earlier, ...now];
}

export function AskBranch(ctx: Ctx) {
  const blocked: { repo: string; branch: string; rest: string[] }[] = ctx.variables.blocked ?? [];
  const lines = blocked.map((b) => `- ${b.repo}: branch ${b.branch} is blocked by an open pull request; left: ${b.rest.join(", ")}`);
  const note = ctx.variables.note ? `\n\n${ctx.variables.note}` : "";
  ctx.form("branches", {
    message: `These lanes stopped on an open pull request:\n${lines.join("\n")}\n\nGive another branch name for each, one line as owner/repo=branch.${note}`,
  });
}
