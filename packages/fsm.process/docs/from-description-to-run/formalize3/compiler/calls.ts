// `call` steps: code calls an operation of an outside system (docs/automation). The operations are data beside the
// model (`operations.json`, a list of connectors). A call is written out here as an agent step that the host gives to
// code (`agent.call` in the chart), with a wait beside it from which the run comes back later: everything after this
// (routes, stand-ins, paths, the replay) treats it as any step with outcomes.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { evaluate, expressionProblems } from "../../../automation/engine/expressions.ts";
import {
  type Connector,
  connectorProblems,
  misfit,
  type Operations,
  operationsOf,
} from "../../../automation/engine/operations.ts";
import {
  bare,
  type Cell,
  camel,
  cellOf,
  cyclicOf,
  type Json,
  type Model,
  type Outcome,
  type Process,
  paramOf,
  phaseOf,
  type Step,
} from "./model.ts";
import { cellSample, sample } from "./routes.ts";

/** The connectors a model is written against: `operations.json` beside it, or in the writer's kit. */
export function loadOperations(modelFile: string): Operations | undefined {
  const at = [
    process.env.F3_OPERATIONS,
    join(dirname(modelFile), "operations.json"),
    join(dirname(modelFile), "kit/operations.json"),
  ].find((f) => f && existsSync(f));
  if (!at) return undefined;
  const connectors: Connector[] = JSON.parse(readFileSync(at, "utf8"));
  const wrong = connectorProblems(connectors);
  if (wrong.length) throw new Error(`${at}: ${wrong.join("; ")}`);
  return operationsOf(connectors);
}

/** The sample event beside a model, or in the writer's kit. */
export function loadEvent(modelFile: string): Json | undefined {
  const at = ["event.json", "kit/event.json"]
    .map((f) => join(dirname(modelFile), f))
    .find((f) => existsSync(f));
  return at && JSON.parse(readFileSync(at, "utf8"));
}

export const hasCalls = (m: Model) =>
  m.processes.some((p) => p.steps.some((s) => s.kind === "call"));
/** The words an outcome of a call may say for what it is, beside an operation's own error codes. */
const WAYS = ["done", "partly", "refused", "unavailable", "unsure"];

/** The names of variables and parameters an expression reads. */
const readsIn = (texts: string[]) => [
  ...new Set(texts.flatMap((t) => [...t.matchAll(/\b(?:vars|params)\.(\w+)/g)].map((x) => x[1]))),
];

/** A model as written, its calls with the cells they read and write: for the checks that read the model itself. */
export function withCallCells(m: Model): Model {
  if (!hasCalls(m)) return m;
  return {
    ...m,
    processes: m.processes.map((p) => ({
      ...p,
      steps: p.steps.map((s) => {
        if (s.kind !== "call") return s;
        const c = s.call;
        const texts = [c?.each ?? "", c?.itemKey ?? "", ...Object.values(c?.input ?? {})];
        const reads = readsIn([...texts, ...Object.values(c?.save ?? {})]);
        const known = new Set((s.reads ?? []).map(bare));
        return {
          ...s,
          reads: [...(s.reads ?? []), ...reads.filter((r) => !known.has(r))],
          writes: [
            ...new Set([
              ...Object.keys(c?.save ?? {}),
              ...(s.outcomes ?? []).flatMap((o) => o.tell ?? []),
            ]),
          ],
        };
      }),
    })),
  };
}

