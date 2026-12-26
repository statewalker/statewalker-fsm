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
  for (const s of st.states ?? []) if (s?.kind === "person") out.push(`- person state \`${s.id}\` (its decline needs a cover)`);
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

// The engine's rounds give every checked agent state two mechanical paths: `sendback-<state>` (one malformed answer
// sent back, then the route the source path takes) and `bound-<state>` (malformed every time, ending on the rounds'
// onExhausted). They are written here from the chart's `rounds` and a source path through the state, with one
// stand-in row each selected by the path's name (`when: { path }`, check.sh's $CHECK_PATH), never by the agent.
async function generateRounds(ctx: Ctx, written: string[]): Promise<string[]> {
  const parse = (t: string | undefined): any => { try { return t?.trim() ? JSON.parse(t) : undefined; } catch { return undefined; } };
  const index = parse(await ctx.files.read("model/paths.json"));
  if (!index || !Array.isArray(index.paths)) return [];
  const sources: { file: string; body: any }[] = [];
  for (const p of index.paths) {
    const file = String(p?.file ?? "");
    if (p?.real || p?.generated || /\/(real|bound|sendback)-[^/]+\.json$/.test(file)) continue;
    const body = parse(await ctx.files.read(file));
    if (body?.process && Array.isArray(body.route)) sources.push({ file, body });
  }
  const made: string[] = [];
  const names = new Set<string>();
  for (const w of [...written, ...(Array.isArray(ctx.variables.given) ? ctx.variables.given : [])]) {
    const m = /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(String(w));
    if (m) names.add(m[1]);
  }
  for (const name of names) {
    const chart = parse(await ctx.files.read(`out/processes/${name}/process.fsm.json`));
    if (!chart) continue;
    const rowsFile = `out/processes/${name}/scripted/standins.json`;
    const rows = parse(await ctx.files.read(rowsFile));
    if (!rows || typeof rows !== "object") continue;
    // Each form's state, by its ask id: a bound path keeps only the answers it plays (fz7/s5: no spare answers).
    const askState: Record<string, string> = {};
    const asks = (st: any) => { for (const id of Object.keys(st?.asks ?? {})) askState[id] = String(st.key); (st?.states ?? []).forEach(asks); };
    asks(chart);
    // Where an event leaving `key` ends the run: up the parents while the transition leaves them ("" target).
    const endOf = (chain: any[], key: string, event: string): string | undefined => {
      let cur = key;
      for (let i = chain.length - 1; i >= 0; i--) {
        const t = (chain[i].transitions ?? []).find((x: any) => (x[0] === cur || x[0] === "*") && x[1] === event);
        if (!t) return undefined;
        if (t[2] !== "") return undefined;
        cur = chain[i].key;
      }
      return event;
    };
    const leaves: { st: any; chain: any[] }[] = [];
    const walk = (st: any, chain: any[]) => {
      const kids = st?.states ?? [];
      if (!kids.length && st?.agent && st?.rounds) leaves.push({ st, chain });
      for (const k of kids) walk(k, [...chain, st]);
    };
    walk(chart, []);
    let changed = false;
    let bounded = false; // one bound-* path per process: the rounds' exhaustion is the engine's, the same for every state
    // sendback-* once per distinct shape of agent state (its rounds, its claim, the kinds of evidence its rule checks):
    // rounds is one mechanism, a second state of the same shape proves nothing new (fz5/s3: 46 of 83 paths generated).
    const shapes = new Set<string>();
    for (const { st, chain } of leaves) {
      const key = String(st.key);
      const at = (r: unknown) => typeof r === "string" && (r === key || r.startsWith(`${key}:`));
      // A path whose route reaches the state's first visit: an implicit one (the state entered before the first route
      // item naming it, its visits pinned higher, fz6 trial s5: "ApproveOutline:sendBack" before "Outline") puts the
      // send-back first and drops the items before it, which may come after that first visit.
      const implicitFirst = (body: any) => {
        const named = body.route.filter((r: unknown) => typeof r === "string" && !r.startsWith("!") && (r === key || r.startsWith(`${key}:`))).length;
        return typeof body.visits?.[key] === "number" && body.visits[key] > named;
      };
      const through = sources.filter((s) => s.body.process === name && s.body.route.some(at));
      // How often a path's run entered the state: its pinned visits, else the trace of its last check run.
      const seenIn = async (s: { file: string; body: any }): Promise<number | undefined> => {
        if (typeof s.body.visits?.[key] === "number") return s.body.visits[key];
        const trace = parse(await ctx.files.read(s.file.replace(/^out\/paths\/(.+)\.json$/, "out/logs/check/$1.trace.json")));
        const n = trace?.visits?.[key];
        return typeof n === "number" && n > 0 ? n : undefined;
      };
      const src = through.find((s) => !implicitFirst(s.body)) ?? through[0];
      if (!src) continue;
      const cut = implicitFirst(src.body) ? 0 : src.body.route.findIndex(at);
      const tail = implicitFirst(src.body) ? src.body.route.slice(src.body.route.findIndex(at)) : src.body.route.slice(cut);
      const slug = key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
      const base = { process: src.body.process, params: src.body.params, ...(src.body.answers ? { answers: src.body.answers } : {}) };
      const max = Number(st.rounds?.max ?? 3);
      const exhausted = String(st.rounds?.onExhausted ?? "checkFailed");
      // A malformed answer: the claim of the first rule that checks evidence beyond it, and every required output
      // empty of its type (a schema's minimum for a number), so the rule refuses it and rounds send it back. A row the
      // agent wrote for the path itself (`when: { path }`, not marked generated) wins.
      const claim = (st.events ?? []).find((e: any) => e?.message && /&&/.test(String(e?.when ?? "")))?.event;
      if (!claim) continue;
      const empty = (schema: any): unknown => {
        const t = Array.isArray(schema?.type) ? schema.type[0] : schema?.type;
        if (t === "array") return [];
        if (t === "number" || t === "integer") return schema?.minimum ?? 0;
        if (t === "boolean") return false;
        if (t === "object") return {};
        return "";
      };
      const outputs: Record<string, unknown> = { event: claim };
      for (const v of st.outputs?.variables ?? []) if (v?.name !== "event" && v?.required !== false) outputs[v.name] = empty(v.schema);
      const files: Record<string, string> = {};
      for (const f of st.outputs?.files ?? []) if (f?.required !== false && !/[*?]/.test(String(f?.path))) files[String(f.path)] = "\n";
      const mine = (r: any) => /\(generated\)\.?$/.test(String(r?.summary ?? ""));
      const own: any[] = (rows[key] ?? []).filter((r: any) => !mine(r));
      const byAgent = (p: string) => own.some((r: any) => r?.when?.path === p);
      const added: any[] = [];
      const end = bounded ? undefined : endOf(chain, key, exhausted);
      if (end) {
        bounded = true;
        const file = `out/paths/bound-${slug}.json`;
        const route = [...src.body.route.slice(0, cut), ...Array(Math.max(0, max - 1)).fill(`${key}:revise`), `${key}:${exhausted}`];
        // The run ends at this state: an answer to a form only the source path's tail reaches is never played.
        const named = (part: unknown[]) => new Set(part.filter((r): r is string => typeof r === "string" && !r.startsWith("!")).map((r) => r.split(":")[0].split("/").pop() as string));
        const before = named(src.body.route.slice(0, cut));
        const after = named(tail);
        const spare = (a: any) => { const s = askState[String(a?.request)]; return !!s && after.has(s) && !before.has(s) && s !== key; };
        const played = implicitFirst(src.body) ? base.answers : (base.answers ?? []).filter((a: any) => !spare(a));
        await ctx.files.write(file, `${JSON.stringify({ ...base, ...(played ? { answers: played } : {}), expect: end, route, visits: { [key]: max } }, null, 2)}\n`);
        made.push(file);
        index.paths = index.paths.filter((p: any) => p?.file !== file).concat([{ file, expect: end, covers: [], generated: true }]);
        if (!byAgent(`bound-${slug}`)) added.push({ when: { path: `bound-${slug}` }, files, outputs, summary: `${key}: malformed every time (generated).` });
      }
      const shape = JSON.stringify([
        max,
        exhausted,
        Object.entries(outputs).filter(([k]) => k !== "event").map(([, v]) => (Array.isArray(v) ? "array" : typeof v)).sort(),
        Object.keys(files).length > 0,
        (st.events ?? []).filter((e: any) => e?.message).length,
      ]);
      if (!shapes.has(shape)) {
        shapes.add(shape);
        const file = `out/paths/sendback-${slug}.json`;
        const route = [...src.body.route.slice(0, cut), `${key}:revise`, ...tail];
        // One more visit than the source path makes: an extra revise round fails the path (fz5/s5: sendback-* pinned nothing).
        // fz8 (small fixes, fz6/s3): the visits the source path's run made (its trace, when the check ran it), not the
        // route items naming the state (a loop path enters it more often than its route says).
        const seen = (await seenIn(src)) ?? (src.body.route.filter(at).length === 1 ? 1 : undefined);
        const visits = typeof seen === "number" ? { visits: { ...(src.body.visits ?? {}), [key]: seen + 1 } } : {};
        await ctx.files.write(file, `${JSON.stringify({ ...base, expect: src.body.expect, route, ...visits }, null, 2)}\n`);
        made.push(file);
        // Pin the state's visits in the source path and in every other base path through it with the same end, or
        // each one's route also matches the send-back's longer run (AMBIGUOUS, one pair a round in fz6/s3).
        for (const other of through.filter((s) => s.body.expect === src.body.expect && typeof s.body.visits?.[key] !== "number")) {
          const n = other === src ? seen : ((await seenIn(other)) ?? (other.body.route.filter(at).length === 1 ? 1 : undefined));
          if (typeof n !== "number") continue;
          other.body.visits = { ...(other.body.visits ?? {}), [key]: n };
          await ctx.files.write(other.file, `${JSON.stringify(other.body, null, 2)}\n`);
          made.push(other.file);
        }
        index.paths = index.paths.filter((p: any) => p?.file !== file).concat([{ file, expect: src.body.expect, covers: [], generated: true }]);
        if (!byAgent(`sendback-${slug}`)) added.push({ when: { path: `sendback-${slug}` }, attempt: 1, files, outputs, summary: `${key}: malformed once (generated).` });
      }
      rows[key] = [...added, ...own];
      changed = true;
    }
    if (changed) { await ctx.files.write(rowsFile, `${JSON.stringify(rows, null, 2)}\n`); made.push(rowsFile); }
  }
  // A bound-* or sendback-* path an earlier round generated for a state no longer chosen is no longer indexed.
  index.paths = index.paths.filter((p: any) => !(p?.generated && /\/(bound|sendback)-[^/]+\.json$/.test(String(p?.file)) && !made.includes(String(p?.file))));
  if (made.length) await ctx.files.write("model/paths.json", `${JSON.stringify(index, null, 2)}\n`);
  return made;
}

