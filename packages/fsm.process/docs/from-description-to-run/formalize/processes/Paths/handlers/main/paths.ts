// Paths's handlers: the parent's files in as a map, the written files out as one shared JSON file.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  enteredReason?: string;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};
// Read first: an existing shared file is overwritten only with its current version.
async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Prepare(ctx: Ctx) {
  await ctx.files.write("context.json", `${JSON.stringify(ctx.variables.context ?? {}, null, 2)}\n`); // where the spawning state stands
  const files: Record<string, string> = ctx.variables.files ?? {};
  for (const [p, t] of Object.entries(files)) await ctx.files.write(p, String(t));
  ctx.variables.given = Object.keys(files);
}
export async function Publish(ctx: Ctx) {
  const files: Record<string, string> = {};
  for (const p of Array.isArray(ctx.variables.written) ? ctx.variables.written : []) {
    const t = await ctx.files.read(String(p));
    if (t !== undefined) files[String(p)] = t;
  }
  await share(ctx, "build/paths.json", JSON.stringify({ round: ctx.variables.round, files }));
  ctx.variables.published = "build/paths.json@" + ctx.variables.round;
}
export async function Stopped(ctx: Ctx) {
  const reason = ctx.enteredReason ?? ctx.previousReason ?? "the check failed three times";
  await share(ctx, "failures/paths.md", reason);
  ctx.variables.stopped = reason;
}

// The paths' check reads files at computed paths, so a handler gathers the problems the trigger judges.
export async function CheckPaths(ctx: Ctx) {
  const parse = (t: string | undefined): any => {
    try {
      return t?.trim() ? JSON.parse(t) : undefined;
    } catch {
      return undefined;
    }
  };
  const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
  const problems: string[] = [];
  const model = parse(await ctx.files.read("model/model.json")) ?? {};
  const index = parse(await ctx.files.read("model/paths.json"));
  const written = list(ctx.variables.written).map(String);
  if (!index || !Array.isArray(index.paths)) problems.push("model/paths.json is not { paths: [{ file, expect, covers }] }");
  const paths = list(index?.paths);
  const covers = new Set<string>();
  for (const p of paths) {
    const file = String(p?.file ?? "");
    if (!/^out\/paths\/[^/]+\.json$/.test(file)) { problems.push(`path file "${file}" is not out/paths/<name>.json`); continue; }
    if (!written.includes(file)) problems.push(`${file} is not in written`);
    const body = parse(await ctx.files.read(file));
    if (!body) { problems.push(`${file} is missing or not JSON`); continue; }
    if (!body.process) problems.push(`${file} names no process`);
    if (String(body.expect) !== String(p?.expect)) problems.push(`${file} expects "${body.expect}" but model/paths.json says "${p?.expect}"`);
    covers.add(String(p?.expect));
    for (const c of list(p?.covers)) covers.add(String(c));
  }
  for (const e of list(model?.states?.ends)) if (!covers.has(String(e?.name))) problems.push(`no path ends on ${e?.name}`);
  // Every loop: twice and exit; its bound only when it has one (a loop through a person may have none); a loop
  // through a person (a person's state in it with a way out of it) also the repeat: the same question twice, the
  // work back unchanged, the visits pinned and the reviewer's next form checked.
  const states = list(model?.states?.states);
  const throughPerson = (l: any) => {
    const inLoop = [String(l?.from), String(l?.back)];
    return states.some((s) => inLoop.includes(String(s?.id)) && s?.kind === "person" && list(s?.next).some((n) => !inLoop.includes(String(n?.to))));
  };
  for (const l of list(model?.states?.loops)) {
    const id = String(l?.item ?? `${l?.from}-${l?.back}`);
    const bounded = l?.bound !== null && l?.bound !== undefined;
    const hows = ["twice", ...(bounded ? ["bound"] : []), "exit", ...(throughPerson(l) ? ["repeat"] : [])];
    for (const how of hows) if (!covers.has(`loop:${id}:${how}`)) problems.push(`no path covers loop:${id}:${how}`);
    if (!bounded && covers.has(`loop:${id}:bound`)) problems.push(`loop ${id} has no bound: drop the loop:${id}:bound cover and its path`);
  }
  for (const s of list(model?.states?.states)) if (s?.kind === "person" && !covers.has(`decline:${s.id}`)) problems.push(`no path covers decline:${s.id}`);
  // The stand-ins' rows: every agent state of the charts (but a coded stand-in of the residue) has rows, each with
  // outputs; a library with agent states has a real-* path.
  const coded = new Set(list(parse(await ctx.files.read("out/logs/residue.json"))?.states).filter((r) => r?.kind === "standin").map((r) => `${r?.process}/${r?.state}`));
  let agents = 0;
  for (const name of [...new Set(written.map((w) => /^out\/processes\/([^/]+)\//.exec(w)?.[1]).filter(Boolean)), ...list(ctx.variables.given).map((g) => /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(String(g))?.[1]).filter(Boolean)].map(String)) {
    const chart = parse(await ctx.files.read(`out/processes/${name}/process.fsm.json`));
    if (!chart) continue;
    const leaves: string[] = [];
    const walk = (st: any, top: boolean) => {
      const kids = list(st?.states);
      if (!top && !kids.length && st?.agent && !coded.has(`${name}/${st.key}`)) leaves.push(String(st.key));
      kids.forEach((k) => walk(k, false));
    };
    walk(chart, true);
    agents += leaves.length;
    if (!leaves.length) continue;
    const file = `out/processes/${name}/scripted/standins.json`;
    const rows = parse(await ctx.files.read(file));
    if (!rows || typeof rows !== "object") { problems.push(`${file} is missing or not JSON: rows for ${leaves.join(", ")}`); continue; }
    if (!written.includes(file)) problems.push(`${file} is not in written`);
    for (const st of leaves) {
      const own = list(rows[st]);
      if (!own.length) problems.push(`${file} has no rows for ${st}`);
      for (const [i, r] of own.entries()) if (!r?.fail && (typeof r?.outputs !== "object" || r.outputs === null)) problems.push(`${file}: ${st}[${i}] has no outputs (or fail)`);
    }
  }
  if (agents && !paths.some((p) => /^out\/paths\/real-[^/]+\.json$/.test(String(p?.file)))) problems.push("the library has agent states but no real-* path: write one, run only with the real agent");
  ctx.variables.pathProblems = problems;
}
