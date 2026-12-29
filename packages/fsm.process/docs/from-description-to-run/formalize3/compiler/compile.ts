#!/usr/bin/env node
// The Formalize3 compiler: one intermediate model (model.json, model.schema.json) → a process library.
//   node compile.ts <model.json> <work>            check the model, then write <work>/processes, paths, fixtures,
//                                                  MAPPING.md and logs/compile.json (the same model: the same bytes)
//   node compile.ts --check <model.json>           only the model's problems (schema, semantics), one per line
//   node compile.ts --report <model.json> <work>   RESULT.md from the model and <work>/logs (after check.sh ran)
// Exit 1 on a model problem: nothing is written then.
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Operations } from "../../../automation/engine/operations.ts";
import { unprovenOf } from "./acceptance.ts";
import {
  answerValue,
  askedAgain,
  defaultRows,
  fixtures,
  type GenPath,
  generatePaths,
  outcomeRow,
  promptOf,
} from "./artifacts.ts";
import { expandCalls, hasCalls, loadEvent, loadOperations, startProblems } from "./calls.ts";
import {
  allReads,
  askIdOf,
  compileProcess,
  keepAccepted,
  keepSent,
  prunePhases,
  treeOf,
} from "./chart.ts";
import { fill, spawnsOf } from "./children.ts";
import { mappingMd } from "./docs.ts";
import { explore } from "./explore.ts";
import { findingsOf, listedOf, readLogs } from "./findings.ts";
import {
  cellOf,
  giveExports,
  type Json,
  listAt,
  type Model,
  modelProblems,
  movesOf,
  normalizeEvents,
  type Process,
  paramOf,
  placeCancel,
  readsOf,
  type Step,
  settle,
  settleChildren,
  settleDeadlines,
  settleFailures,
  spreadStops,
  stepOf,
  stopProblems,
} from "./model.ts";
import { reviewReport, reviewsOf } from "./review.ts";
import {
  asGivenRoute,
  cellSample,
  durationMs,
  laterRoutes,
  mustWritten,
  sameWay,
  sentBackRoute,
  setChildCanFail,
  setDecides,
  strayRoute,
  withChild,
} from "./routes.ts";
import { validateSchema } from "./schema-check.ts";
import { timersOf } from "./short.ts";
import { decider, loadEngine, simulate } from "./simulate.ts";
import { weave, wovenFindings } from "./weave.ts";

const here = dirname(fileURLToPath(import.meta.url));
const SKILL_SCRIPTS =
  process.env.F3_SKILL_SCRIPTS ??
  join(here, "../../../../../../.claude/skills/fsm-process-from-description/scripts");
const json = (x: Json) => `${JSON.stringify(x, null, 2)}\n`;
let simFindings: string[] = [];

/** The operations the loaded model calls. */
let ops: Operations | undefined;

export function loadModel(file: string): { model?: Model; problems: string[] } {
  let written: Model;
  try {
    written = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return { problems: [`model.json does not parse: ${(e as Error).message}`] };
  }
  const schema = JSON.parse(readFileSync(join(here, "../model.schema.json"), "utf8"));
  const sp = validateSchema(schema, written);
  const problems = sp.map((x) => `schema: ${x}`);
  // everything that can be said of the model is said at once; past a wrong shape, a check may stumble
  const past = <T>(f: () => T, none: T): T => {
    if (!problems.length) return f();
    try {
      return f();
    } catch {
      return none;
    }
  };
  problems.push(...past(() => stopProblems(written), []));
  ops = loadOperations(file);
  const calls = past(() => expandCalls(written, ops), { model: written, problems: [] });
  problems.push(...calls.problems, ...past(() => startProblems(written, loadEvent(file)), []));
  if (calls.problems.length) return { problems };
  const woven = past(() => weave(calls.model), { model: calls.model, problems: [] });
  problems.push(...woven.problems);
  const model = past(() => spreadStops(woven.model), woven.model);
  problems.push(...past(() => modelProblems(model), []));
  if (!problems.length) return { model, problems };
  // the library is not compiled from it: what the model alone shows of the later checks
  const data = past(() => dataFindings(model), []);
  const logs = { compile: JSON.stringify({ data }), strict: "", setup: "", summary: "none" };
  const later = past(() => findingsOf(model, logs).filter((x) => x.to === "writer"), []);
  problems.push(...later.map((x) => `[${x.id}] ${x.text}`));
  return { model, problems };
}

/** Advisory findings: a read not written on every route into its reader, a phase whose steps share no cell. */
export function dataFindings(m: Model): string[] {
  const out: string[] = [];
  for (const p of m.processes) {
    const must = mustWritten(p);
    const params = new Set((p.parameters ?? []).map((x) => x.name));
    for (const s of p.steps)
      for (const r of allReads(p, s)) {
        if (r.optional || params.has(r.name) || !cellOf(p, r.name)) continue;
        if (!must.get(s.id)?.has(r.name))
          out.push(
            `DATA    ${p.name}/${s.id}: reads ${r.name}, which some route into it has not written (write it earlier, or mark the read optional: "${r.name}?")`,
          );
      }
    // an agent held to a value it was never told can only guess it, and its stand-in answers with a gap
    for (const s of p.steps.filter((x) => x.kind === "agent")) {
      const known = new Set([
        ...(s.reads ?? []).map((r) => r.replace(/\?$/, "")),
        ...(s.writes ?? []),
      ]);
      const asked = new Set<string>();
      for (const o of s.outcomes ?? []) {
        for (const x of (o.check ?? "").matchAll(/\b(?:params|vars)\.(\w+)/g)) asked.add(x[1]);
        for (const x of JSON.stringify([o.example, o.counterExample]).matchAll(
          /\{\{inputs\.(\w+)\}\}/g,
        ))
          asked.add(x[1]);
      }
      for (const name of asked)
        if (!known.has(name))
          out.push(
            `DATA    ${p.name}/${s.id}: its answer is checked against ${name}, or its example uses it, but the agent is not given it: add "${name}" to its reads`,
          );
    }
    // a form shown before the cell is there: every path that comes to it stops
    for (const s of p.steps)
      for (const r of readsOf(p, s)) {
        if (!r.optional || params.has(r.name) || must.get(s.id)?.has(r.name)) continue;
        const at = new RegExp(`\\bvars\\.${r.name}\\b`);
        // a condition of any kind may guard it: only a bare use is sure to stop
        const bare = (x: string) => at.test(x) && !/\?|\bhas\(|&&/.test(x);
        const texts = Object.entries(s.form?.defaults ?? {}).map(([k, x]) => [k, [x]] as const);
        const inMessage = [...(s.form?.message ?? "").matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1]);
        for (const [k, xs] of [...texts, ["message", inMessage] as const])
          if (xs.some((x) => typeof x === "string" && bare(x)))
            out.push(
              `DATA    ${p.name}/${s.id}: its ${k === "message" ? "message" : `default for ${k}`} uses vars.${r.name}, which it reads as "${r.name}?" and may not be there yet: \`has(vars.${r.name}) ? … : ""\``,
            );
      }
    const t = treeOf(p);
    for (const ph of p.phases ?? []) {
      const leaves = p.steps.filter((s) => {
        for (let c = t.containerOf.get(s.id); c; c = t.containerOf.get(c))
          if (c === ph.id) return true;
        return false;
      });
      const used = (s: (typeof leaves)[0]) =>
        new Set([...allReads(p, s).map((x) => x.name), ...(s.writes ?? [])]);
      const shared = (p.cells ?? []).filter(
        (c) => leaves.filter((s) => used(s).has(c.name)).length >= 2,
      );
      if (!shared.length)
        out.push(
          `PHASE   ${p.name}/${ph.id}: its steps share no cell: drop the phase (a group shares data, not a topic)`,
        );
    }
  }
  return out;
}

