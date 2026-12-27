// Each generated path replayed through the engine's own table evaluation (compileTable, evaluateTable: the
// functions the rules layer uses), with no run: every hop must send the event its route says, else the path is
// dropped as not realizable by the generated data. A replayed path gets its checks from the exact values: the final
// variables (`vars`), what each form showed (`forms`), the children spawned (`children`), the headings of the files
// written (`files`). A form message, a write or a spawn whose expression fails is a finding about the model.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { GenPath } from "./artifacts.ts";
import { askIdOf, withdrawIdOf } from "./chart.ts";
import { countAt, type Json, type Model, type Process } from "./model.ts";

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
  return [...new Set(out)];
}

export function simulate(
  engine: Json,
  m: Model,
  raw: Lib,
  gen: GenPath[],
): { kept: GenPath[]; notes: string[]; findings: string[] } {
  const { normalizeChart, compileTable, chartVariableSchemas, evaluateTable, tableContext } =
    engine;
  const notes: string[] = [];
  const findings = new Set<string>();
  const root: Process = m.processes[0];
  const { chart } = normalizeChart(structuredClone(raw[root.name].chart));
  const manifest = raw[root.name].manifest;
  const varSchemas = chartVariableSchemas(chart);
  const leaves = leavesOf(chart);
  const tables: Record<string, Json> = {};
  for (const [k, leaf] of Object.entries(leaves)) {
    if (!leaf.table) continue;
    const { table } = compileTable({
      state: leaf,
      agent: !!leaf.agent,
      parameters: manifest.parameters,
      variables: varSchemas,
      constants: chart.constants,
    });
    if (table) tables[k] = table;
  }
  const defaults = Object.fromEntries(
    Object.entries(manifest.parameters?.properties ?? {})
      .map(([k, v]: [string, Json]) => [k, v.default])
      .filter(([, v]) => v !== undefined),
  );
  const kept: GenPath[] = [];
  for (const g of gen) {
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
    const childVisits: Record<string, number> = {};
    const childRoute: string[] = [];
    let spawned = 0;
    let reason = "";
    let broken: string | undefined;
    for (const ps of g.plan) {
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
        shared: {},
      };
      const ctx = () => tableContext(table, data);
      let expectNone = false;
      const step = root.steps.find((x) => x.id === ps.step)!;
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
        }
        data.forms[withdrawIdOf(step)] = { status: "answered", value: {}, reason: "" };
      } else if (step.kind === "form") {
        const id = askIdOf(step);
        // what the person is shown: an expression failing here fails the step in a real run
        for (const f of (table.entry.forms ?? []).filter((x: Json) => x.id === id)) {
          try {
            const text = (f.message ?? [])
              .map((part: Json) => (typeof part === "string" ? part : String(plain(part(ctx())))))
              .join("");
            const n = countAt(opened, id);
            const shown = Object.entries(data.vars)
              .filter(
                ([k, v]) =>
                  (typeof v === "string" || typeof v === "number") &&
                  String(v).length >= 3 &&
                  !String(v).includes("\n") &&
                  !(k in defaults) &&
                  !String(v).startsWith("/") &&
                  text.includes(String(v)),
              )
              .map(([, v]) => String(v));
            if (shown.length) forms[`${id}#${n}`] = [...new Set(shown)].slice(0, 4);
          } catch (e) {
            findings.add(
              `MESSAGE ${root.name}/${ps.step}: the form's message fails: ${String((e as Error).message).split("\n")[0]}`,
            );
          }
        }
        const a = ps.answer;
        data.forms[id] =
          ps.how === "deadline"
            ? { status: "expired", value: {}, reason: "" }
            : a?.decline
              ? { status: "declined", value: {}, reason: a.decline }
              : { status: "answered", value: a?.value ?? {}, reason: "" };
      } else if (leaf.agent) {
        if (ps.how === "failed") {
          reason = "";
          continue;
        }
        for (const [k, v] of Object.entries(ps.row?.outputs ?? {})) data.vars[k] = v;
        for (const [k, v] of Object.entries(ps.row?.files ?? {})) data.files[k] = String(v);
        expectNone = ps.how === "revise" || ps.how === "checkFailed";
      } else if (table.entry.spawn) {
        const sp = table.entry.spawn;
        try {
          const list = plain(sp.forEach(ctx())) as Json[];
          let n = 0;
          for (let i = 0; i < (list ?? []).length; i++) {
            const skip = sp.skipIf
              ? plain(sp.skipIf({ ...ctx(), item: list[i], index: BigInt(i) }))
              : false;
            if (!skip) n++;
          }
          // a skip reading the run's shared data (the results already there) is not known here: no count then
          const skipShared =
            /shared/.test(JSON.stringify(leaf.spawn?.skipIf ?? "")) && ps.visit > 1;
          if (skipShared || unknownCount.has(sp.process)) {
            unknownCount.add(sp.process);
            delete children[sp.process];
          } else children[sp.process] = (children[sp.process] ?? 0) + n;
          // the first child of this spawn (root.<k>, in spawn order) pins its looping states' visits
          if (n && ps.childVisits && !skipShared && !unknownCount.size)
            for (const [st, c] of Object.entries(ps.childVisits))
              childVisits[`root.${spawned + 1 + (ps.childAt ?? 0)}/${st}`] = c;
          if (n && ps.childRouteSteps && !skipShared && !unknownCount.size)
            for (const x of ps.childRouteSteps)
              childRoute.push(`root.${spawned + 1 + (ps.childAt ?? 0)}/${x}`);
          spawned += n;
          if (ps.how === "childFailed") {
            reason = "";
            continue;
          }
          data.children = Array.from({ length: n }, (_, k) => ({
            status: "done",
            end: ps.childEnds?.[k] ?? ps.childEnd ?? "",
          }));
        } catch (e) {
          findings.add(
            `SPAWN   ${root.name}/${ps.step}: the spawn's list fails: ${String((e as Error).message).split("\n")[0]}`,
          );
          broken = `${ps.step}: the spawn fails`;
          break;
        }
      } else if (table.entry.writes?.length) {
        for (const w of table.entry.writes) {
          try {
            if (w.when && !plain(w.when(ctx()))) continue;
            const path = String(plain(w.path(ctx())));
            const content = String(plain(w.content(ctx())));
            if (!w.shared) {
              files[path] = content;
              data.files[path] = content;
              // its headings, and lines carrying the run's data (a value some step wrote), as the path's file check
              const heads = content
                .split("\n")
                .filter((l) => /^#{1,4} \S/.test(l))
                .map((l) => `\n${l}`);
              const values = Object.values(data.vars).filter(
                (v) =>
                  typeof v === "string" && v.length >= 6 && !v.includes("\n") && !v.startsWith("/"),
              ) as string[];
              const lines = content
                .split("\n")
                .map((l) => l.trim())
                .filter(
                  (l) => l.length >= 12 && !/^#/.test(l) && values.some((v) => l.includes(v)),
                );
              // and the template's own literal lines (they hold whatever the data: a fixed note, a table header)
              const lits = literalLines(m, ps.step, path).filter((l) => content.includes(l));
              const checks = [
                ...new Set([...heads.slice(0, 6), ...lines.slice(0, 4), ...lits.slice(0, 4)]),
              ];
              if (checks.length) fileChecks[path] = checks;
            }
          } catch (e) {
            const msg = String((e as Error).message).split("\n")[0];
            if (!/shared/.test(msg))
              findings.add(
                `WRITE   ${root.name}/${ps.step}: a written file's expression fails: ${msg}`,
              );
            // a file made from the children's shared results: its headings and literal lines are still checked
            else {
              const st = root.steps.find((x) => x.id === ps.step);
              for (const f of st?.files ?? [])
                if (!f.shared && !f.path.includes("${")) {
                  const t = literalLines(m, ps.step, f.path, true);
                  if (t.length) fileChecks[f.path] = t.slice(0, 8);
                }
            }
          }
        }
      }
      const out = evaluateTable(table, data);
      const got = out.proposal?.event;
      if (expectNone ? got !== undefined && got !== ps.event : got !== ps.event) {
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
      const at = g.plan.find((x) => broken!.startsWith(`${x.step} `));
      const leaf = at ? leaves[at.step] : undefined;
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
      if (c.kind !== "var" || !(c.name in vars)) continue;
      const v = plain(vars[c.name]);
      if (
        v === undefined ||
        v === null ||
        (typeof v === "object" && !Array.isArray(v)) ||
        (Array.isArray(v) && v.some((x) => x && typeof x === "object"))
      )
        continue;
      if ((root.loops ?? []).some((l) => l.id === c.name)) continue;
      finalVars[c.name] = v;
    }
    const json = { ...g.json };
    delete json.vars;
    delete json.forms;
    delete json.children;
    delete json.files;
    const answers = json.answers;
    delete json.answers;
    const agentFiles = g.json.files ?? {};
    const allFiles = { ...agentFiles, ...fileChecks };
    if (Object.keys(forms).length) json.forms = forms;
    if (Object.keys(allFiles).length) json.files = allFiles;
    if (Object.keys(finalVars).length) json.vars = finalVars;
    if (Object.keys(children).length) json.children = children;
    if (Object.keys(childVisits).length) json.visits = { ...(json.visits ?? {}), ...childVisits };
    if (childRoute.length) json.route = [...json.route, ...childRoute];
    json.answers = answers;
    kept.push({ ...g, json });
  }
  return { kept, notes, findings: [...findings] };
}
