type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<{ content: string; version: string } | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};
const parsed = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const issues: { ref: string }[] = v.issues ?? [];
  const position: number = v.position ?? 0;
  const held = parsed(v.held) ?? null;
  const stopped = v.stoppedAt ?? null;
  const rest = held && v.kind === "issue" ? issues.slice(position + 1) : stopped && v.kind !== "version" ? issues.slice(position) : [];
  const rows = v.rows ?? [];
  const filed = [...rows.flatMap((r: any) => r.filed ?? []), ...(held ? (parsed(held.filed) ?? []) : []), ...(parsed(parsed(v.release)?.filed) ?? [])];
  const result = {
    key: v.key, repo: v.repo, round: v.round, branch: v.branch, rows,
    held: held && { ref: held.ref, pr: held.pr, steps: held.steps, filed: parsed(held.filed) ?? [] },
    release: parsed(v.release) ?? null, stopped, rest: rest.map((i) => i.ref), filed,
  };
  const path = `lanes/${v.key}.json`, text = JSON.stringify(result, null, 2);
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.result = result;
}