function writeTree(root: string, files: Record<string, string>) {
  for (const [rel, text] of Object.entries(files)) {
    const f = join(root, rel);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, text);
  }
}

/** A text parameter the process itself tests for being empty may be left out: without a default the run is refused. */
function mayBeLeftOut(p: Process): Process {
  const text = JSON.stringify([p.steps, p.ends]);
  const tested = (name: string) =>
    new RegExp(`(?<![\\w.])(?:trim\\()?params\\.${name}\\)? *[!=]= *(?:\\\\"){2}`).test(text);
  const parameters = (p.parameters ?? []).map((x) =>
    x.default === undefined && x.schema.type === "string" && tested(x.name)
      ? { ...x, default: "" }
      : x,
  );
  return p.parameters ? { ...p, parameters } : p;
}

/**
 * A cell an outcome sets and no outcome asks the agent for is the outcome's, though the model lists it among what the
 * step writes: declared as the agent's output, the agent could write it over (the engine's A2).
 */
function ownOutputs(p: Process): Process {
  const steps = p.steps.map((s) => {
    if (s.kind !== "agent" || !s.writes?.length) return s;
    const set = new Set((s.outcomes ?? []).flatMap((o) => Object.keys(o.set ?? {})));
    const asked = new Set((s.outcomes ?? []).flatMap((o) => o.requires ?? []));
    const text = JSON.stringify(s.outcomes ?? []);
    const read = (w: string) => new RegExp(`\\boutputs\\.${w}\\b`).test(text);
    return { ...s, writes: s.writes.filter((w) => !set.has(w) || asked.has(w) || read(w)) };
  });
  return { ...p, steps };
}

/** The path real agents are tried on: one that ends well and on which each of them can do its work. */
export function realPath(m: Model, paths: GenPath[], asGiven?: string): GenPath | undefined {
  const root = m.processes[0];
  // the route a real agent takes from the example parameters: every agent hop its first outcome (the guide asks the
  // writer to put first the outcome those parameters lead to), else the first success route
  const success = paths.filter((g) =>
    root.ends.some((e) => e.event === g.json.expect && e.success !== false),
  );
  // the children's agents too: a path on which one is to fail has no answer for the run in which it works
  const first = new Map<string, string | undefined>(
    m.processes.flatMap((p) =>
      p.steps
        .filter((s) => s.kind === "agent")
        .map((s) => [`${p.name}/${s.id}`, s.outcomes?.[0]?.event] as const),
    ),
  );
  const firstOutcomes = (g: (typeof success)[0]) =>
    (g.went ?? []).every((x) => {
      const [step, event] = x.split(":");
      return !first.has(step) || first.get(step) === event;
    });
  const baseParams = (g: (typeof success)[0]) =>
    (root.parameters ?? []).every(
      (prm) =>
        prm.example === undefined ||
        JSON.stringify(g.json.params?.[prm.name]) === JSON.stringify(prm.example),
    );
  // a person who overrules what the work before proposed may ask for what the example's files do not hold
  const agreed = success.filter((g) => !g.against && firstOutcomes(g));
  const agents = new Map<string, string[]>(
    m.processes.flatMap((p) =>
      p.steps
        .filter((s) => s.kind === "agent")
        .map((s) => [`${p.name}/${s.id}`, (s.outcomes ?? []).map((o) => o.event)] as const),
    ),
  );
  const allWork = (g: (typeof success)[0]) =>
    (g.went ?? []).every((x) => {
      const [step, event] = x.split(":");
      return agents.get(step)?.includes(event) ?? true;
    });
  return (
    success.find((g) => g.name === asGiven && !g.against && allWork(g)) ??
    agreed.find((g) => g.name === asGiven) ??
    agreed.find(baseParams) ??
    success.find((g) => g.name === asGiven && firstOutcomes(g)) ??
    success.find((g) => firstOutcomes(g) && baseParams(g)) ??
    success.find((g) => g.name === asGiven) ??
    success.find(firstOutcomes) ??
    success.find(baseParams) ??
    success[0]
  );
}

/** A text field whose example is a day is a date, though the model does not say so: a later round gives a later one. */
function datedFields(p: Process): Process {
  const day = (x: unknown) => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
  const steps = p.steps.map((s) =>
    s.form?.fields?.some((f) => !f.format && !f.enum && day(f.example))
      ? {
          ...s,
          form: {
            ...s.form,
            fields: s.form.fields.map((f) =>
              !f.format && !f.enum && day(f.example) ? { ...f, format: "date" as const } : f,
            ),
          },
        }
      : s,
  );
  return { ...p, steps };
}

type Raw = Record<string, { chart: Json; manifest: Json }>;
type Proven = { gen: { paths: GenPath[]; notes: string[] }; asGiven?: string };