// A person's decline is a mechanical path too: answer the forms before it as a path that reaches the form does, then
// decline. One path per distinct end the root's declines lead to (fz5/s1: five decline paths, one per form, all ending
// rejected), covering every decline that ends there; the agent writes none. A decline whose end the chart does not
// give statically (it goes through work, not a funnel whose one rule is "true") is left to the agent.
async function generateDeclines(ctx: Ctx, written: string[], answered: Set<string> = new Set()): Promise<{ made: string[]; covered: Set<string> }> {
  const parse = (t: string | undefined): any => { try { return t?.trim() ? JSON.parse(t) : undefined; } catch { return undefined; } };
  const covered = new Set<string>();
  const made: string[] = [];
  const index = parse(await ctx.files.read("model/paths.json"));
  if (!index || !Array.isArray(index.paths)) return { made, covered };
  const sources: { file: string; body: any }[] = [];
  for (const p of index.paths) {
    const file = String(p?.file ?? "");
    if (p?.real || p?.generated || /\/(real|bound|sendback|decline)-[^/]+\.json$/.test(file)) continue;
    const body = parse(await ctx.files.read(file));
    if (body?.process && Array.isArray(body.answers)) sources.push({ file, body });
  }
  const names = new Set<string>();
  for (const w of [...written, ...(Array.isArray(ctx.variables.given) ? ctx.variables.given : [])]) {
    const m = /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(String(w));
    if (m) names.add(m[1]);
  }
  // Keyed by the end, or by the end and the state for a decline an expert's answer decided (fz7: fz6/s1's
  // states:decline-after:Order made Order:rejected, which shared ManagerReview's end and so had no path).
  const ends = new Map<string, { end: string; file: string; body: any; covers: string[] }>();
  for (const name of names) {
    const chart = parse(await ctx.files.read(`out/processes/${name}/process.fsm.json`));
    if (!chart || !sources.some((s) => s.body.process === name)) continue; // only a process the paths run as their root
    // Where `event` leaving `key` (its parents `chain`) ends the run, through funnels: leaves whose first rule is "true".
    const resolve = (chain: any[], key: string, event: string, hops = 0): string | undefined => {
      if (hops > 5 || !chain.length) return undefined;
      const parent = chain[chain.length - 1];
      const t = (parent.transitions ?? []).find((x: any) => (x[0] === key || x[0] === "*") && x[1] === event);
      if (!t) return undefined;
      if (t[2] === "") return chain.length === 1 ? event : resolve(chain.slice(0, -1), String(parent.key), event, hops + 1);
      const next = (parent.states ?? []).find((x: any) => x?.key === t[2]);
      const rule = Array.isArray(next?.events) ? next.events[0] : undefined;
      if (!next || next.states?.length || next.agent || next.asks || String(rule?.when ?? "").trim() !== "true") return undefined;
      return resolve(chain, String(next.key), String(rule.event), hops + 1);
    };
    const walk = (st: any, chain: any[]) => {
      const kids = st?.states ?? [];
      if (!kids.length && st?.asks && !st?.agent && Array.isArray(st?.events)) {
        for (const rule of st.events) {
          const m = /\bforms\.(\w+)\.status\s*==\s*"declined"/.exec(String(rule?.when ?? ""));
          if (!m) continue;
          const end = resolve(chain, String(st.key), String(rule.event));
          if (!end) continue;
          const cover = `decline:${st.key}`;
          const slot = answered.has(`${name}/${st.key}`) ? `${end}|${st.key}` : end;
          const have = ends.get(slot);
          if (have) { have.covers.push(cover); continue; }
          const ask = m[1];
          const src = sources.find((s) => s.body.process === name && s.body.answers.some((a: any) => a?.request === ask));
          if (!src) continue;
          const before = src.body.answers.slice(0, src.body.answers.findIndex((a: any) => a?.request === ask));
          const slug = String(st.key).replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
          const body = {
            process: name,
            expect: end,
            ...(src.body.params ? { params: src.body.params } : {}),
            route: [`${st.key}:${rule.event}`],
            visits: { [st.key]: 1 },
            answers: [...before, { request: ask, decline: "Not now." }],
          };
          ends.set(slot, { end, file: `out/paths/decline-${slug}.json`, body, covers: [cover] });
        }
      }
      for (const k of kids) walk(k, [...chain, st]);
    };
    walk(chart, []);
  }
  for (const { end, file, body, covers } of ends.values()) {
    await ctx.files.write(file, `${JSON.stringify(body, null, 2)}\n`);
    made.push(file);
    for (const c of covers) covered.add(c);
    index.paths = index.paths.filter((p: any) => p?.file !== file).concat([{ file, expect: end, covers: [end, ...covers], generated: true }]);
  }
  index.paths = index.paths.filter((p: any) => !(p?.generated && /\/decline-[^/]+\.json$/.test(String(p?.file)) && !made.includes(String(p?.file))));
  await ctx.files.write("model/paths.json", `${JSON.stringify(index, null, 2)}\n`);
  return { made, covered };
}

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
  const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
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
  const declinesAnswered = new Set(pairs.filter((p) => declineOf(leaves.find((l) => l.proc === p.proc && String(l.st?.key) === p.state)?.st, list(events?.events)) === p.event).map((p) => `${p.proc}/${p.state}`));
  const declines = await generateDeclines(ctx, list(ctx.variables.written).map(String), declinesAnswered);
  const generated = [...declines.made, ...(await generateRounds(ctx, list(ctx.variables.written).map(String)))];
  if (generated.length) ctx.variables.written = [...new Set([...list(ctx.variables.written).map(String), ...generated])];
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
    // A loop a person drives: one path asks the same question twice, so it covers twice and repeat at once.
    const person = throughPerson(l);
    const hows = [...(person ? ["repeat"] : ["twice"]), ...(bounded ? ["bound"] : []), "exit"];
    for (const how of hows) if (!covers.has(`loop:${id}:${how}`)) problems.push(`no path covers loop:${id}:${how}`);
    if (!bounded && covers.has(`loop:${id}:bound`)) problems.push(`loop ${id} has no bound: drop the loop:${id}:bound cover and its path`);
  }
  for (const s of list(model?.states?.states)) if (s?.kind === "person" && !covers.has(`decline:${s.id}`)) problems.push(`no path covers decline:${s.id}`);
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
      problems.push(`no path takes ${pr.proc}/${pr.state}:${pr.event}, which the answer ${pr.answer} decided: write a path whose route has "${pr.state}:${pr.event}"${declinesAnswered.has(`${pr.proc}/${pr.state}`) ? ` (for a decline, one of your paths answering the forms before ${pr.state} is enough: the decline path is then generated)` : ""}`);
  // fz8 (small fixes, fz7/s1: AnswerQuestion:rejected untaken): every event a scripted person can take (a rule of a
  // form leaf whose when reads forms.*) is in some path's route, or model/paths.json's untaken gives the reason
  // ({ pair: "<Process>/<State>:<event>", reason }), which Report copies into RESULT.md's Coverage.
  const excused = new Map(list(index?.untaken).map((u: any) => [String(u?.pair ?? ""), String(u?.reason ?? "").trim()]));
  for (const { proc, st } of leaves) {
    if (st?.agent || !Array.isArray(st?.events)) continue; // a form leaf: its rules read forms.* (asks, or the default form)
    for (const r of st.events) {
      if (!/\bforms\./.test(String(r?.when ?? ""))) continue;
      const pair = `${proc}/${st.key}:${r.event}`;
      if (runnable.some((b) => takes(b, String(st.key), String(r.event))) || excused.get(pair)) continue;
      problems.push(`no path takes ${pair}, an event a person can take: write a path whose route has "${st.key}:${r.event}", or give the reason no path can in model/paths.json's untaken ({ "pair": "${pair}", "reason": "..." })`);
    }
  }
  // A form leaf whose rule tests a field's value is asked again when no rule holds (the engine's reask): one path
  // answers it blank or invalid and checks "<State>:reask" with the state visited twice.
  const bodies: any[] = [];
  for (const p of paths) { const b = parse(await ctx.files.read(String(p?.file ?? ""))); if (b) bodies.push(b); }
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
  const reasked = (key: string) => bodies.some((b) => list(b?.route).some((r) => typeof r === "string" && (r === `${key}:reask` || r.endsWith(`/${key}:reask`))));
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
    const formWalk = (st: any) => {
      const kids = list(st?.states);
      if (!kids.length && st?.asks && !st?.agent && Array.isArray(st?.events)) {
        const guarded = st.events.some((r: any) => /\bforms\.\w+\.value\b/.test(String(r?.when ?? "")) && /trim\(|size\(|!=\s*""|[<>]=?|matches\(|startsWith\(|endsWith\(|contains/.test(String(r?.when ?? "")));
        if (guarded && !reasked(String(st.key))) problems.push(`no path answers ${name}/${st.key}'s form with a blank or invalid value: write one whose route has "${st.key}:reask" and visits { "${st.key}": 2 }`);
      }
      kids.forEach(formWalk);
    };
    formWalk(chart);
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
