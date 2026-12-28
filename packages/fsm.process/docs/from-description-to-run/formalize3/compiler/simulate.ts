// Each generated path replayed through the engine's own table evaluation (compileTable, evaluateTable: the
// functions the rules layer uses), with no run: every hop must send the event its route says, else the path is
// dropped as not realizable by the generated data. A replayed path gets its checks from the exact values: the final
// variables (`vars`), what each form showed (`forms`), the children spawned (`children`), the headings of the files
// written (`files`). A form message, a write or a spawn whose expression fails is a finding about the model.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Operations } from "../../../automation/engine/operations.ts";
import { type GenPath, type Given, givenTo, type PlanStep, UNTOLD, untold } from "./artifacts.ts";
import { callFinding } from "./calls.ts";
import { askIdOf, withdrawIdOf } from "./chart.ts";
import {
  asChildren,
  type Child,
  failedReason,
  type Played,
  playChildren,
  refusal,
  wentOf,
} from "./children.ts";
import { countAt, cyclicOf, type Json, type Model, type Process, type Step } from "./model.ts";

type Lib = Record<string, { chart: Json; manifest: Json }>;

export async function loadEngine(skillScripts: string, cache: string): Promise<Json> {
  process.env.ENGINE_CACHE ??= cache;
  const mod = await import(pathToFileURL(join(skillScripts, "engine.mjs")).href);
  return mod.loadEngine();
}

const leavesOf = (chart: Json): Record<string, Json> => {
  const out: Record<string, Json> = {};
  const walk = (s: Json) => {
    if (!s.states?.length) out[s.key] = s;
    for (const c of s.states ?? []) walk(c);
  };
  walk(chart);
  return out;
};

const plain = (v: unknown): unknown =>
  typeof v === "bigint"
    ? Number(v)
    : Array.isArray(v)
      ? v.map(plain)
      : v && typeof v === "object"
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]))
        : v;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(plain(b));

/** Every text in a value: itself, a list's items, an object's fields. */
const stringsIn = (v: unknown): string[] =>
  typeof v === "string"
    ? [v]
    : v && typeof v === "object"
      ? Object.values(v).flatMap(stringsIn)
      : [];

/** A path whose decision (the hop `at`) goes another way than planned: `event`, on the data the path itself made. */
export type Stray = { path: string; at: number; step: string; event: string };

/** A decision's event on the given variables, from the engine's table (undefined when its rules cannot tell). */
export function decider(
  engine: Json,
  raw: Lib,
): (process: string, step: string, vars: Json) => string | undefined {
  const { normalizeChart, compileTable, chartVariableSchemas, evaluateTable } = engine;
  const cache = new Map<string, Json>();
  return (process, step, vars) => {
    const key = `${process}/${step}`;
    if (!cache.has(key)) {
      const { chart } = normalizeChart(structuredClone(raw[process].chart));
      const leaf = leavesOf(chart)[step];
      // which rule holds is asked, not what it sets: a set may read a cell the caller does not know
      for (const r of leaf?.table ?? []) {
        delete r.set;
        delete r.reason;
      }
      const t = leaf?.table
        ? compileTable({
            state: leaf,
            agent: false,
            parameters: raw[process].manifest.parameters,
            variables: chartVariableSchemas(chart),
            constants: chart.constants,
          }).table
        : undefined;
      cache.set(key, t);
    }
    const table = cache.get(key);
    if (!table) return undefined;
    try {
      const out = evaluateTable(table, {
        vars: { ...vars },
        files: {},
        forms: {},
        children: [],
        state: { visit: 1, enteredAt: 0, key: step, reason: "" },
        shared: {},
      });
      return out.proposal?.event;
    } catch {
      return undefined;
    }
  };
}

/** Every process's leaves and their compiled tables. */
function tablesOf(engine: Json, raw: Lib) {
  const { normalizeChart, compileTable, chartVariableSchemas } = engine;
  const out: Record<string, { leaves: Record<string, Json>; tables: Record<string, Json> }> = {};
  for (const [name, { chart: source, manifest }] of Object.entries(raw)) {
    const { chart } = normalizeChart(structuredClone(source));
    const leaves = leavesOf(chart);
    const tables: Record<string, Json> = {};
    for (const [k, leaf] of Object.entries(leaves)) {
      if (!leaf.table) continue;
      const { table } = compileTable({
        state: leaf,
        agent: !!leaf.agent,
        parameters: manifest.parameters,
        variables: chartVariableSchemas(chart),
        constants: chart.constants,
      });
      // the compiled table holds functions: what its rules read is told by their text
      if (table) tables[k] = { ...table, says: { rules: leaf.table, spawn: leaf.spawn } };
    }
    out[name] = { leaves, tables };
  }
  return out;
}