/** The paths of a library whose storylines run side by side: walks of the engine itself (explore.ts). */
async function explored(m: Model, files: Record<string, string>, work: string): Promise<Proven> {
  const x = await explore(m, files, join(work, ".home/_cli"));
  simFindings = [...x.findings];
  const root = m.processes[0];
  for (const p of x.walks ? m.processes : []) {
    if (p.generated) continue;
    for (const s of p.steps) {
      if (s.own || s.src.startsWith("(engine)")) continue;
      const never = movesOf(p, s)
        .filter((e) =>
          ["answer", "outcome", "branch", "exhausted", "reaction", "deadline"].includes(e.how),
        )
        .map((e) => e.event)
        .filter((e) => !x.went.has(`${p.name}/${s.id}:${e}`))
        // what a process hears wherever it stands is shown once
        .filter(
          (e) =>
            !s.heard?.some((h) => h.life && h.event === e) ||
            // what ends the phase stops those beside it before they hear it themselves
            (!m.weave?.beside.includes(p.name) &&
              !p.steps.some((y) => x.went.has(`${p.name}/${y.id}:${e}`))),
        );
      if (never.length)
        simFindings.push(
          `COVER   ${p.name}/${s.id}: no run of the library sent ${[...new Set(never)].join(", ")}: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen`,
        );
    }
  }
  for (const e of x.walks ? root.ends : [])
    if (!movesReach(root, e.event, x.went))
      simFindings.push(`COVER   ${root.name}: no run of the library came to the end ${e.event}`);
  return { gen: { paths: x.paths, notes: x.notes } };
}

/** Whether some event that was sent leads to this end. */
const movesReach = (p: Process, end: string, went: Set<string>) =>
  p.steps.some((s) =>
    movesOf(p, s).some(
      (e) => !e.to && (e.end ?? e.event) === end && went.has(`${p.name}/${s.id}:${e.event}`),
    ),
  );