/** What is wrong with a call, one line each, as its writer can mend it. */
function problemsOf(p: Process, s: Step, ops: Operations): string[] {
  const at = `${p.name}/${s.id}`;
  const c = s.call;
  if (!c) return [`${at}: a call step needs call: { operation, input, … }`];
  const op = ops.get(c.operation);
  if (!op)
    return [`${at}: there is no operation ${c.operation} (there are ${ops.names().join(", ")})`];
  const out: string[] = [];
  const says = (x: string) => out.push(`${at}: ${x}`);
  const known = Object.keys(op.input.properties ?? {});
  for (const k of Object.keys(c.input ?? {}))
    if (known.length && !known.includes(k))
      says(`${c.operation} takes no ${k} (it takes ${known.join(", ")})`);
  for (const k of op.input.required ?? [])
    if (!(k in (c.input ?? {}))) says(`${c.operation} needs ${k}: give it in call.input`);
  for (const k of Object.keys(c.save ?? {}))
    if (cellOf(p, k)?.kind !== "var") says(`it saves ${k}, which is no var cell`);
  const outcomes = s.outcomes ?? [];
  const on = (o: Outcome) => o.on ?? "done";
  const ways = new Set(outcomes.map(on));
  const codes = Object.keys(op.errors ?? {});
  for (const o of outcomes) {
    if (!WAYS.includes(on(o)) && !codes.includes(on(o)))
      says(
        `outcome ${o.event}: on is one of ${[...WAYS, ...codes].join(", ")}, not ${JSON.stringify(o.on)}`,
      );
    if (o.requires || o.check || o.counterExample)
      says(
        `outcome ${o.event}: a call's outcome has no requires, check or counterExample: code answers, and a decision after it tells what the answer means`,
      );
    if (o.tell && cellOf(p, o.tell)?.schema?.type !== "string")
      says(`outcome ${o.event} tells ${o.tell}, which is no string cell`);
    if (o.tell && on(o) === "done")
      says(`outcome ${o.event}: tell is for what went wrong; keep the answer with call.save`);
  }
  for (const x of new Set(outcomes.map(on)))
    if (outcomes.filter((o) => on(o) === x).length > 1)
      says(
        `two outcomes on ${x}: one way of ending has one event (a decision after it may branch)`,
      );
  if (!ways.has("done")) says(`no outcome for the call that worked ("on": "done", the default)`);
  if (!ways.has("unavailable") && !c.each)
    says(
      `no outcome with "on": "unavailable": where does the run go when ${op.system} stays down?`,
    );
  const open = codes.filter((x) => !ways.has(x));
  if (!c.each && !ways.has("refused") && (open.length || !codes.length))
    says(
      open.length
        ? `${c.operation} may refuse with ${open.join(", ")}: give each an outcome ("on": "${open[0]}"), or one for the rest ("on": "refused")`
        : `no outcome with "on": "refused": where does the run go when ${op.system} says no?`,
    );
  if (!c.each && op.repeat === "never" && !ways.has("unsure"))
    says(
      `nobody can tell whether ${c.operation} happened when its answer is lost: give an outcome with "on": "unsure"`,
    );
  if (c.each && !ways.has("partly"))
    says(`a call for each item needs an outcome with "on": "partly": some items were not done`);
  if (c.each && !c.itemKey) says(`a call for each item needs itemKey ("item.id")`);
  if (!c.each && ways.has("partly")) says(`"on": "partly" is for a call with each`);
  return out;
}

const listOf = (item: Json) => ({ type: "array", items: item });

/** The schemas a call's expressions are read with: its variables, and what the call itself gives them. */
function schemasOf(p: Process, reads: string[], ops: Operations, s: Step): Record<string, Json> {
  const op = ops.get(s.call!.operation)!;
  const out: Record<string, Json> = {};
  for (const r of reads) {
    const schema = cellOf(p, r)?.schema ?? paramOf(p, r)?.schema;
    if (schema) out[r] = schema;
  }
  if (!s.call!.each) return { ...out, result: op.output };
  const list = /^\s*(?:vars|params)\.(\w+)\s*$/.exec(s.call!.each)?.[1];
  const item = (list && out[list]?.items) ?? undefined;
  const one = { key: { type: "string" }, ...(item ? { item } : {}) };
  const text = { type: "string" };
  return {
    ...out,
    index: { type: "integer" },
    ...(item ? { item } : {}),
    results: listOf({ type: "object", properties: { ...one, result: op.output } }),
    failed: listOf({ type: "object", properties: { ...one, code: text, error: text } }),
  };
}

