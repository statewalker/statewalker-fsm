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

// An end no happy path takes (a decline, a refusal, a failure): the happy path ends on another.
const UNHAPPY = /^(declin|reject|refus|fail|timedOut|timeout|checkFailed|childFailed|abandon|cancel|expired|withdraw|unconfirm|missing|stopped)/i;
// A crossing as paths-needed.mjs names it: "<Process>: var <name>", "<Process>: file <path>", "<Process>: parameter <name> of <Child>".
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const crossingName = (c: any) => `${c?.proc}: ${c?.kind === "param" ? `parameter ${c?.name} of ${c?.child}` : `${c?.kind} ${c?.name}`}`;

export async function Prepare(ctx: Ctx) {
  if (ctx.variables.previous) await ctx.files.write("previous.json", `${JSON.stringify(ctx.variables.previous, null, 2)}\n`); // a later round: the last result and why
  const files: Record<string, string> = ctx.variables.files ?? {};
  for (const [p, t] of Object.entries(files)) await ctx.files.write(p, String(t));
  ctx.variables.given = Object.keys(files);
  await ctx.files.write("model/brief.md", brief(files));
}
// A compact view of what the paths need from the model and the charts, so the formalizer reads one short file instead
// of paging model.json and every chart (fz5/s3: 17 of Paths' 30 Bash calls were such reading, PERFORMANCE.md).
function brief(files: Record<string, string>): string {
  const parse = (t: string | undefined): any => { try { return t?.trim() ? JSON.parse(t) : undefined; } catch { return undefined; } };
  const model = parse(files["model/model.json"]) ?? {};
  const st = model.states ?? {};
  const out: string[] = ["# Brief (generated from model/model.json and the charts)", "", "## Model", ""];
  for (const e of st.ends ?? []) out.push(`- end \`${e?.name}\`${e?.requires ? `: ${e.requires}` : ""}`);
  for (const l of st.loops ?? []) out.push(`- loop \`${l?.item}\`: ${l?.from} back to ${l?.back}, ${l?.bound === null || l?.bound === undefined ? "no bound (a person leaves it)" : `bound ${l.bound}`}`);
  for (const s of st.states ?? []) if (s?.kind === "person") out.push(`- person state \`${s.id}\``);
  for (const [path, text] of Object.entries(files)) {
    const m = /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(path);
    const chart = m && parse(text);
    if (!chart) continue;
    const params = Object.keys(parse(files[`out/processes/${m[1]}/process.json`])?.parameters?.properties ?? {});
    out.push("", `## ${m[1]}${params.length ? ` (parameters: ${params.join(", ")})` : ""}`, "");
    const walk = (x: any, depth: number) => {
      const pad = "  ".repeat(depth);
      const kids = x?.states ?? [];
      for (const t of x?.transitions ?? []) out.push(`${pad}- \`${t[0] || "(entry)"}\` -${t[1]}-> \`${t[2] || "(leaves)"}\``);
      for (const k of kids) {
        const kind = k.states?.length ? "composite" : k.agent ? "agent" : k.asks ? "form" : k.spawn ? "spawn" : k.write ? "write" : "decision";
        const outs = (k.outputs?.variables ?? []).map((v: any) => `${v.name}${v.required === false ? "?" : ""}`);
        const asks = Object.entries(k.asks ?? {}).map(([id, a]: [string, any]) => `${id}(${Object.keys(a?.schema?.properties ?? {}).join(", ")})`);
        out.push(`${pad}- **${k.key}** ${kind}${asks.length ? `, asks ${asks.join("; ")}` : ""}${outs.length ? `, outputs ${outs.join(", ")}` : ""}${k.rounds ? `, rounds ${k.rounds.max} → ${k.rounds.onExhausted}` : ""}`);
        const events = Array.isArray(k.events) ? k.events : Object.entries(k.events ?? {}).map(([event]) => ({ event }));
        for (const r of events) out.push(`${pad}  - \`${r.event}\`${r.when ? ` when \`${r.when}\`` : ""}${r.message ? ` (message: ${r.message})` : ""}`);
        if (k.states?.length) walk(k, depth + 1);
      }
    };
    walk(chart, 0);
  }
  // v1 final (layered verification): what layers 1 and 2 proved before this round (Validate's check.sh --routes
  // --cases --paths-needed), the crossings that need a path, and the rules that need a hand case.
  const routes = parse(files["out/logs/check/routes.json"]);
  if (routes?.processes) {
    out.push("", "## Proved without a run (layer 1: the covering routes; layer 2: every table rule)", "");
    for (const [name, o] of Object.entries(routes.processes) as [string, any][]) {
      out.push(`- ${name}: ${o.reachablePairs} state:event pairs, every one on one of these ${list(o.cover).length} routes:`);
      for (const r of list(o.cover).slice(0, 24)) out.push(`  - ${list(r).map((p: string) => p.slice(name.length + 1)).join(" → ")}`);
      if (list(o.cover).length > 24) out.push(`  - and ${list(o.cover).length - 24} more`);
    }
  }
  const needed = parse(files["out/logs/check/paths-needed.json"]);
  if (needed?.crossings) {
    out.push("", "## Data-flow crossings (a path checks each where it is used)", "");
    for (const c of list(needed.crossings)) out.push(`- ${crossingName(c)} (${list(c.writers).join(", ")} → ${list(c.readers).join(", ")}): ${list(c.coveredBy).length ? `checked by ${list(c.coveredBy).join(", ")}` : "NEEDED"}`);
  }
  const cases = ((files["out/logs/layers.txt"] ?? "").match(/^RULE +NO CASE .*give a case in processes\/cases\.json.*$/gm) ?? []).map((l) => l.replace(/ {2,}/g, " "));
  if (cases.length) out.push("", "## Cases to write (out/processes/cases.json)", "", ...cases.map((l) => `- ${l}`));
  return `${out.join("\n")}\n`;
}
export async function Publish(ctx: Ctx) {
  const files: Record<string, string> = {};
  for (const p of Array.isArray(ctx.variables.written) ? ctx.variables.written : []) {
    const t = await ctx.files.read(String(p));
    if (t !== undefined) files[String(p)] = t;
  }
  // A chart fault the formalizer found and proved (fz5/s3: fixed in its scratch copy, then lost): the parent's Build
  // sends it to Draw (the phases its states name) before Verify.
  const fault = ctx.variables.chartFault;
  const chartFault = fault && typeof fault === "object" && String((fault as any).reason ?? "").trim() ? fault : undefined;
  await share(ctx, "build/paths.json", JSON.stringify({ round: ctx.variables.round, files, ...(chartFault ? { chartFault } : {}) }));
  ctx.variables.published = "build/paths.json@" + ctx.variables.round;
}
export async function Stopped(ctx: Ctx) {
  const reason = ctx.enteredReason ?? ctx.previousReason ?? "the check failed three times";
  await share(ctx, "failures/paths.md", reason);
  ctx.variables.stopped = reason;
}

// v1 final (layered verification): no path is generated any more. The send-backs and bounds of the engine's rounds
// and every person's decline are proved by layer 1 (routes.mjs: each on a covering route) and layer 2 (cases.mjs: the
// re-ask, the decline taken, no gap), so the paths are only those that carry data (paths-needed.mjs's crossings),
// the cases code cannot derive (processes/cases.json), what an expert's answer decided, the repeat of a person loop
// and one happy path.

// fz7: the state/event pairs an expert's answer decided, each of which a path must take: an event of
// model/events.json naming its answer (`answer`), and the decline of a state an answer about its decline names
// (states:decline-after:<State>, gap:decline-after-approval:<State>, gap:no-decline:<State>). Only pairs the charts
// hold count (a pair the chart lacks is the chart's fault, Verify's to find).
const DECLINE_ANSWER = /^(?:states:decline-after|gap:decline-after-approval|gap:no-decline):([A-Za-z0-9_]+)$/;
type Leaf = { proc: string; st: any };
function chartLeaves(charts: Record<string, any>): Leaf[] {
  const out: Leaf[] = [];
  for (const [proc, chart] of Object.entries(charts)) {
    const walk = (st: any, top: boolean) => {
      const kids = Array.isArray(st?.states) ? st.states : [];
      if (!top && !kids.length) out.push({ proc, st });
      kids.forEach((k: any) => walk(k, false));
    };
    if (chart) walk(chart, true);
  }
  return out;
}
const eventsOf = (st: any): string[] => (Array.isArray(st?.events) ? st.events.map((r: any) => String(r?.event)) : Object.keys(st?.events ?? {}));
// A leaf's decline event: a rule testing a form's declined status, else (code style) an event named for a decline.
function declineOf(st: any, rows: any[]): string | undefined {
  if (Array.isArray(st?.events)) return st.events.find((r: any) => /\bforms\.\w+\.status\s*==\s*"declined"/.test(String(r?.when ?? "")))?.event;
  const named = rows.find((e) => String(e?.state) === String(st?.key) && /status\s*==\s*"declined"/.test(String(e?.when ?? "")))?.event;
  return named && eventsOf(st).includes(String(named)) ? String(named) : eventsOf(st).find((e) => /declin/i.test(e));
}
function answeredPairs(leaves: Leaf[], model: any, events: any): { proc: string; state: string; event: string; answer: string }[] {
  const rows = Array.isArray(events?.events) ? events.events : [];
  const ids = new Set((Array.isArray(model?.answers) ? model.answers : []).map((a: any) => String(a?.id)));
  const out = new Map<string, { proc: string; state: string; event: string; answer: string }>();
  const add = (state: string, event: string | undefined, answer: string) => {
    const leaf = leaves.find((l) => String(l.st?.key) === state);
    if (!leaf || !event || !eventsOf(leaf.st).includes(event)) return;
    const key = `${leaf.proc}/${state}:${event}`;
    if (!out.has(key)) out.set(key, { proc: leaf.proc, state, event, answer });
  };
  for (const e of rows) if (typeof e?.answer === "string" && e.answer.trim()) add(String(e?.state), String(e?.event), e.answer);
  for (const id of ids) {
    const m = DECLINE_ANSWER.exec(String(id));
    const leaf = m && leaves.find((l) => String(l.st?.key) === m[1]);
    if (leaf) add(m![1], declineOf(leaf.st, rows), String(id));
  }
  return [...out.values()];
}
const takes = (body: any, state: string, event: string) =>
  (Array.isArray(body?.route) ? body.route : []).some((r: unknown) => typeof r === "string" && (r === `${state}:${event}` || r.endsWith(`/${state}:${event}`)));
// A form leaf's pre-filled fields: `defaults` entries that are a variable as it stands (`vars.<name>`).
function prefilled(st: any): { ask: string; field: string; v: string }[] {
  const out: { ask: string; field: string; v: string }[] = [];
  if (!st?.asks || st?.agent) return out;
  for (const [ask, spec] of Object.entries(st.asks) as [string, any][])
    for (const [field, expr] of Object.entries(spec?.defaults ?? {})) {
      const m = /^\s*vars\.([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(String(expr));
      if (m) out.push({ ask, field, v: m[1] });
    }
  return out;
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
// The honest repeat (fz7, fz6/s1: the repeat path got past the chart's re-ask of an unchanged edit by adding a
// changed third answer): in a loop through a person whose edit state's form is pre-filled from vars, one answer to it
// resubmits the pre-filled values (equal to the latest earlier answer giving each field), the edit state is never
// re-asked, the reviewer's and the edit state's visits are pinned and each form state gets one answer per visit.
function repeatProblems(body: any, file: string, edit: Leaf, reviewer: Leaf | undefined): string[] {
  const problems: string[] = [];
  const key = String(edit.st.key);
  const fields = prefilled(edit.st);
  const asks = new Set(fields.map((f) => f.ask));
  const answers: any[] = Array.isArray(body?.answers) ? body.answers : [];
  if (takes(body, key, "reask")) problems.push(`${file} re-asks ${key} ("${key}:reask"): the repeat resubmits the pre-filled values unchanged and goes on to the reviewer's next form; never add an answer to get past a re-ask (a chart refusing the unchanged values is a chartFault)`);
  const valueOf = (a: any) => (a?.answer && typeof a.answer === "object" ? a.answer : a?.value && typeof a.value === "object" ? a.value : undefined);
  const unchanged = answers.some((a, i) => {
    const value = valueOf(a);
    if (!asks.has(String(a?.request)) || !value) return false;
    return fields.filter((f) => f.ask === a.request).every((f) => {
      for (let j = i - 1; j >= 0; j--) {
        const v = valueOf(answers[j]);
        if (v && (f.v in v || f.field in v)) return same(value[f.field], f.v in v ? v[f.v] : v[f.field]);
      }
      return false;
    });
  });
  if (!unchanged) problems.push(`${file} never resubmits ${key}'s pre-filled values unchanged (${fields.map((f) => `${f.field} from vars.${f.v}`).join(", ")}): the repeat's second answer to ${[...asks].join(", ")} equals the earlier answer those defaults come from`);
  for (const leaf of [edit, ...(reviewer ? [reviewer] : [])]) {
    const k = String(leaf.st.key);
    const ids = new Set(Object.keys(leaf.st.asks ?? {}));
    const n = answers.filter((a) => ids.has(String(a?.request))).length;
    const pinned = body?.visits?.[k];
    if (typeof pinned !== "number") problems.push(`${file} does not pin visits of ${k}: pin them, one answer per visit`);
    else if (n !== pinned) problems.push(`${file} gives ${n} answers to ${[...ids].join(", ")} for ${pinned} visits of ${k}: exactly one answer per visit, none spare`);
  }
  return problems;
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
  const problems: string[] = [];
  const model = parse(await ctx.files.read("model/model.json")) ?? {};
  const events = parse(await ctx.files.read("model/events.json"));
  const charts: Record<string, any> = {};
  for (const w of [...list(ctx.variables.written), ...list(ctx.variables.given)].map(String)) {
    const m = /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(w);
    if (m && !(m[1] in charts)) charts[m[1]] = parse(await ctx.files.read(w));
  }
  const leaves = chartLeaves(charts);
  const pairs = answeredPairs(leaves, model, events);
  const written = list(ctx.variables.written).map(String);
  const index = parse(await ctx.files.read("model/paths.json"));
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
  // v1 final (layered verification): one plain happy path (an end no decline, refusal or failure names), the rest
  // proved by layers 1 and 2; the repeat of a loop through a person (a person's state in it with a way out of it):
  // the same question twice, the work back unchanged, which no route shows.
  const runnableIndex = paths.filter((p) => !p?.real);
  if (!runnableIndex.some((p) => !UNHAPPY.test(String(p?.expect ?? "")))) problems.push(`no happy path: write one plain path to the main end (${list(model?.states?.ends).map((e) => e?.name).filter((n) => !UNHAPPY.test(String(n))).join(", ") || "an end the source wants"}), every form answered once and validly`);
  const states = list(model?.states?.states);
  const throughPerson = (l: any) => {
    const inLoop = [String(l?.from), String(l?.back)];
    return states.some((s) => inLoop.includes(String(s?.id)) && s?.kind === "person" && list(s?.next).some((n) => !inLoop.includes(String(n?.to))));
  };
  for (const l of list(model?.states?.loops)) {
    const id = String(l?.item ?? `${l?.from}-${l?.back}`);
    if (throughPerson(l) && !covers.has(`loop:${id}:repeat`)) problems.push(`no path covers loop:${id}:repeat (the same question twice, the work back unchanged)`);
  }
  // The data-flow crossings no path checks (paths-needed.json, from the layers before this round): each named by a
  // path's crossings or given a reason in untaken; the cases the layers ask for (layers.txt): each leaf in cases.json.
  const needed = list(parse(await ctx.files.read("out/logs/check/paths-needed.json"))?.needed).map(crossingName);
  const named = new Set([...paths.flatMap((p) => list(p?.crossings).map(String)), ...list(index?.untaken).filter((u: any) => String(u?.reason ?? "").trim()).map((u: any) => String(u?.crossing ?? ""))]);
  for (const c of needed) if (!named.has(c)) problems.push(`no path checks the crossing "${c}": write a path whose checks see it where it is used and name it in its crossings, or give the reason in model/paths.json's untaken ({ "crossing": "${c}", "reason": "..." })`);
  const asked = [...((await ctx.files.read("out/logs/layers.txt")) ?? "").matchAll(/^RULE +NO CASE +(\S+): (\w+): .*give a case in processes\/cases\.json/gm)].map((m) => ({ leaf: m[1], event: m[2] }));
  if (asked.length) {
    const cases = parse(await ctx.files.read("out/processes/cases.json"));
    if (!cases || typeof cases !== "object") problems.push(`out/processes/cases.json is missing or not JSON: give a case for ${asked.map((a) => `${a.leaf}:${a.event}`).join(", ")}`);
    else {
      if (!written.includes("out/processes/cases.json")) problems.push("out/processes/cases.json is not in written");
      for (const a of asked) {
        const own = [...list(cases[a.leaf]), ...list(cases[a.leaf.split("/").pop() ?? ""])];
        if (!own.some((c: any) => String(c?.expect) === a.event)) problems.push(`out/processes/cases.json has no case of ${a.leaf} expecting ${a.event}: give the inputs that make its rule hold`);
      }
    }
  }
  // fz7: the repeat of a person loop whose edit form is pre-filled resubmits those values unchanged (repeatProblems).
  const formLeaf = (id: unknown) => leaves.find((l) => String(l.st?.key) === String(id) && l.st?.asks && !l.st?.agent);
  for (const l of list(model?.states?.loops)) {
    if (!throughPerson(l)) continue;
    const id = String(l?.item ?? `${l?.from}-${l?.back}`);
    const edit = [formLeaf(l?.back), formLeaf(l?.from)].find((x) => x && prefilled(x.st).length);
    if (!edit) continue;
    const reviewer = [formLeaf(l?.from), formLeaf(l?.back)].find((x) => x && x !== edit);
    const repeats = paths.filter((p) => list(p?.covers).map(String).includes(`loop:${id}:repeat`));
    if (!repeats.length) continue; // "no path covers loop:<id>:repeat" above
    const found: string[][] = [];
    for (const p of repeats) found.push(repeatProblems(parse(await ctx.files.read(String(p?.file))), String(p?.file), edit, reviewer));
    if (!found.some((f) => !f.length)) problems.push(...found[0]);
  }
  // fz7: every event an expert's answer decided is taken by some path (fz6/s1: Order:rejected, from
  // states:decline-after:Order, untaken).
  const runnable: any[] = [];
  for (const p of paths) if (!p?.real) { const b = parse(await ctx.files.read(String(p?.file ?? ""))); if (b) runnable.push(b); }
  for (const pr of pairs)
    if (!runnable.some((b) => takes(b, pr.state, pr.event)))
      problems.push(`no path takes ${pr.proc}/${pr.state}:${pr.event}, which the answer ${pr.answer} decided: write a path whose route has "${pr.state}:${pr.event}"`);
  // v1 final (layered verification): every event a person can take is on a covering route (layer 1) and made by a
  // case (layer 2); no path is asked for it.
  // fz8 (fz6/s5): an answer whose request no form of the library asks is never played.
  const askIds = new Set<string>();
  for (const l of leaves) for (const id of Object.keys(l.st?.asks ?? {})) askIds.add(id);
  for (const p of paths) {
    const b = parse(await ctx.files.read(String(p?.file ?? "")));
    for (const a of list(b?.answers)) {
      const r = String(a?.request ?? "");
      if (r && !/^agent-ask-\d+$/.test(r) && !askIds.has(r)) problems.push(`${p?.file}: the answer to "${r}" is never asked (no form of the library asks "${r}"): drop it`);
    }
  }
  // The stand-ins' rows: every agent state of the charts has rows (v1 final: no coded stand-in), each with outputs; a
  // library with agent states has a real-* path.
  let agents = 0;
  for (const name of [...new Set(written.map((w) => /^out\/processes\/([^/]+)\//.exec(w)?.[1]).filter(Boolean)), ...list(ctx.variables.given).map((g) => /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(String(g))?.[1]).filter(Boolean)].map(String)) {
    const chart = parse(await ctx.files.read(`out/processes/${name}/process.fsm.json`));
    if (!chart) continue;
    const leaves: string[] = [];
    const walk = (st: any, top: boolean) => {
      const kids = list(st?.states);
      if (!top && !kids.length && st?.agent) leaves.push(String(st.key));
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
  ctx.variables.pathProblems = [...new Set(problems)];
}