/** The paths of one storyline, each replayed through the engine's tables. */
async function replayed(m: Model, root: Process, raw: Raw, work: string): Promise<Proven> {
  // the generated paths, each replayed through the engine's tables: only realizable ones are kept
  const engine = await loadEngine(SKILL_SCRIPTS, join(work, ".home/_cli"));
  const decide = decider(engine, raw);
  setChildCanFail((s) => {
    const c = m.processes.find((x) => x.name === s.spawn?.process);
    return !!c?.steps.some((x) => x.kind === "agent" && !x.next.failed);
  });
  setDecides({ root: root.name, event: (step, vars) => decide(root.name, step, vars) });
  const proposed = generatePaths(m, root, decide);
  const sim = simulate(engine, m, raw, proposed.paths, ops);
  // where a decision goes another way than planned and no path goes that way, a path is made for where it goes
  const seen = new Set(sim.kept.flatMap((g) => g.went ?? []));
  const follow = (x: (typeof sim.strayed)[number]) => {
    const from = proposed.routes.find((y) => y.name === x.path)!;
    const way = [
      ...from.hops.slice(0, x.at).map((h) => `${root.name}/${h.e.step}:${h.e.event}`),
      `${root.name}/${x.step}:${x.event}`,
    ];
    // a route made for one side of a condition or for what a child does is followed wherever its values lead;
    // any other where something on its way there (a step's failure) is on no path yet
    if (!from.patch && !from.child && way.every((w) => seen.has(w))) return [];
    const r = strayRoute(root, from, x.at, x.event);
    if (r) for (const w of way) seen.add(w);
    return r ? [r] : [];
  };
  const strays = sim.strayed.flatMap(follow);
  // and where no path takes the way planned there, one is looked for that comes to the decision later
  const later = new Set<string>();
  for (const x of sim.strayed) {
    const r = proposed.routes.find((y) => y.name === x.path)!;
    const wanted = `${root.name}/${x.step}:${r.hops[x.at].e.event}`;
    if (seen.has(wanted) || later.has(wanted) || later.size >= 8) continue;
    later.add(wanted);
    strays.push(...laterRoutes(root, r, x.at, x.event));
  }
  // where a form refuses what an earlier step left out, the person there sends it back, and it goes on once complete
  for (const x of sim.refused) {
    const r = proposed.routes.find((y) => y.name === x.path)!;
    const back = r.patch ? sentBackRoute(root, r, x.at) : undefined;
    if (back && !strays.some((y) => sameWay(y, back))) strays.push(back);
  }
  // a way followed may stray again at a later decision
  const playAll = (routes: typeof strays) => {
    for (let round = 0, next = routes; next.length && round < 4; round++) {
      const more = generatePaths(m, root, decide, next);
      const again = simulate(engine, m, raw, more.paths, ops);
      proposed.paths.push(...more.paths);
      proposed.routes.push(...next);
      sim.kept.push(...again.kept);
      sim.notes.push(...again.notes);
      sim.findings.push(...again.findings.filter((f) => !sim.findings.includes(f)));
      next = again.strayed.flatMap(follow);
    }
  };
  playAll(strays);
  // a way no answer of this process opens, but a child does (a team that did not confirm in time): with that child
  const lent = sim.strayed.flatMap((x) => {
    const r = proposed.routes.find((y) => y.name === x.path)!;
    const wanted = `${root.name}/${x.step}:${r.hops[x.at].e.event}`;
    if (r.child) return [];
    const by = sim.kept.find((g) => {
      const child = proposed.routes.find((y) => y.name === g.name)?.child;
      return (
        child &&
        g.went?.includes(wanted) &&
        r.hops.slice(0, x.at).some((h) => h.e.step === child.step)
      );
    });
    const from = proposed.routes.find((y) => y.name === by?.name);
    return from ? [withChild(r, from)] : [];
  });
  playAll(lent);
  // the way the example parameters themselves lead: each replay tells the next decision, until all agree
  const sent: Record<string, string> = {};
  let given: GenPath | undefined;
  for (let i = 0; i < 30 && !given; i++) {
    const r = asGivenRoute(root, sent);
    if (!r) break;
    const one = generatePaths(m, root, decide, [r]);
    const got = simulate(engine, m, raw, one.paths, ops);
    given = got.kept[0];
    const off = got.strayed[0];
    if (given || !off) break;
    sent[`${off.step}#${r.hops[off.at].visit}`] = off.event;
  }
  if (given) {
    proposed.paths.push(given);
    sim.kept.push(given);
  }
  const names = new Set(sim.kept.map((g) => g.name));
  // two paths with the same data on the same way are one
  const keyOf = (g: GenPath) =>
    JSON.stringify([g.json, JSON.stringify(g.rows).replaceAll(JSON.stringify(g.name), '""')]);
  const same = new Set<string>();
  const kept = sim.kept.filter((g) => {
    if (g.insteadOf?.some((n) => names.has(n))) return false;
    const key = keyOf(g);
    return !same.has(key) && !!same.add(key);
  });
  const asGiven = given && kept.find((g) => keyOf(g) === keyOf(given))?.name;
  // of two ways to one thing, the one not taken is no news
  const spare = new Set(
    proposed.paths.flatMap((g) => {
      if (!g.insteadOf) return [];
      if (g.insteadOf.some((n) => names.has(n))) return [g.name];
      return names.has(g.name) ? g.insteadOf : [];
    }),
  );
  const dropped = sim.notes.filter((n) => !spare.has(/^path (\S+) dropped/.exec(n)?.[1] ?? ""));
  kept.push(...askedAgain(root, kept));
  const gen = { ...proposed, paths: kept, notes: [...proposed.notes, ...dropped] };
  simFindings = sim.findings;
  const reasons = new Map(
    sim.notes.flatMap((n) => {
      const x = /^path (\S+) dropped: [^(]*\(([\s\S]*)\)$/.exec(n);
      return x ? [[x[1], x[2]] as const] : [];
    }),
  );
  // a person who gives a form the same answers in the next round is asked again and again: the round never ends
  for (const r of proposed.routes) {
    if (!r.repeat || names.has(r.name) || !names.has(`${r.name}-once`)) continue;
    const why = sim.notes.find((n) => n.startsWith(`path ${r.name} dropped`)) ?? "";
    const [, id, got, wanted] = /\((\w+) sends (\w+), not (\w+)\)$/.exec(why) ?? [];
    const again = r.hops.filter((h) => h.e.step === id && h.e.event === wanted).length > 1;
    // somebody else's form in the round sent it back: a decision that must move something is no such round
    const role = (x?: string) => root.steps.find((s) => s.id === x && s.kind === "form")?.role;
    const other = r.hops.some((h) => role(h.e.step) && role(h.e.step) !== role(id) && h.visit > 1);
    if (again && other && got === "reask")
      simFindings.push(
        `COVER   ${root.name}/${id}: given the same answers in a second round, it asks again instead of sending ${wanted}, so whoever sent the work back never gets it: take the unchanged answers (whether they are enough is for that person to say)`,
      );
  }
  /** What stopped these paths: the first one's reason. */
  const blocked = (tried: typeof proposed.routes) => {
    const x = tried.map((r) => reasons.get(r.name)).find(Boolean);
    return x
      ? `a path made for it stops: ${x.length > 600 ? `${x.slice(0, 600)}…` : x}`
      : "no way there whose decisions agree";
  };
  // every end of the root has a kept path, or the model is told which ends its examples leave unreached
  for (const e of root.ends)
    if (!gen.paths.some((g) => g.json.expect === e.event))
      simFindings.push(
        `COVER   ${root.name}: the end ${e.event} has no generated path the replay realizes (${blocked(proposed.routes.filter((r) => r.end === e.event))}): give the decisions and outcomes on its route examples that agree, or order outcomes so the first leads there`,
      );
  // and so has every answer, outcome and branch of the root and its children
  const went = new Set(gen.paths.flatMap((g) => g.went ?? []));
  // a stand-in some path plays is sound: one more way on which it does not fit is not the model's fault
  const played = (f: string) => {
    const x = /^EXAMPLE (\S+): the stand-in for ([^,]+),/.exec(f);
    return !!x && went.has(`${x[1]}:${x[2]}`);
  };
  simFindings.splice(0, simFindings.length, ...simFindings.filter((f) => !played(f)));
  /** What stopped the paths proposed for an event. */
  const stopped = (p: Process, step: string, event: string) => {
    const tried = proposed.routes.filter((r) =>
      p === root
        ? r.hops.some((h) => h.e.step === step && h.e.event === event)
        : r.child?.target.step === step &&
          r.child.target.event === event &&
          [undefined, p.name].includes(r.child.target.process),
    );
    return blocked(tried);
  };
  const children = spawnsOf(m, root.name);
  for (const p of m.processes)
    if (p === root || children.has(p.name))
      for (const s of p.steps) {
        // what the compiler put before a form is reached with it: the form says what is missing
        if (s.own) continue;
        const never = movesOf(p, s)
          .filter((e) => ["answer", "outcome", "branch", "exhausted"].includes(e.how))
          .map((e) => e.event)
          .filter((e) => !went.has(`${p.name}/${s.id}:${e}`));
        if (never.length) {
          const events = [...new Set(never)];
          // a stand-in that fails its own rule stops every path after it: said once, at that step
          const known = (x: string) =>
            simFindings.some((f) => /^EXAMPLE/.test(f) && f.endsWith(`(${x})`));
          const why = new Map<string, string[]>();
          for (const e of events) {
            const x = stopped(p, s.id, e);
            if (known(x.replace(/^a path made for it stops: /, ""))) continue;
            why.set(x, [...(why.get(x) ?? []), e]);
          }
          if (!why.size) continue;
          simFindings.push(
            `COVER   ${p.name}/${s.id}: no generated path sends ${[...why.values()].flat().join(", ")} (${[...why].map(([x, es]) => (why.size > 1 ? `${es.join(", ")}: ${x}` : x)).join("; ")}): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen`,
          );
        }
      }
  simFindings.splice(0, simFindings.length, ...byCause(simFindings));
  return { gen, asGiven };
}

export async function compile(
  m0: Model,
  work: string,
  source: string,
): Promise<{ files: Record<string, string>; problems: string[]; notes: string[] }> {
  const problems: string[] = [];
  const pruned: string[] = [];
  const m: Model = {
    ...m0,
    processes: settleChildren(m0).processes.map((p0, i) => {
      if (p0.fixed) return p0;
      const p = datedFields(p0);
      const own = keepAccepted(ownOutputs(settleDeadlines(i ? p : giveExports(mayBeLeftOut(p)))));
      const n = normalizeEvents(settleFailures(own));
      const r = prunePhases(n.p);
      pruned.push(...r.dropped, ...n.renamed.map((x) => `EVENT   ${x}`));
      return placeCancel(keepSent(r.p));
    }),
  };
  settle(m.processes);
  const files: Record<string, string> = {};
  const player = readFileSync(join(SKILL_SCRIPTS, "standins.ts"), "utf8");
  const root = m.processes[0];
  const raw: Record<string, { chart: Json; manifest: Json }> = {};
  for (const p of m.processes) {
    const { manifest, chart } = p.fixed ?? compileProcess(m, p, problems);
    for (const [rel, text] of Object.entries(p.fixed?.files ?? {}))
      files[`processes/${p.name}/${rel}`] = text;
    if (p.handlers?.length)
      files[`processes/${p.name}/handlers/main/storylines.ts`] = handlersOf(p);
    raw[p.name] = { chart, manifest };
    files[`processes/${p.name}/process.json`] = json(manifest);
    files[`processes/${p.name}/process.fsm.json`] = json(chart);
  }
  if (problems.length) return { files, problems, notes: [] };
  const { gen, asGiven } = m.weave
    ? await explored(m, files, work)
    : await replayed(m, root, raw, work);
  for (const p of m.processes) {
    const agents = p.steps.filter((s) => s.kind === "agent");
    if (agents.length) {
      const rows: Json = {};
      const defaults = defaultRows(m, p);
      for (const s of agents) {
        rows[s.id] = [];
        for (const g of gen.paths) for (const r of g.rows[p.name]?.[s.id] ?? []) rows[s.id].push(r);
        rows[s.id].push(...defaults[s.id]);
        files[`processes/${p.name}/prompts/${s.id}.md`] = promptOf(m, p, s);
      }
      files[`processes/${p.name}/scripted/standins.json`] = json(rows);
      // the skill's player also reads the rows its own path generator writes (none here: the
      // compiler's rows are above), and what each path's agents must be given
      const given: Record<string, Json> = {};
      for (const g of gen.paths) {
        const mine = Object.entries(g.given ?? {}).filter(([k]) =>
          agents.some((s) => k.slice(k.indexOf("/") + 1, k.lastIndexOf("#")) === s.id),
        );
        if (mine.length) given[g.name] = Object.fromEntries(mine);
      }
      files[`processes/${p.name}/scripted/standins.gen.json`] = json({ $given: given });
      files[`processes/${p.name}/scripted/index.ts`] =
        `// The agent states' stand-ins: lib/standins.ts plays scripted/standins.json. Generated by the Formalize3 compiler.\nimport { play } from "../lib/standins.ts";\n${agents.map((s) => `export const ${s.id} = play(${JSON.stringify(s.id)});`).join("\n")}\n`;
      files[`processes/${p.name}/lib/standins.ts`] = player;
    }
  }
  for (const g of gen.paths) files[`paths/${g.name}.json`] = json(g.json);
  // a real-agent path (check.sh <work> claude real-…): the first success route, its answers, only its end checked
  const hasAgents = m.processes.some((p) => p.steps.some((s) => s.kind === "agent"));
  const happy = realPath(m, gen.paths, asGiven);
  if (hasAgents && happy) {
    // and an answer for every other form it may open, should the real agent go another way
    const answers = [...happy.json.answers];
    for (const st of root.steps)
      if (st.kind === "form" && !answers.some((a: Json) => a.request === askIdOf(st))) {
        const a = (st.answers ?? []).find((x) => !x.declined);
        const value = a ? answerValue(st, a.event, 1) : undefined;
        if (value) answers.push({ request: askIdOf(st), value });
      }
    files[`paths/real-${happy.name}.json`] = json({
      process: happy.json.process,
      expect: happy.json.expect,
      ...(happy.json.params ? { params: happy.json.params } : {}),
      answers,
    });
  }
  // the rules layer's hand cases: each decision branch's example, which must give that branch
  const cases: Json = {};
  for (const p of m.processes)
    for (const s of p.steps)
      for (const b of s.branches ?? []) {
        // a parameter is a variable of the run too: a case's vars set it
        const vars = Object.fromEntries(
          Object.entries(b.example ?? {}).filter(
            ([k]) => cellOf(p, k) || (p.parameters ?? []).some((x) => x.name === k),
          ),
        );
        if (
          !Object.keys(vars).length ||
          Object.keys(vars).length < Object.keys(b.example ?? {}).length
        )
          continue;
        const isFile = (k: string) => cellOf(p, k)?.kind === "file";
        const of = (file: boolean) =>
          Object.fromEntries(Object.entries(vars).filter(([k]) => isFile(k) === file));
        listAt<Json>(cases, `${p.name}/${s.id}`).push({
          name: `the model's example of ${b.event}`,
          vars: of(false),
          ...(Object.keys(of(true)).length ? { files: of(true) } : {}),
          expect: b.event,
        });
      }
  // and each form answer the generated paths give, with a bounded loop's count below and at its bound
  for (const p of m.processes) {
    const written = mustWritten(p);
    for (const s of p.steps)
      if (s.kind === "form") {
        const seen = new Set<string>();
        for (const a of s.answers ?? []) {
          if (
            a.declined ||
            seen.has(a.event) ||
            (typeof a.when === "string" && /\bvars\.|\bparams\.|\bfiles\[/.test(a.when))
          )
            continue;
          seen.add(a.event);
          const value = answerValue(s, a.event, 1);
          const form = { [askIdOf(s)]: { status: "answered", value } };
          const loop = (p.loops ?? []).find((l) => l.step === s.id && l.event === a.event);
          // what the answer's set and reason read of the cells every route into the step wrote
          const text = [a.reason, ...Object.values(a.set ?? {})].join(" ");
          const vars = Object.fromEntries(
            [...(written.get(s.id) ?? [])]
              .filter((c) => new RegExp(`\\bvars\\.${c}\\b`).test(text))
              .map((c) => [c, cellSample(p, c)]),
          );
          listAt<Json>(cases, `${p.name}/${s.id}`).push({
            name: `the generated answer for ${a.event}`,
            forms: form,
            ...(Object.keys(vars).length ? { vars } : {}),
            expect: a.event,
          });
          if (loop)
            cases[`${p.name}/${s.id}`].push({
              name: `the generated answer for ${a.event} at the bound of ${loop.id}`,
              forms: form,
              vars: { ...vars, [loop.id]: loop.bound },
              expect: loop.exhausted.event,
            });
        }
      }
  }
  // and each agent outcome a kept path plays: its stand-in row as a case (outputs are read from the variables)
  for (const g of gen.paths)
    for (const ps of g.plan) {
      const st = root.steps.find((x) => x.id === ps.step);
      if (st?.kind !== "agent" || ps.how !== "outcome" || !ps.simVars) continue;
      const list = listAt<Json>(cases, `${root.name}/${st.id}`);
      if (list.some((c: Json) => c.expect === ps.event)) continue;
      const vars = Object.fromEntries(
        Object.entries(ps.simVars).filter(
          ([k]) => !(root.parameters ?? []).some((x) => x.name === k),
        ),
      );
      list.push({
        name: `the generated stand-in for ${ps.event}, as the replayed path ${g.name} gives it`,
        vars,
        ...(Object.keys(ps.simFiles ?? {}).length ? { files: ps.simFiles } : {}),
        visit: ps.visit,
        expect: ps.event,
      });
    }
  // and the example of each other agent outcome, children's too, with its loop's count below and at its bound. What the
  // steps before it left is only sampled, so such a case may show that the rule fires, and never that it is wrong.
  for (const p of m.processes) {
    const written = mustWritten(p);
    for (const s of p.steps) {
      // a branch on what the children left in the shared data: with every file its condition names
      for (const b of m.weave ? [] : (s.branches ?? [])) {
        const names = [...b.when.matchAll(/"([^"]+)" in shared\b|\bshared\["([^"]+)"\]/g)];
        const shared = Object.fromEntries(
          names.map(([, x, y]) => [x ?? y, `A sample of ${x ?? y}.`]),
        );
        const vars = Object.fromEntries(
          Object.entries(b.example ?? {}).filter(([k]) => cellOf(p, k)?.kind !== "file"),
        );
        if (names.length)
          listAt<Json>(cases, `${p.name}/${s.id}`).push({
            name: `${b.event}, with the shared files its condition names`,
            maybe: true,
            vars,
            shared,
            expect: b.event,
          });
      }
      if (s.kind !== "agent") continue;
      for (const o of s.outcomes ?? []) {
        const list = listAt<Json>(cases, `${p.name}/${s.id}`);
        const params = Object.fromEntries(
          (p.parameters ?? []).map((x) => [x.name, x.example ?? x.default]),
        );
        const row = fill(outcomeRow(p, s, o.event, 1), 1, params);
        const before = [...(written.get(s.id) ?? [])];
        const is = (kind: string) => before.filter((c) => cellOf(p, c)?.kind === kind);
        const vars = {
          ...Object.fromEntries(is("var").map((c) => [c, cellSample(p, c)])),
          ...row.outputs,
        };
        const own = {
          ...Object.fromEntries(is("file").map((c) => [c, cellSample(p, c)])),
          ...row.files,
        };
        const loop = (p.loops ?? []).find((l) => l.step === s.id && l.event === o.event);
        const put = (expect: string, name: string, more: Json) => {
          if (list.some((c: Json) => c.expect === expect)) return;
          const given = { ...vars, ...more };
          list.push({ name, maybe: true, vars: given, files: own, visit: 1, expect });
        };
        put(o.event, `the model's example of ${o.event}`, loop ? { [loop.id]: 0 } : {});
        if (loop)
          put(
            loop.exhausted.event,
            `the model's example of ${o.event} at the bound of ${loop.id}`,
            {
              [loop.id]: loop.bound,
            },
          );
      }
    }
  }
  if (Object.keys(cases).length) files["processes/cases.json"] = json(cases);
  for (const [rel, text] of Object.entries(fixtures(m))) files[`fixtures/${rel}`] = text;
  files["MAPPING.md"] = mappingMd(m, gen.paths, source);
  files["model.json"] = json(m0);
  const called = m.processes.flatMap((p) => p.steps.flatMap((s) => s.code?.operation ?? []));
  if (root.startsOn || called.length)
    files["automation.json"] = json({
      process: root.name,
      ...(root.startsOn ? { startsOn: root.startsOn } : {}),
      operations: [...new Set(called)].sort(),
    });
  const notes = [...gen.notes];
  for (const p of m.processes) {
    const agents = p.cancel ? p.steps.filter((s) => s.kind === "agent").map((s) => s.id) : [];
    if (agents.length)
      notes.push(
        `${p.name}: a cancel during ${agents.join(", ")} takes effect at the next step that waits`,
      );
  }
  // the test copies check.sh makes (short.ts): whether a wait passes at once, and the paths a deadline ends
  const steps = m.processes.flatMap((p) => p.steps);
  const long = (s?: Step) => !!s?.deadline?.after && (durationMs(s.deadline.after) ?? 0) > 5000;
  const late = (s?: Step) => long(s) || (!!s?.deadline?.at && !paramOf(root, s.deadline.at));
  const short = m.weave
    ? {
        // only the time left for the last words passes at once: the others are part of what was walked
        waits: root.steps.some((s) => s.own && s.wait),
        only: root.steps.filter((s) => s.own && s.wait).map((s) => s.id),
        expiry: [],
        // the paths on which time passes, and whose timers: each in a copy of its own
        timed: Object.fromEntries(gen.paths.flatMap((g) => (g.timers ? [[g.name, g.timers]] : []))),
      }
    : {
        waits: steps.some((s) => s.kind === "wait"),
        expiry: gen.paths
          .filter(
            (g) =>
              g.plan.some((x) => x.how === "deadline" && late(stepOf(root, x.step))) ||
              (g.late ?? []).some((at) => {
                const [name, id] = at.split("/");
                return late(
                  m.processes.find((p) => p.name === name)?.steps.find((s) => s.id === id),
                );
              }),
          )
          .map((g) => g.name),
      };
  const stats = {
    modelLines: json(m).split("\n").length - 1,
    modelWords: JSON.stringify(m).split(/\s+/).length,
    processes: m.processes.length,
    states: m.processes.reduce((n, p) => n + p.steps.length + (p.phases ?? []).length + 1, 0),
    leaves: m.processes.reduce((n, p) => n + p.steps.length, 0),
    agentStates: m.processes.reduce(
      (n, p) => n + p.steps.filter((s) => s.kind === "agent").length,
      0,
    ),
    paths: gen.paths.length,
    generatedFiles: Object.keys(files).length + 1,
    generatedLines: Object.values(files).reduce((n, t) => n + t.split("\n").length - 1, 0),
  };
  files["logs/compile.json"] = json({
    stats,
    problems,
    notes,
    data: [...pruned, ...simFindings, ...dataFindings(m), ...wovenFindings(m)],
    routes: gen.paths.map((g) => ({
      name: g.name,
      why: g.why,
      end: g.json.expect,
      hops: g.json.route,
      ...(g.speculative ? { speculative: true } : {}),
    })),
    short,
    timers: timersOf(m0),
    speculative: gen.paths.filter((g) => g.speculative).map((g) => g.name),
  });
  return { files, problems, notes };
}

/** The handlers of a process's composites: whom each starts to live alongside it. */
const handlersOf = (p: Process) =>
  `// Whom the states of ${p.name} start: children that live as long as the state, side by side.
import type { StateContext } from "@statewalker/fsm.process";
${p.handlers!.some((h) => h.code.includes("Child[]")) ? "\ntype Child = { key: string; process: string; parameters: Record<string, unknown> };\n" : ""}
${p.handlers!.map((h) => h.code).join("\n")}`;

function clean(work: string) {
  for (const d of ["processes", "paths", "fixtures"])
    rmSync(join(work, d), { recursive: true, force: true });
  for (const f of ["MAPPING.md", "RESULT.md"]) rmSync(join(work, f), { force: true });
}

function report(m: Model, work: string) {
  const read = (f: string) =>
    existsSync(join(work, f)) ? readFileSync(join(work, f), "utf8") : "";
  const c = JSON.parse(read("logs/compile.json") || "{}");
  const L: string[] = [];
  const summary = read("logs/check/summary.txt").trim();
  const strict = read("logs/validate-strict.txt").trim();
  const found = findingsOf(m, readLogs(work));
  const fails = found.filter((f) => f.to === "writer" || f.to === "compiler");
  const passes = summary.split("\n").filter((l) => /^PASS/.test(l)).length;
  const verified = !fails.length;
  const trialled = /^PASS/m.test(read("logs/check/summary-claude.txt"));
  L.push("# RESULT", "");
  L.push(
    `${verified ? (trialled ? "Verified, with a real-agent trial" : "Verified with stand-ins, no real agent tried") : "**Unverified**"}: ${m.processes.length} process(es) compiled by the Formalize3 compiler from \`model.json\` (${c.stats?.modelLines ?? "?"} lines) into ${c.stats?.generatedFiles ?? "?"} files (${c.stats?.generatedLines ?? "?"} lines). ${passes} generated path(s) pass${fails.length ? `; ${fails.length} finding(s) below` : ""}. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.`,
    "",
  );
  L.push(
    "## Checks",
    "",
    "`cli validate --strict processes` (`logs/validate-strict.txt`):",
    "",
    "```",
    strict || "(not run)",
    "```",
    "",
  );
  L.push(
    "`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):",
    "",
    "```",
    summary || "(not run)",
    "```",
    "",
  );
  if (c.short?.waits || c.short?.expiry?.length) {
    const late: string[] = c.short.expiry ?? [];
    L.push(
      "**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):",
      "",
      ...(c.short.waits ? ["- the waits pass at once: every path no deadline ends;"] : []),
      ...(late.length
        ? [
            `- the forms' deadlines pass too: ${late
              .map((n) => `\`${n}\``)
              .slice(0, 20)
              .join(", ")}${late.length > 20 ? ` and ${late.length - 20} more` : ""}.`,
          ]
        : []),
      "",
      "To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.",
      "",
    );
  }
  // a library with storylines: which ends a test path shows, and which none does
  if (m.facts?.length || c.short?.timed) {
    const gone = read("logs/speculative.txt");
    const kept = (c.routes ?? []).filter((r: Json) => !gone.includes(`${r.name}: `));
    const timed = kept.filter((r: Json) => c.short?.timed?.[r.name]);
    if (timed.length)
      L.push(
        `**Paths on which time passes.** ${timed
          .map(
            (r: Json) =>
              `\`${r.name}\` waits for ${c.short.timed[r.name].map((x: string) => `\`${x}\``).join(", ")}`,
          )
          .join(
            "; ",
          )}. Each ran in a copy in which just these timers pass at once (\`node formalize3/compiler/short.ts <work> <copy> <path>\`); run on the library as it is, it prints \`NOT ENDED\`.`,
        "",
      );
    const bare = m.processes[0].ends.filter((e) => !kept.some((r: Json) => r.end === e.event));
    if (bare.length)
      L.push(
        `**Ends no test path shows:** ${bare.map((e) => `\`${e.event}\``).join(", ")}. What passes above says nothing of them.`,
        "",
      );
  }
  const data = [read("logs/data.txt").trim(), read("logs/phases.txt").trim()]
    .filter(Boolean)
    .join("\n");
  L.push(
    "The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):",
    "",
    "```",
    data || "ok",
    "```",
    "",
  );
  const unproven = unprovenOf(m);
  L.push(
    "## Acceptance criteria nothing proves",
    "",
    ...(unproven.length
      ? unproven.map((x) => `- ${x}`)
      : ["None: each has a check, a judge or a person (MAPPING.md)."]),
    "",
  );
  L.push(...reviewReport(reviewsOf(work)));
  L.push("## Findings", "");
  const open = listedOf(m, found);
  const lost = (c.notes ?? []).filter((n: string) => /^path \S+ dropped/.test(n)).length;
  if (!open.length)
    L.push(
      `None is open.${lost ? ` The compiler dropped ${lost} path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as \`unproved\`.` : ""}`,
    );
  for (const f of open)
    L.push(
      `- ${f.contested ? "contested" : f.untested ? "untested" : f.rule === "needed" ? "unchecked" : f.to} \`${f.id}\`: ${f.text}${f.contested ? ` The writer's reason: ${f.contested}` : ""}`,
    );
  L.push("");
  L.push(
    "## Generated paths",
    "",
    "No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).",
    "",
    "| path | end | covers |",
    "| --- | --- | --- |",
  );
  const droppedNames = new Set(
    read("logs/speculative.txt")
      .split("\n")
      .map((l) => l.split(" ")[0])
      .filter(Boolean),
  );
  for (const r of c.routes ?? [])
    if (!droppedNames.has(r.name))
      L.push(`| \`${r.name}\` | \`${r.end}\` | ${r.why}${r.speculative ? " (speculative)" : ""} |`);
  const spec = read("logs/speculative.txt").trim();
  if (spec)
    L.push(
      "",
      "Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):",
      "",
      "```",
      spec,
      "```",
    );
  if ((c.notes ?? []).length) L.push("", "Notes:", ...c.notes.map((n: string) => `- ${n}`));
  L.push("", "## Questions and answers", "");
  if ((m.answers ?? []).length) {
    L.push("| id | question | answer | kind | carried by |", "| --- | --- | --- | --- | --- |");
    for (const a of m.answers ?? []) {
      const qq = (m.questions ?? []).find((x: Json) => x.id === a.id);
      L.push(
        `| \`${a.id}\` | ${(a.question ?? qq?.question ?? "").replace(/\|/g, "\\|")} | ${String(a.answer).replace(/\|/g, "\\|").replace(/\n/g, " ")} | ${a.kind ?? ""} | ${(a.applied ?? "").replace(/\|/g, "\\|")} |`,
      );
    }
  } else L.push("No question was asked: the source settles every route the model takes.");
  L.push("", "## Outside systems and their fakes", "");
  const sys = m.roles.filter((r) => r.kind === "system");
  if (!sys.length) L.push("None: the process uses no outside system.");
  for (const r of sys) {
    if (!r.fake && !m.processes.some((p) => p.steps.some((s) => s.uses?.includes(r.id)))) {
      L.push(
        `- ${r.id}: ${r.description} It starts the run; no step reaches it, so it has no fake.`,
      );
      continue;
    }
    L.push(
      `- ${r.id}: ${r.description}${
        r.fake?.git
          ? ` Fake: a git repository in ${[r.fake.git]
              .flat()
              .map((g) => `\`fixtures/${g}\``)
              .join(", ")}, made by \`fixtures/setup.sh\``
          : r.fake?.tool
            ? ` Fake: \`fixtures/bin/${r.fake.tool}\` (canned answers in \`fixtures/.server/${r.fake.tool}.json\`, calls logged to \`fixtures/.server/log.jsonl\`)`
            : " No fake: the agents' outputs record what would be sent."
      }${r.fake?.param ? `; agents reach it through the start parameter \`${r.fake.param}\`` : ""}.`,
    );
  }
  const notes = (title: string, xs?: Json[]) => {
    L.push("", `## ${title}`, "");
    if (!xs?.length) {
      L.push("None.");
      return;
    }
    for (const x of xs) L.push(`- ${x.what}: ${x.why}${x.src ? ` (source: "${x.src}")` : ""}`);
  };
  notes("Departures (what the model cannot express)", m.departures);
  notes("Assumptions and ambiguities", m.assumptions);
  notes("Out of scope", m.outOfScope);
  L.push("", "## Agent states", "");
  const agents = m.processes.flatMap((p) =>
    p.steps.filter((s) => s.kind === "agent").map((s) => ({ p, s })),
  );
  if (!agents.length) L.push("None: no agent states (no real-agent run applies).");
  else {
    L.push("| state | role | tier | effort | outcomes |", "| --- | --- | --- | --- | --- |");
    for (const { p, s } of agents) {
      const chart = JSON.parse(read(`processes/${p.name}/process.fsm.json`) || "{}");
      const find = (x: Json): Json =>
        x?.key === s.id ? x : (x?.states ?? []).map(find).find(Boolean);
      const a = find(chart)?.agent ?? {};
      L.push(
        `| \`${p.name}/${s.id}\` | ${s.role} | ${a.tier} | ${a.effort} | ${(s.outcomes ?? []).map((o) => `\`${o.event}\``).join(", ")} |`,
      );
    }
    const real = read("logs/check/summary-claude.txt").trim();
    L.push(
      "",
      real
        ? `A real-agent run (\`logs/check/summary-claude.txt\`):\n\n\`\`\`\n${real}\n\`\`\``
        : "No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).",
    );
  }
  L.push(
    "",
    "## Sizes",
    "",
    `- model: ${c.stats?.modelLines} lines of JSON; ${c.stats?.processes} process(es), ${c.stats?.leaves} leaves (${c.stats?.agentStates} agent), ${c.stats?.states} states with composites;`,
    `- library: ${c.stats?.generatedFiles} generated files, ${c.stats?.generatedLines} lines; ${c.stats?.paths} generated paths.`,
  );
  L.push(
    "",
    "## Sequence",
    "",
    "`cli sequence processes`:",
    "",
    "```mermaid",
    read("logs/sequence.txt")
      .trim()
      .replace(/^```mermaid\n?|```$/g, "")
      .trim(),
    "```",
    "",
  );
  writeFileSync(join(work, "RESULT.md"), `${L.join("\n")}\n`);
}