/** The call steps of a model written out as steps the rest of the compiler knows. */
export function expandCalls(
  m0: Model,
  ops: Operations | undefined,
): { model: Model; problems: string[] } {
  if (!hasCalls(m0))
    return {
      model: m0,
      problems: ops
        ? ["no step calls an operation of operations.json: what an operation does is a `call` step"]
        : [],
    };
  if (!ops)
    return { model: m0, problems: ["the model calls operations, and there is no operations.json"] };
  const problems: string[] = m0.roles
    .filter((r) => r.kind === "system")
    .map((r) => `role ${r.id}: an outside system is no role here, its operations are called`);
  for (const p of m0.processes)
    for (const s of p.steps)
      if (s.kind === "agent" && s.tools?.length)
        problems.push(`${p.name}/${s.id}: an agent of an automation has no tools: "tools": []`);
  for (const p of m0.processes)
    for (const s of p.steps) if (s.kind === "call") problems.push(...problemsOf(p, s, ops));
  if (problems.length) return { model: m0, problems };
  const m: Model = structuredClone(m0);
  m.roles.push({
    id: "code",
    kind: "agent",
    tier: "small",
    effort: "low",
    assumed: true,
    description: "The code that calls the outside systems.",
    src: "(engine) code calls the outside systems",
  });
  for (const p of m.processes) {
    // a call is reached again when a way leads from it back to it, its own tries later left out
    const plain: Process = {
      ...p,
      steps: p.steps.map((s) =>
        s.kind === "call" ? ({ ...s, kind: "agent", code: {} } as Step) : s,
      ),
    };
    const again = cyclicOf(plain);
    for (const s of [...p.steps]) {
      if (s.kind !== "call") continue;
      const c = s.call!;
      const op = ops.get(c.operation)!;
      const later = `${camel(s.id)}Later`;
      const wait = `${s.id}Pause`;
      const outcomes = s.outcomes ?? [];
      const byWay = (x: string) => outcomes.find((o) => (o.on ?? "done") === x);
      const texts = [c.each ?? "", c.itemKey ?? "", ...Object.values(c.input ?? {})];
      const round = again.has(s.id) ? `${camel(s.id)}Calls` : undefined;
      const reads = [
        ...new Set([
          ...(s.reads ?? []),
          ...readsIn([...texts, ...Object.values(c.save ?? {})]).filter(
            (r) => !(s.reads ?? []).some((x) => bare(x) === r),
          ),
          ...(round ? [`${round}?`] : []),
        ]),
      ];
      if (round) {
        p.cells ??= [];
        p.cells.push({
          name: round,
          kind: "var",
          schema: { type: "integer" },
          description: `How many calls of ${s.id} are settled.`,
          own: true,
        } as Cell);
      }
      const names = reads.map(bare);
      const schemas = schemasOf(p, names, ops, s);
      const params = names.filter((r) => paramOf(p, r) && !cellOf(p, r));
      const scope = { schemas, params };
      const says = (what: string, xs: Record<string, string>) =>
        problems.push(
          ...expressionProblems(xs, scope).map((x) => `${p.name}/${s.id}: call.${what}.${x}`),
        );
      says("input", c.input ?? {});
      says("save", c.save ?? {});
      if (c.each) says("each", { list: c.each, itemKey: c.itemKey ?? "index" });
      // what the stand-in plays: what the operation's own example answer would leave in the cells
      const vars: Record<string, Json> = {};
      for (const r of names) {
        if (r === round) continue;
        const prm = paramOf(p, r);
        vars[r] = cellOf(p, r) || !prm ? cellSample(p, r) : (prm.example ?? prm.default);
      }
      const answer = op.example?.output ?? sample(op.output, "result");
      const saved = (own: Record<string, Json>) => {
        try {
          return evaluate(c.save ?? {}, { ...scope, vars: { ...vars, ...own } });
        } catch (e) {
          problems.push(`${p.name}/${s.id}: call.save on a sample answer: ${(e as Error).message}`);
          return {};
        }
      };
      let done: Record<string, Json> = {};
      let partly: Record<string, Json> = {};
      if (!problems.length && c.each) {
        const items = (evaluate({ items: c.each }, { ...scope, vars }).items ?? []) as Json[];
        const all = items.map((item, index) => ({
          key: String(evaluate({ k: c.itemKey! }, { ...scope, vars: { ...vars, item, index } }).k),
          item,
          result: answer,
        }));
        done = saved({ results: all, failed: [] });
        const lost = all.slice(0, 1).map(({ key, item }) => ({
          key,
          item,
          code: Object.keys(op.errors ?? {})[0] ?? "unavailable",
          error: `${c.operation}: a sample refusal`,
        }));
        partly = saved({ results: all.slice(1), failed: lost });
      } else if (!problems.length) done = saved({ result: answer });
      const saves = Object.keys(c.save ?? {});
      const count = round ? { [round]: `(has(vars.${round}) ? vars.${round} : 0) + 1` } : undefined;
      const made: Outcome[] = outcomes.map((o) => {
        const way = o.on ?? "done";
        const { on: _on, tell, ...rest } = o;
        const good = way === "done" || way === "partly";
        const cells = good ? saves : tell ? [tell] : [];
        for (const [k, v] of Object.entries(o.example ?? {}))
          if (cells.includes(k))
            problems.push(...misfit(cellOf(p, k)?.schema, v, `${p.name}/${s.id}: example of ${k}`));
        const code = op.errors?.[way];
        const example = good
          ? { ...(way === "partly" ? partly : done), ...o.example }
          : tell
            ? { [tell]: `${c.operation}: ${code ?? `sample, ${way}`}`, ...o.example }
            : o.example;
        const set = { ...o.set, ...count };
        return {
          ...rest,
          requires: cells,
          ...(example ? { example } : {}),
          ...(Object.keys(set).length ? { set } : {}),
        };
      });
      for (const [k, v] of Object.entries(done))
        problems.push(
          ...misfit(cellOf(p, k)?.schema, v, `${p.name}/${s.id}: what call.save gives ${k}`),
        );
      made.push({
        event: later,
        description: `${op.system} did not answer, and the run comes back later.`,
        requires: [],
      });
      const tell: Record<string, string> = {};
      const codes: Record<string, string> = {};
      for (const o of outcomes) {
        if (o.tell) tell[o.event] = o.tell;
        if (op.errors?.[o.on ?? ""]) codes[o.on!] = o.event;
      }
      const code: Json = {
        operation: c.operation,
        input: c.input ?? {},
        ...(c.each ? { each: c.each, itemKey: c.itemKey } : {}),
        ...(saves.length ? { save: c.save } : {}),
        ...(Object.keys(tell).length ? { tell } : {}),
        events: {
          done: byWay("done")!.event,
          ...(byWay("partly") ? { partly: byWay("partly")!.event } : {}),
          ...(byWay("refused") ? { refused: byWay("refused")!.event } : {}),
          unavailable: (byWay("unavailable") ?? byWay("partly"))!.event,
          ...(byWay("unsure") ? { unsure: byWay("unsure")!.event } : {}),
          ...(Object.keys(codes).length ? { codes } : {}),
          later,
        },
        times: c.retry?.times ?? 5,
        schemas,
        ...(params.length ? { params } : {}),
        ...(round ? { round } : {}),
      };
      const { call: _call, ...rest } = s;
      Object.assign(rest, {
        kind: "agent",
        role: "code",
        brief: `Code calls \`${c.operation}\`: ${op.description} No model is asked.`,
        tools: [],
        reads,
        writes: [...new Set([...saves, ...Object.values(tell)])],
        outcomes: made,
        code,
        next: { ...s.next, [later]: wait, failed: wait },
      });
      p.steps[p.steps.indexOf(s)] = rest as Step;
      const back = `${camel(s.id)}Again`;
      p.steps.push({
        id: wait,
        kind: "wait",
        src: `(engine) ${op.system} did not answer`,
        description: `Wait before ${s.id} is tried again.`,
        outcome: `${c.retry?.every ?? "10m"} passed since ${op.system} did not answer.`,
        wait: {
          after: c.retry?.every ?? "10m",
          event: back,
          description: `${c.retry?.every ?? "10m"} passed: time to try ${op.system} again.`,
        },
        next: { [back]: s.id },
      } as Step);
      const ph = (p.phases ?? []).find((x) => x.steps.includes(s.id));
      ph?.steps.push(wait);
      // a phase is entered at its first step only
      if (ph && !phaseOf(p, s.id) && ph.steps[0] !== s.id && ph.steps[0] === wait)
        ph.steps.reverse();
    }
  }
  return { model: m, problems };
}

