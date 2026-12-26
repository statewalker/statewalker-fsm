// Code's handlers: the parent's files in as a map, the written files out as one shared JSON file.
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
  if (ctx.variables.previous) await ctx.files.write("previous.json", `${JSON.stringify(ctx.variables.previous, null, 2)}\n`); // a later round: the last result and why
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
  await share(ctx, "build/code.json", JSON.stringify({ round: ctx.variables.round, files }));
  ctx.variables.published = "build/code.json@" + ctx.variables.round;
}
export async function Stopped(ctx: Ctx) {
  const reason = ctx.enteredReason ?? ctx.previousReason ?? "the check failed three times";
  await share(ctx, "failures/code.md", reason);
  ctx.variables.stopped = reason;
}

// A coded stand-in's data (scripted/*.json) is built from the fixtures, never invented (fz2/s3, fz3/s3: Code made up a
// tracker the fixtures did not hold). Every string naming a fixture ("$FIXTURES/…", "fixtures/…") must name a file or
// folder the fixtures hold; data with no fixtures at all is refused too.
export async function CheckCode(ctx: Ctx) {
  const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
  const fixtures = list(ctx.variables.given).map(String).filter((p) => p.startsWith("out/fixtures/")).map((p) => p.slice("out/fixtures/".length));
  const holds = (rel: string) => fixtures.some((f) => f === rel || f.startsWith(`${rel.replace(/\/$/, "")}/`));
  const problems: string[] = [];
  for (const file of list(ctx.variables.written).map(String).filter((p) => /^out\/processes\/[^/]+\/scripted\/[^/]+\.json$/.test(p) && !p.endsWith("/standins.json"))) {
    if (!fixtures.length) { problems.push(`${file}: no out/fixtures/ to build it from: a coded stand-in's data comes from the fixtures the paths' stage wrote`); continue; }
    let data: unknown;
    try { data = JSON.parse((await ctx.files.read(file)) ?? ""); } catch { problems.push(`${file} is not JSON`); continue; }
    const seen = new Set<string>();
    const walk = (v: unknown) => {
      if (typeof v === "string") {
        const m = /^(?:\$FIXTURES\/|(?:out\/)?fixtures\/)(.+)$/.exec(v);
        if (m && !holds(m[1]) && !seen.has(m[1])) { seen.add(m[1]); problems.push(`${file} names ${v}, which out/fixtures/ does not hold`); }
      } else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(data);
  }
  if (ctx.variables.style === "code") problems.push(...(await formTriggerProblems(ctx)));
  ctx.variables.fixtureProblems = problems;
}

// fz7 (fz6c/s1: triggers/fill-in.ts and order.ts returned undefined for a whitespace answer, so the run waited with
// the form answered and nothing open): in code style a form leaf's trigger never returns undefined for an answered
// form, and a trigger testing a field's value has a self-loop event (the re-ask) its invalid answer returns.
async function formTriggerProblems(ctx: Ctx): Promise<string[]> {
  const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
  const parse = (t: string | undefined): any => { try { return t?.trim() ? JSON.parse(t) : undefined; } catch { return undefined; } };
  const problems: string[] = [];
  const all = [...new Set([...list(ctx.variables.given), ...list(ctx.variables.written)].map(String))];
  for (const chartFile of all.filter((p) => /^out\/processes\/[^/]+\/process\.fsm\.json$/.test(p))) {
    const name = chartFile.split("/")[2];
    const chart = parse(await ctx.files.read(chartFile));
    if (!chart) continue;
    const forms: { key: string; loops: string[] }[] = [];
    const walk = (st: any) => {
      for (const k of list(st?.states)) {
        if (!list(k?.states).length && k?.asks && !k?.agent)
          forms.push({ key: String(k.key), loops: list(st?.transitions).filter((t: any) => t?.[0] === k.key && t?.[2] === k.key).map((t: any) => String(t[1])) });
        walk(k);
      }
    };
    walk(chart);
    if (!forms.length) continue;
    const triggers: { file: string; text: string }[] = [];
    for (const f of list(ctx.variables.written).map(String).filter((p) => p.startsWith(`out/processes/${name}/triggers/`) && p.endsWith(".ts")))
      triggers.push({ file: f, text: (await ctx.files.read(f)) ?? "" });
    for (const form of forms) {
      for (const { file, text } of triggers) {
        const at = text.search(new RegExp(`export\\s+const\\s+${form.key}\\b`));
        if (at < 0) continue;
        const rest = text.slice(at + 1);
        const end = rest.search(/\nexport\s/);
        const body = text.slice(at, end < 0 ? text.length : at + 1 + end);
        body.split("\n").forEach((line, i) => {
          const waits = /\breturn\s+undefined\b|\breturn\s*;|[?:]\s*undefined\b|=>\s*undefined\b/.test(line);
          if (waits && !/status|open|\bnone\b|!\s*(f|form|r|rec|record)\b|===?\s*undefined|==\s*null/.test(line))
            problems.push(`${file}: ${form.key} returns undefined for an answered form (line ${i + 1} of its trigger: "${line.trim().slice(0, 80)}"): the run would wait forever; return the leaf's re-ask event with the reason (undefined only while the form is open)`);
        });
        if (/\.value\b/.test(body) && /trim\(|\.length\b|===?\s*""|!==?\s*""|[<>]=?\s*\d|Number\(/.test(body) && !form.loops.length)
          problems.push(`${file}: ${form.key} tests an answer's value but the chart has no self-loop event for it (["${form.key}", "<event>", "${form.key}"]): add the re-ask event and transition, and return it with the reason for an invalid answer`);
      }
    }
  }
  return problems;
}