// ---------------------------------------------------------------------------------------------
async function main() {
  const args = process.argv.slice(2);
  if (process.env.F3_LOG && args[0] !== "--report")
    writeFileSync(
      process.env.F3_LOG,
      `${Math.round(Date.now() / 1000)} compile ${args[0] === "--check" ? "--check" : ""}\n`,
      { flag: "a" },
    );
  if (args[0] === "--check") {
    const { problems } = loadModel(args[1]);
    for (const p of problems) console.log(p);
    console.log(problems.length ? `model: ${problems.length} problem(s)` : "model: ok");
    process.exit(problems.length ? 1 : 0);
  } else if (args[0] === "--report") {
    const { model } = loadModel(args[1]);
    report(model!, args[2]);
    console.log(`RESULT.md written`);
  } else if (args.length >= 2) {
    const [file, work] = args;
    const { model, problems } = loadModel(file);
    if (problems.length) {
      for (const p of problems) console.log(p);
      console.log(`model: ${problems.length} problem(s); nothing written`);
      process.exit(1);
    }
    const source = args[2] ?? "source.md";
    let out: Awaited<ReturnType<typeof compile>>;
    try {
      out = await compile(model!, work, source);
    } catch (e) {
      console.log(
        `compiler error (a bug of the compiler, not of the model; work around it if you can): ${(e as Error).stack?.split("\n").slice(0, 3).join(" ")}`,
      );
      process.exit(1);
    }
    if (out.problems.length) {
      for (const p of out.problems) console.log(p);
      console.log(`model: ${out.problems.length} problem(s); nothing written`);
      process.exit(1);
    }
    // a model the compiler added to is kept as it was written: every later check reads it again from here
    const written = JSON.parse(readFileSync(file, "utf8"));
    const added = model!.processes.some((p) => p.steps.some((s) => s.own));
    if (hasCalls(written) || added || model!.weave)
      out.files["model.json"] = `${JSON.stringify(written, null, 2)}\n`;
    clean(work);
    writeTree(work, out.files);
    const c = JSON.parse(out.files["logs/compile.json"]);
    const data = c.data.filter((d: string) =>
      /^(DATA|MESSAGE|WRITE|SPAWN|CALL|EXAMPLE|COVER|BUILD|STUCK|RUN|FACT|HEAR|TOLD|LIMIT|DUTY)/.test(
        d,
      ),
    );
    writeFileSync(join(work, "logs/data.txt"), data.join("\n") + (data.length ? "\n" : ""));
    writeFileSync(
      join(work, "logs/phases.txt"),
      c.data
        .filter(
          (d: string) =>
            !/^(DATA|MESSAGE|WRITE|SPAWN|CALL|EXAMPLE|COVER|BUILD|STUCK|RUN|FACT|HEAR|TOLD|LIMIT|DUTY)/.test(
              d,
            ),
        )
        .join("\n") + "\n",
    );
    for (const d of c.data) console.log(d);
    console.log(
      `compiled: ${c.stats.processes} process(es), ${c.stats.leaves} leaves, ${c.stats.paths} paths, ${c.stats.generatedFiles} files (${relative(process.cwd(), work) || "."})`,
    );
  } else {
    console.log(
      "usage: compile.ts <model.json> <work> [<source name>] | --check <model.json> | --report <model.json> <work>",
    );
    process.exit(2);
  }
}

/**
 * What no path reaches, said once for each cause: a stand-in one step refuses stops every path behind it, and one
 * finding for each step behind it reads as so many faults.
 */
export function byCause(findings: string[]): string[] {
  const first = new Map<string, number>();
  const out: string[] = [];
  const also = new Map<number, string[]>();
  for (const f of findings) {
    const x = /^COVER {3}(\S+): (.*?) \((a path made for it stops: .*)\): give the /s.exec(f);
    const at = x ? first.get(x[3]) : undefined;
    if (x && at !== undefined) also.set(at, [...(also.get(at) ?? []), `${x[1]} (${x[2]})`]);
    else {
      if (x) first.set(x[3], out.length);
      out.push(f);
    }
  }
  return out.map((f, i) =>
    also.has(i)
      ? `${f}. The same stops ${also.get(i)!.length} more: ${also.get(i)!.join("; ")}`
      : f,
  );
}

// the command, when this file is the one run (a test imports the functions above)
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
  await main();