/** A call as its chart carries it: its events under the names the step now sends them (an end's own, model.ts). */
export function callSpecOf(s: Step): Json {
  const now = new Map((s.outcomes ?? []).map((o) => [o.as ?? o.event, o.event]));
  const named = (e: string) => now.get(e) ?? e;
  const { codes, ...events } = s.code.events;
  const values = (x: Record<string, string>) =>
    Object.fromEntries(Object.entries(x).map(([k, e]) => [k, named(e)]));
  return {
    ...s.code,
    ...(s.code.tell
      ? { tell: Object.fromEntries(Object.entries(s.code.tell).map(([e, c]) => [named(e), c])) }
      : {}),
    events: { ...values(events), ...(codes ? { codes: values(codes) } : {}) },
  };
}

/** What is wrong with what a call would send on a replayed path, whose values are exact. */
export function callFinding(s: Step, vars: Json, ops: Operations): string | undefined {
  const c = s.code as Json;
  const op = ops.get(c.operation);
  if (!op) return undefined;
  const scope = { schemas: c.schemas, params: c.params };
  try {
    const items = c.each
      ? ((evaluate({ items: c.each }, { ...scope, vars }).items ?? []) as Json[])
      : [undefined];
    for (const [index, item] of items.entries()) {
      const own = c.each ? { ...vars, item, index } : vars;
      const wrong = misfit(op.input, evaluate(c.input, { ...scope, vars: own }), "input");
      if (wrong.length) return `its input does not fit ${c.operation}: ${wrong.join("; ")}`;
    }
  } catch (e) {
    return `its input fails: ${(e as Error).message}`;
  }
  return undefined;
}