/** The lines of a write's template outside every \${…}: headings (with `heads`) and fixed text of 12 characters or more. */
function literalLines(m: Model, step: string, path: string, heads = false): string[] {
  const st = m.processes[0].steps.find((x) => x.id === step);
  const f = (st?.files ?? []).find((x) => x.path === path);
  if (!f) return [];
  const segs = f.content.split(/\$\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/);
  const out: string[] = [];
  for (const seg of segs) {
    const ls = seg.split("\n");
    // only whole lines: the first and last parts of a segment may continue an expression's value
    for (let i = 1; i < ls.length - 1; i++) {
      const l = ls[i].trim();
      if (/^#{1,4} \S/.test(l)) {
        if (heads) out.push(`\n${l}`);
      } else if (l.length >= 12) out.push(l);
    }
  }
  // the texts an expression chooses between (the caller keeps the one the content holds)
  for (const x of f.content.matchAll(/\$\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g))
    for (const t of x[0].matchAll(/[?:+]\s*"((?:[^"\\]|\\.)*)"/g)) {
      const l = t[1].split("\\n").reduce((a, b) => (b.length > a.length ? b : a), "");
      if (l.length >= 12 && !l.includes("\\") && (heads || !/^#/.test(l))) out.push(l);
    }
  return [...new Set(out)];
}

type Checks = {
  visits: Record<string, number>;
  route: string[];
  forms: Record<string, string[]>;
  files: Record<string, string[]>;
};

/** What a run's children must show: the route of the one the path is about, the parent's data in a form, the results. */
function childChecks(
  s: Step,
  ps: PlanStep,
  played: Played,
  spawned: number,
  m: Model,
  before: Record<string, string>,
  out: Checks,
) {
  if (ps.how === "childFailed") return;
  const at = ps.childAt ?? 0;
  for (const [k, c] of played.children.entries()) {
    const id = `root.${spawned + 1 + k}`;
    // how often each child, and each child of a child, went round its loops: nothing else tells some paths apart
    for (const x of [c, ...c.kids])
      for (const st of cyclicOf(m.processes.find((y) => y.name === x.process)!))
        out.visits[`${x.id}/${st}`] = x.visits[st] ?? 0;
    if (k === at) {
      // a step a check sends back is entered again without its send-back in the route
      if (ps.childAt !== undefined)
        out.route.push(...c.route.filter((x) => !x.endsWith(":revise")).map((x) => `${id}/${x}`));
      // what the path is about may stand one level further down
      const t = ps.child?.target;
      const kid = c.kids.find(
        (x) => x.process === t?.process && x.route.includes(`${t?.step}:${t?.event}`),
      );
      const deep = kid
        ? [...c.kids.filter((y) => kid.id.startsWith(`${y.id}.`)), kid]
        : ps.childAt === undefined
          ? []
          : c.kids.slice(0, 3);
      for (const x of deep)
        out.route.push(...x.route.filter((y) => !y.endsWith(":revise")).map((y) => `${x.id}/${y}`));
    }
    if (k === at || k === 0)
      for (const [f, v] of Object.entries(c.forms).slice(0, 4)) out.forms[`${id}/${f}`] = v;
  }
  for (const [path, text] of Object.entries(played.shared)) {
    if (before[path] === text) continue;
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length >= 3);
    if (lines.length) out.files[`shared/${path}`] = [...new Set(lines)].slice(0, 2);
  }
}

export function simulate(
  engine: Json,
  m: Model,
  raw: Lib,
  gen: GenPath[],
  ops?: Operations,
): { kept: GenPath[]; notes: string[]; findings: string[]; strayed: Stray[]; refused: Stray[] } {
  const { evaluateTable, evaluateEntry, tableContext } = engine;
  const notes: string[] = [];
  const findings = new Set<string>();
  const root: Process = m.processes[0];
  const manifest = raw[root.name].manifest;
  const all = tablesOf(engine, raw);
  const { leaves, tables } = all[root.name];
  const tableOf = (p: string, s: string) => all[p]?.tables[s];
  const defaults = Object.fromEntries(
    Object.entries(manifest.parameters?.properties ?? {})
      .map(([k, v]: [string, Json]) => [k, v.default])
      .filter(([, v]) => v !== undefined),
  );
  const kept: GenPath[] = [];
  const strayed: Stray[] = [];
  // a form that takes no such answer for what the path had written before it
  const refused: Stray[] = [];
  // the ways the children of the kept paths went
  const shown: Child[] = [];
  const isShown = ({ process, target }: NonNullable<GenPath["shows"]>) =>
    shown
      .flatMap((c) => [c, ...c.kids])
      .some(
        (c) =>
          c.process === process &&
          (!target.clock || c.late.includes(`${process}/${target.step}`)) &&
          c.route.filter((x) => x === `${target.step}:${target.event}`).length >= target.times &&
          !c.route.includes(`${target.step}:${target.avoid}`),
      );
  for (const g of gen) {
    if (g.shows && isShown(g.shows)) continue;
    const sent: Child[] = [];
    const vars: Json = { ...defaults, ...(g.json.params ?? {}) };
    for (const [k, v] of Object.entries(vars))
      if (typeof v === "string" && v.startsWith("$FIXTURES"))
        vars[k] = v.replace("$FIXTURES", "/fixtures");
    const files: Record<string, string> = {};
    const forms: Record<string, string[]> = {};
    const opened: Record<string, number> = {};
    const children: Record<string, number> = {};
    const fileChecks: Record<string, string[]> = {};
    const unknownCount = new Set<string>();
    const checks: Checks = { visits: {}, route: [], forms: {}, files: {} };
    let shared: Record<string, string> = {};
    const answers: Json[] = [];
    const given: Given = {};
    let spawned = 0;
    let against = 0;
    let reason = "";
    let broken: string | undefined;
    let now: (typeof g.plan)[number] | undefined;
    for (const ps of g.plan) {
      now = ps;
      const table = tables[ps.step];
      const leaf = leaves[ps.step];
      if (!table) {
        broken = `${ps.step}: no table`;
        break;
      }
      const data: Json = {
        vars: { ...vars },
        files: { ...files },
        forms: {},
        children: [],
        state: { visit: ps.visit, enteredAt: 0, key: ps.step, reason },
        shared,
      };
      const ctx = () => tableContext(table, data);
      let expectNone = false;
      const step = root.steps.find((x) => x.id === ps.step)!;
      if (ps.answer) answers.push(ps.answer);
      if (ps.how === "wait") {
        // the clock sends it: no rule does
        reason = "";
        continue;
      }
      if (ps.how === "withdraw") {
        if (step.kind === "form") countAt(opened, askIdOf(step));
        if (step.spawn) {
          // its children are still at work, and how many were made by then is not known
          data.children = [{ status: "running", end: "" }];
          unknownCount.add(step.spawn.process);
          delete children[step.spawn.process];
          // each was started, so the next step's children are numbered after them
          spawned += evaluateEntry(table, data).spawns.length;
        }
        data.forms[withdrawIdOf(step)] = { status: "answered", value: {}, reason: "" };
      } else if (step.kind === "form") {
        const id = askIdOf(step);
        // what the person is shown: an expression failing here fails the step in a real run
        for (const f of (table.entry.forms ?? []).filter((x: Json) => x.id === id)) {
          try {
            // the values shown, not the template's own words, which may hold a value by chance
            const text = (f.message ?? [])
              .map((part: Json) => (typeof part === "string" ? "\n" : String(plain(part(ctx())))))
              .join("");
            const n = countAt(opened, id);
            const shown = Object.entries(data.vars)
              .filter(
                ([k, v]) =>
                  (typeof v === "string" || typeof v === "number") &&
                  String(v).length >= 3 &&
                  !untold(v) &&
                  !String(v).includes("\n") &&
                  !(k in defaults) &&
                  !String(v).startsWith("/") &&
                  text.includes(String(v)),
              )
              .map(([, v]) => String(v));
            // and of each document it shows, the line that tells this round's from another's
            const lines = Object.values(data.files).flatMap((f) => {
              const own = String(f)
                .split("\n")
                .map((l) => l.trim())
                .filter((l) => l.length >= 8 && !/^[#|<{[-]/.test(l) && text.includes(l));
              return [own.find((l) => /^Round \d/.test(l)) ?? own[0] ?? []].flat();
            });
            const checks = [...new Set([...new Set(shown)].slice(0, 4).concat(lines.slice(0, 2)))];
            if (checks.length) forms[`${id}#${n}`] = checks;
          } catch (e) {
            findings.add(
              `MESSAGE ${root.name}/${ps.step}: the form's message fails: ${String((e as Error).message).split("\n")[0]}`,
            );
          }
        }
        const a = ps.answer;
        const no = a && refusal(step, a);
        if (no) {
          broken = `${ps.step}: ${no}`;
          break;
        }
        for (const f of (table.entry.forms ?? []).filter((x: Json) => x.id === id))
          for (const [field, proposed] of a?.value ? (f.defaults ?? []) : []) {
            let v: unknown;
            try {
              v = plain(proposed(ctx()));
            } catch {
              continue; // a form without that one is still a form: the run itself says what fails
            }
            if (v !== undefined && v !== null && v !== "" && !same(v, a.value[field])) against++;
          }
        data.forms[id] =
          ps.how === "deadline"
            ? { status: "expired", value: {}, reason: "" }
            : a?.decline
              ? { status: "declined", value: {}, reason: a.decline }
              : { status: "answered", value: a?.value ?? {}, reason: "" };
      } else if (leaf.agent) {
        if (ps.how === "failed") {
          reason = failedReason(ps.row);
          continue;
        }
        given[`root/${ps.step}#${ps.visit}`] = givenTo(m, root, step, { vars, files, reason });
        const sends = step.code && ops && callFinding(step, vars, ops);
        if (sends) findings.add(`CALL    ${root.name}/${ps.step}: ${sends}`);
        for (const [k, v] of Object.entries(ps.row?.outputs ?? {})) data.vars[k] = v;
        for (const [k, v] of Object.entries(ps.row?.files ?? {})) data.files[k] = String(v);
        expectNone = ps.how === "revise" || ps.how === "checkFailed";
      } else if (table.entry.spawn) {
        const plan = evaluateEntry(table, data);
        if (plan.problems.length) {
          findings.add(
            `SPAWN   ${root.name}/${ps.step}: the spawn's list fails: ${plan.problems[0].split("\n")[0]}`,
          );
          broken = `${ps.step}: the spawn fails`;
          break;
        }
        const played = playChildren(engine, tableOf, m, g, ps, plan.spawns, shared, spawned + 1);
        if (played.stuck) {
          broken = `${ps.step}: ${played.stuck}`;
          break;
        }
        // the run counts every instance of a process, those a child started too
        for (const c of played.children)
          for (const { process } of [c, ...c.kids])
            if (!unknownCount.has(process)) children[process] = (children[process] ?? 0) + 1;
        if (!played.children.length) children[step.spawn!.process] ??= 0;
        for (const c of played.children) answers.push(...c.answers);
        Object.assign(given, played.given);
        g.late = [...(g.late ?? []), ...played.children.flatMap((c) => c.late)];
        sent.push(...played.children);
        if (!unknownCount.size) childChecks(step, ps, played, spawned, m, shared, checks);
        spawned += plan.spawns.length;
        if (ps.how === "childFailed") {
          reason = UNTOLD;
          continue;
        }
        shared = played.shared;
        data.shared = shared;
        data.children = asChildren(played.children);
      } else if (table.entry.writes?.length) {
        for (const w of table.entry.writes) {
          try {
            if (w.when && !plain(w.when(ctx()))) continue;
            const path = String(plain(w.path(ctx())));
            const content = String(plain(w.content(ctx())));
            if (w.shared) {
              shared = { ...shared, [path]: content };
              data.shared = shared;
            } else {
              files[path] = content;
              data.files[path] = content;
              // its headings, and lines carrying the run's data (a value some step wrote), as the path's file check
              const heads = content
                .split("\n")
                .filter((l) => /^#{1,4} \S/.test(l))
                .map((l) => `\n${l}`);
              // the items of a list too: which ticket stands in the file, not only that there are some
              const values = Object.values(data.vars)
                .flatMap(stringsIn)
                .filter((v) => v.length >= 6 && !v.includes("\n") && !v.startsWith("/"));
              const lines = content
                .split("\n")
                .map((l) => l.trim())
                .filter(
                  (l) =>
                    l.length >= 12 &&
                    !/^#/.test(l) &&
                    !l.includes(UNTOLD) &&
                    values.some((v) => l.includes(v)),
                );
              // the first full line of each shared result the file takes in
              const taken = Object.values(shared).flatMap((x) =>
                x
                  .split("\n")
                  .map((l) => l.trim())
                  .filter((l) => l.length >= 6 && !l.startsWith("#") && content.includes(l))
                  .slice(0, 1),
              );
              // and the template's own literal lines (they hold whatever the data: a fixed note, a table header)
              const lits = literalLines(m, ps.step, path).filter((l) => content.includes(l));
              const checks = [
                ...new Set([
                  ...heads.slice(0, 6),
                  ...lines.slice(0, 6),
                  ...lits.slice(0, 4),
                  ...taken.slice(0, 4),
                ]),
              ];
              if (checks.length) fileChecks[path] = checks;
            }
          } catch (e) {
            const msg = String((e as Error).message).split("\n")[0];
            findings.add(
              `WRITE   ${root.name}/${ps.step}: a written file's expression fails: ${msg}`,
            );
          }
        }
      }
      const out = evaluateTable(table, data);
      const got = out.proposal?.event;
      if (expectNone ? got !== undefined && got !== ps.event : got !== ps.event) {
        if (step.kind === "decision" && got)
          strayed.push({ path: g.name, at: g.plan.indexOf(ps), step: ps.step, event: got });
        if (step.kind === "form" && ps.how === "answer")
          refused.push({ path: g.name, at: g.plan.indexOf(ps), step: ps.step, event: ps.event });
        broken = `${ps.step} sends ${got ?? "nothing"}, not ${ps.event}${out.failure ? ` (${String(out.failure).slice(0, 120)})` : ""}`;
        break;
      }
      if (leaf.agent && !expectNone) {
        ps.simVars = plain(data.vars) as Json;
        ps.simFiles = { ...data.files };
      }
      for (const [k, v] of Object.entries(data.vars)) vars[k] = v;
      for (const [k, v] of Object.entries(data.files)) files[k] = v as string;
      for (const [k, v] of Object.entries(out.proposal?.assign ?? {})) vars[k] = v;
      reason = String(out.proposal?.facts?.reason ?? "");
    }
    if (broken) {
      const at = now && broken.startsWith(`${now.step} `) ? now : undefined;
      const leaf = at ? leaves[at.step] : undefined;
      if (leaf?.agent && ["revise", "checkFailed"].includes(at!.how))
        findings.add(
          `EXAMPLE ${root.name}/${at!.step}: the check accepts the counterExample of its first outcome: give one it must refuse, or repair the check (${broken})`,
        );
      if (leaf?.agent && at!.how === "outcome")
        findings.add(
          `EXAMPLE ${root.name}/${at!.step}: the stand-in for ${at!.event}, sampled from the output schemas, fails its own rule: give the outcome an example that passes its check (${broken})`,
        );
      notes.push(`path ${g.name} dropped: not realizable by the generated data (${broken})`);
      continue;
    }
    // exact checks
    const finalVars: Json = {};
    for (const c of root.cells ?? []) {
      if (c.kind !== "var" || c.own || !(c.name in vars)) continue;
      const v = plain(vars[c.name]);
      if (v === undefined || v === null || untold(v)) continue;
      if ((root.loops ?? []).some((l) => l.id === c.name)) continue;
      finalVars[c.name] = v;
    }
    const json = { ...g.json };
    delete json.vars;
    delete json.forms;
    delete json.children;
    delete json.files;
    delete json.answers;
    const agentFiles = g.json.files ?? {};
    const allFiles = { ...agentFiles, ...fileChecks, ...checks.files };
    Object.assign(forms, checks.forms);
    if (Object.keys(forms).length) json.forms = forms;
    if (Object.keys(allFiles).length) json.files = allFiles;
    if (Object.keys(finalVars).length) json.vars = finalVars;
    if (Object.keys(children).length) json.children = children;
    if (Object.keys(checks.visits).length)
      json.visits = { ...(json.visits ?? {}), ...checks.visits };
    if (checks.route.length) json.route = [...json.route, ...checks.route];
    json.answers = answers;
    shown.push(...sent);
    const went = [
      ...g.plan.map((x) => `${root.name}/${x.step}:${x.event}`),
      ...sent.flatMap(wentOf),
    ];
    kept.push({ ...g, json, went, given, ...(against ? { against } : {}) });
  }
  return { kept, notes, findings: [...findings], strayed, refused };
}