/** What starts the process, for the host (automation.json); its problems are the writer's. */
export function startProblems(m: Model, sample?: Json): string[] {
  const out: string[] = [];
  for (const [i, p] of m.processes.entries()) {
    const s = p.startsOn;
    if (!s) continue;
    if (i) out.push(`${p.name}: only the first process has startsOn`);
    for (const k of Object.keys(s.parameters ?? {}))
      if (!paramOf(p, k)) out.push(`${p.name}: startsOn fills ${k}, which is no parameter`);
    for (const x of p.parameters ?? [])
      if (x.default === undefined && !(x.name in (s.parameters ?? {})))
        out.push(`${p.name}: nothing gives ${x.name} a value: fill it in startsOn.parameters`);
    if (s.kind === "event" && !s.event) out.push(`${p.name}: startsOn needs the event's name`);
    if (s.kind === "schedule" && !s.every && !s.at)
      out.push(`${p.name}: startsOn a schedule needs every or at`);
    if (s.kind === "event" && !s.once)
      out.push(
        `${p.name}: startsOn needs once: what tells one event from another ("event.id"), so that a second delivery starts nothing`,
      );
    const exprs = { ...(s.parameters ?? {}), ...(s.once ? { once: s.once } : {}) };
    const wrong = expressionProblems(exprs, {});
    out.push(...wrong.map((x) => `${p.name}: startsOn.${x}`));
    if (!sample || wrong.length) continue;
    try {
      const given = evaluate(exprs, { vars: { event: sample } });
      for (const k of Object.keys(s.parameters ?? {}))
        out.push(...misfit(paramOf(p, k)?.schema, given[k], `${p.name}: startsOn gives ${k}`));
    } catch (e) {
      out.push(`${p.name}: startsOn on the sample event: ${(e as Error).message}`);
    }
  }
  return out;
}
