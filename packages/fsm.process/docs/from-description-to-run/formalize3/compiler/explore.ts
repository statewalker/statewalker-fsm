// The generated paths of a library whose storylines run side by side. A route through one chart cannot tell what the
// others do meanwhile, so the library itself is run, in memory, on the real engine: at each rest one thing happens (a
// person answers one open form, somebody uses an open door, the clock goes on), chosen for what no walk has done yet.
// A walk that needed no clock is kept as an ordinary path (paths/<name>.json): its answers in their order, its agents'
// rows by instance; an end that needs time is shown by a walk in which time passed. What the walks could not do, and where a run stood still, is said to the writer.
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { answerValue, type GenPath, kebab, outcomeRow, type Row } from "./artifacts.ts";
import {
  type Json,
  listAt,
  type Model,
  movesOf,
  type Process,
  type Step,
  stepOf,
} from "./model.ts";

const here = dirname(fileURLToPath(import.meta.url));
const WALKS = 60;
const STEPS = 120;
/** So many events with nobody answering and no time passing: the library goes round by itself. */
const SPIN = 400;
/** The most time the walks may take, in ms: a check must stay quick. */
const TIME = 60_000;

export type Explored = {
  paths: GenPath[];
  /** `Process/Step:event`, everything some walk did. */
  went: Set<string>;
  findings: string[];
  notes: string[];
  /** How many runs were made: none where the library does not build. */
  walks: number;
};

async function engineOf(cache: string): Promise<Json> {
  const out = join(cache, "explore.mjs");
  const entry = join(here, "explore-entry.ts");
  const src = join(here, "../../../../src/index.ts");
  const newest = Math.max(statSync(entry).mtimeMs, statSync(src).mtimeMs);
  if (!existsSync(out) || statSync(out).mtimeMs < newest) {
    mkdirSync(cache, { recursive: true });
    const cli = join(here, "../../../../scripts/cli.mjs");
    const { bundleCli } = await import(pathToFileURL(cli).href);
    await bundleCli(out, entry);
  }
  return import(pathToFileURL(out).href);
}

/** The same numbers for the same seed: a compile gives the same files each time. */
function dice(seed: number) {
  let x = seed * 2654435761;
  return () => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Open = { instance: string; process: Process; step: Step; key: string; door: boolean };
type Way = { open: Open; event: string; how: "answer" | "decline"; value?: Json; at: string };
/** One thing that happened: an answer (which event of which form), or time passing. */
type Act = { at: string; instance: string } | "clock";
/** What a walk is to try: go as another did up to a point, then do this one thing, or let these processes act. */
type Goal = { acts: Act[]; thing?: Act; until?: string; lean?: Set<string> };
type Walk = {
  seed: number;
  acts: Act[];
  end?: string;
  clock: boolean;
  /** `Process/Step` of each timer that passed (the desks' own left out): the test copy lets these pass at once. */
  passed: Set<string>;
  answers: Json[];
  went: string[];
  rows: Record<string, Record<string, Row[]>>;
  stuck?: string;
  error?: string;
};

const lookup = (v: Json, path: string) =>
  path.split(".").reduce((x: Json, k) => (x && typeof x === "object" ? x[k] : undefined), v);
/** A row as the stand-ins would play it: `{{inputs.x}}` filled in. */
function filled(v: Json, scope: Json): Json {
  if (typeof v === "string") {
    const whole = /^\{\{\s*([\w.]+)\s*\}\}$/.exec(v);
    if (whole) return lookup(scope, whole[1]);
    return v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => {
      const x = lookup(scope, p);
      return x === undefined ? "" : typeof x === "string" ? x : JSON.stringify(x);
    });
  }
  if (Array.isArray(v)) return v.map((x) => filled(x, scope));
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, filled(x, scope)]));
  return v;
}

export async function explore(
  m: Model,
  files: Record<string, string>,
  cache: string,
): Promise<Explored> {
  const E = await engineOf(cache);
  const library = Object.fromEntries(
    Object.entries(files)
      .filter(([k]) => k.startsWith("processes/"))
      .map(([k, v]) => [k.slice("processes/".length), v]),
  );
  const built = await E.buildLibrary(library, { bundler: E.nodeBundler() });
  const findings: string[] = [];
  const notes: string[] = [];
  if (!built.valid) {
    const errors = built.issues.filter((i: Json) => i.severity === "error");
    for (const i of errors.slice(0, 12))
      findings.push(
        `BUILD   ${[i.process ?? "library", ...(i.path ?? []).filter((x: unknown) => typeof x === "string")].join("/")}: ${String(i.message).slice(0, 700)}`,
      );
    return { paths: [], went: new Set(), findings, notes, walks: 0 };
  }
  const by = new Map<string, Json>(built.bundles.map((x: Json) => [x.manifest.hash, x]));
  const byName = new Map(m.processes.map((p) => [p.name, p]));
  const keysOf = (p: Process) => p.steps.filter((s) => s.kind === "form").map((s) => kebab(s.id));
  const shared = new Set(m.processes.slice(1).flatMap(keysOf));
  const root = m.processes[0];
  const count = new Map<string, number>();
  const wanted = new Set(
    m.processes
      .filter((p) => !p.generated)
      .flatMap((p) =>
        p.steps.flatMap((s) =>
          movesOf(p, s)
            .filter(
              (e) =>
                !["failed", "childFailed", "checkFailed", "timedOut", "revise"].includes(e.how),
            )
            .map((e) => `${p.name}/${s.id}:${e.event}`),
        ),
      ),
  );
  /** The processes and doors that write what a condition asks about. */
  const writersOf = (condition?: string): Set<string> => {
    const c = (m.conditions ?? []).find((x) => x.id === condition);
    const facts = (m.facts ?? []).filter(
      (f) => f.name === c?.fact || new RegExp(`\\bfacts\\.${f.name}\\b`).test(c?.when ?? ""),
    );
    return new Set(facts.flatMap((f) => m.weave?.writers[f.name] ?? []));
  };
  const parameters = Object.fromEntries(
    (root.parameters ?? [])
      .map((x) => [x.name, x.example ?? x.default])
      .filter(([, v]) => v !== undefined),
  );
  const actor = { kind: "person", id: "owner" };

  /** Where each event could have happened and did not: the shortest way there. */
  const chances = new Map<string, Goal>();
  const chance = (at: string, goal: Goal) => {
    if (count.has(at) || !wanted.has(at)) return;
    const old = chances.get(at);
    if (!old || old.acts.length > goal.acts.length) chances.set(at, goal);
  };

  const walk = async (seed: number, plain: boolean, goal?: Goal): Promise<Walk> => {
    const random = dice(seed);
    const calm = seed % 2 === 0;
    const w: Walk = {
      seed,
      acts: [],
      clock: false,
      passed: new Set(),
      answers: [],
      went: [],
      rows: {},
    };
    const clock = E.manualClock(Date.parse("2030-01-07T08:00:00Z"));
    const store = E.filesRunStore(new E.MemFilesApi());
    const history = E.createHistory(store, { vcs: E.webrunVcs({ reflog: false }) });
    // an agent's answer: the outcome no walk has had yet
    const standIns: Json = {};
    for (const p of m.processes)
      for (const s of p.steps)
        if (s.kind === "agent")
          standIns[`${p.name}/${s.id}`] = async (call: Json) => {
            const visit = call.source.visit ?? 1;
            const outcomes = s.outcomes ?? [];
            const tries = visit > 1 && !plain ? outcomes.slice().reverse() : outcomes;
            const o = plain
              ? outcomes[0]
              : tries.reduce((a, b) =>
                  (count.get(`${p.name}/${s.id}:${b.event}`) ?? 0) <
                  (count.get(`${p.name}/${s.id}:${a.event}`) ?? 0)
                    ? b
                    : a,
                );
            const row = outcomeRow(p, s, o.event, visit);
            w.rows[p.name] ??= {};
            listAt(w.rows[p.name], s.id).push({
              ...row,
              when: { instance: call.source.instance },
              attempt: visit,
            });
            const full = filled(row, {
              inputs: call.inputs ?? {},
              visit,
              reason: call.previousReason ?? "",
            });
            for (const [path, text] of Object.entries(full.files ?? {}))
              await call.files.write(`/${path}`, [new TextEncoder().encode(String(text))]);
            return { outputs: full.outputs, summary: "Played by the explorer." };
          };
    const engine = E.createEngine({
      runStore: store,
      clock,
      loader: E.importLoader(async (h: string) => by.get(h)),
      policy: E.singleUserPolicy(actor),
      extensions: [history.extension],
      agents: E.createAgents({
        adapters: { scripted: E.scriptedAdapter({ standIns }) },
        default: "scripted",
      }),
      hotSet: false,
      limits: { concurrency: 1e5, spawnsPerState: 1e5 },
    });
    const names = new Map<string, string>();
    let since = 0;
    let spun = () => {};
    const spinning = new Promise<void>((done) => {
      spun = done;
    });
    // a path starts with the process's own name
    const off = engine.bus.on("step", (s: Json) => {
      const process = s.from[0] ?? s.to[0];
      if (process) names.set(s.instance, process);
      if (s.event && s.from.length) w.went.push(`${process}/${s.from.at(-1)}:${s.event}`);
      if (w.went.length - since < SPIN) return;
      const round = [...new Set(w.went.slice(-60))];
      w.went.splice(since + 1);
      w.error ??= `it goes round for ever, with nobody answering and no time passing: ${round.slice(0, 6).join(", ")}: what each reacts to is still true when it comes back`;
      spun();
      // the engine waits for its listeners: this run stops here
      return new Promise(() => {});
    });
    const bundle = built.bundles.find((x: Json) => x.manifest.name === root.name);
    const run = await engine.start({ process: bundle.manifest.hash, actor, parameters });
    let finished: Json;
    let failed: Json;
    run.finished.then(
      (x: Json) => {
        finished = x;
      },
      (e: Json) => {
        failed = e;
      },
    );
    const rest = async () => {
      let still = 0;
      let before = -1;
      for (let i = 0; i < 400 && still < 3 && !finished && !w.error; i++) {
        await Promise.race([history.settled(run.id), spinning]);
        await new Promise((r) => setTimeout(r, 0));
        const now = w.went.length;
        still = now === before && !busy() ? still + 1 : 0;
        before = now;
      }
    };
    const busy = () =>
      engine
        .data(run.id)
        .list()
        .some(
          ({ record: r }: Json) =>
            r.type === "job" &&
            ["pending", "running"].includes(r.status) &&
            r.kind !== "spawn" &&
            r.request?.kind !== "spawn",
        );
    const forms = (): Open[] =>
      engine
        .data(run.id)
        .list()
        .filter(({ record: r }: Json) => r.type === "request" && r.request.status === "open")
        .flatMap(({ instance, record: r }: Json) => {
          const process = byName.get(names.get(instance) ?? "");
          const step = process && stepOf(process, r.state);
          return step
            ? [{ instance, process, step, key: r.key, door: r.request.declinable === false }]
            : [];
        });
    const refused = new Map<string, number>();
    /** Where what the clock set off begins, once it went on. */
    let rang: number | undefined;
    for (let n = 0; n < STEPS && !finished && !failed && !w.error; n++) {
      await rest();
      if (rang !== undefined) {
        for (const x of w.went.slice(rang)) {
          const [, name, id, event] = /^(\w+)\/(\w+):(\w+)$/.exec(x) ?? [];
          const p = byName.get(name);
          const s = p && !p.generated ? stepOf(p, id) : undefined;
          if (s && [s.deadline?.event, s.wait?.event].includes(event))
            w.passed.add(`${name}/${id}`);
        }
        rang = undefined;
      }
      if (finished || failed || w.error) break;
      const open = forms();
      const ways: Way[] = open.flatMap((o) => {
        const mine = o.key.startsWith("withdraw")
          ? [{ open: o, event: o.step.withdraw!.event, how: "answer" as const, value: {} }]
          : (o.step.answers ?? []).map((a) => ({
              open: o,
              event: a.event,
              how: a.declined ? ("decline" as const) : ("answer" as const),
              value: a.declined
                ? undefined
                : // the one who leads just reads: words of theirs would need somebody to go to
                  o.process.generated &&
                    !o.door &&
                    o.step.form?.fields?.some((f) => f.name === "to")
                  ? { read: true }
                  : answerValue(o.step, a.event, 1),
            }));
        return mine.map((x) => ({ ...x, at: `${o.process.name}/${o.step.id}:${x.event}` }));
      });
      const asks = ways.filter((x) => !x.open.door);
      const alarm = clock.alarm as number | undefined;
      if (!asks.length && alarm === undefined) {
        const where = run
          .snapshot()
          .filter((i: Json) => i.status === "running" && !byName.get(i.process)?.generated)
          .map((i: Json) => `${i.process}/${i.machine.path.at(-1)}`);
        w.stuck = `${[...new Set(where)].join(", ")}`;
        break;
      }
      // the first walk goes the plain way: each form its first answer, in the order they were opened. Of the others, one
      // half goes on without the clock and seldom uses a door, so that it comes far; the other looks for what is new
      const score = (x: Way) =>
        Math.min(count.get(x.at) ?? 0, calm ? 2 : 9) * (calm ? 1 : 2) +
        w.went.filter((y) => y === x.at).length * 2 +
        (refused.get(x.at) ?? 0) * 20 +
        (calm && x.how === "decline" ? 1 : 0) +
        random() * (calm ? 4 : 2);
      const answered = (x: Way) =>
        w.acts.filter((a) => a !== "clock" && a.instance === x.open.instance).length;
      const now = w.acts.length;
      for (const x of ways)
        chance(x.at, { acts: w.acts.slice(), thing: { at: x.at, instance: x.open.instance } });
      for (const o of open) {
        const at = `${o.process.name}/${o.step.id}`;
        if (o.step.deadline && alarm !== undefined)
          chance(`${at}:${o.step.deadline.event}`, {
            acts: w.acts.slice(),
            until: `${at}:${o.step.deadline.event}`,
          });
        for (const h of o.step.heard ?? [])
          chance(`${at}:${h.event}`, { acts: w.acts.slice(), lean: writersOf(h.on) });
      }
      const step =
        goal &&
        (now < goal.acts.length
          ? goal.acts[now]
          : now === goal.acts.length
            ? goal.thing
            : undefined);
      const time = goal?.until && now >= goal.acts.length && !w.went.includes(goal.until);
      let pick: Way | undefined;
      // until that deadline passes, the others answer in time: theirs may come first and end it all
      const others = time
        ? asks.filter(
            (x) =>
              !goal.until!.startsWith(`${x.open.process.name}/${x.open.step.id}:`) &&
              x.how === "answer" &&
              x.open.step.deadline &&
              !refused.get(x.at),
          )
        : [];
      if (step === "clock" || time) pick = step === "clock" ? undefined : others[0];
      else if (step) {
        pick = ways.find((x) => x.at === step.at && x.open.instance === step.instance);
        if (!pick) break;
      } else if (goal?.lean && now === goal.acts.length) {
        const those = ways.filter((x) => goal.lean!.has(x.open.process.name.replace(/^Door/, "")));
        // what is said unasked is the likeliest to be missed
        const last = (x: Way) => (x.open.door ? 0 : 100) + score(x);
        pick = those.sort((a, b) => last(a) - last(b))[0] ?? ways[0];
      } else if (plain)
        pick =
          asks
            .filter((x) => x.how === "answer" && !refused.get(x.at))
            // everybody answers once before anybody does a second time
            .sort((a, b) => answered(a) - answered(b))[0] ?? asks[0];
      else {
        const doors = random() < (calm ? 0.12 : 0.35);
        const all = ways.filter((x) => (x.open.door ? doors && !w.went.includes(x.at) : true));
        // a desk is answered now and then, while the others go on
        const life = all.filter((x) => !x.open.process.generated || x.open.door);
        pick = (life.length && random() < 0.75 ? life : all).sort((a, b) => score(a) - score(b))[0];
        const late = open.some(
          (o) =>
            o.step.deadline &&
            !count.get(`${o.process.name}/${o.step.id}:${o.step.deadline.event}`),
        );
        // a deadline is an event as any other
        if (!calm && alarm !== undefined && random() < (late ? 0.35 : 0.1)) pick = undefined;
      }
      if (!pick) {
        if (alarm === undefined) continue;
        w.clock = true;
        w.acts.push("clock");
        since = w.went.length;
        clock.set(alarm);
        rang = since;
        continue;
      }
      const o = pick.open;
      w.acts.push({ at: pick.at, instance: o.instance });
      const before = w.went.length;
      since = before;
      try {
        await Promise.race([
          spinning,
          engine
            .data(run.id)
            .answer(
              { instance: o.instance, state: o.step.id, key: o.key },
              pick.how === "decline"
                ? { action: "decline", reason: "Declined on a generated path." }
                : { action: "accept", value: pick.value ?? {} },
              actor,
            ),
        ]);
      } catch (e) {
        refused.set(pick.at, (refused.get(pick.at) ?? 0) + 1);
        const said = String((e as Error).message)
          .split("\n")[0]
          .slice(0, 300);
        const f = `EXAMPLE ${o.process.name}/${o.step.id}: the example answer for ${pick.event} is refused: ${said}`;
        if (!findings.includes(f)) findings.push(f);
        continue;
      }
      // a key another process has too would name its form as well
      const alone = o.instance === "root" && !shared.has(o.key);
      const request = `${alone ? "" : `${o.instance}/${o.step.id}/`}${o.key}`;
      w.answers.push(
        pick.how === "decline"
          ? { request, decline: "Declined on a generated path." }
          : { request, value: pick.value ?? {} },
      );
      await rest();
      if (!w.went.slice(before).some((x) => x === pick!.at))
        refused.set(pick.at, (refused.get(pick.at) ?? 0) + 1);
    }
    await rest();
    off?.();
    if (finished) w.end = finished.event;
    if (failed && !w.error) w.error = String(failed.message ?? failed);
    if (finished && !root.ends.some((e) => e.event === finished.event)) {
      const errors = run
        .snapshot()
        .flatMap((i: Json) => (i.error ? [`${i.process}: ${i.error.message ?? i.error}`] : []));
      w.error = `the run ended ${finished.event}${finished.reason ? `: ${finished.reason}` : ""}${errors.length ? `: ${errors.join("; ")}` : ""}`;
    }
    for (const x of new Set(w.went)) count.set(x, (count.get(x) ?? 0) + 1);
    if (w.error && !finished && !failed) return w;
    if (!finished && !failed) await run.cancel?.("the walk is over", actor).catch(() => {});
    await engine.close?.();
    return w;
  };

  const walks: Walk[] = [];
  const started = Date.now();
  const tried = new Map<string, number>();
  const missed = new Set<string>();
  const all = () => [...wanted].every((x) => count.has(x));
  for (let i = 0; i < Number(process.env.F3_WALKS || WALKS); i++) {
    if (i > 3 && Date.now() - started > TIME) {
      notes.push(`the walks stopped after ${walks.length}: out of time`);
      break;
    }
    // after a few free walks, each goes for something no walk has done yet
    const [at, goal] = i < 10 ? [] : ([...chances].filter(([x]) => !count.has(x))[0] ?? []);
    walks.push(await walk(i + 1, i === 0, goal));
    // once is enough: what it leads to may be another thing
    if (at) {
      chances.delete(at);
      tried.set(at, (tried.get(at) ?? 0) + 1);
      if (tried.get(at)! > 2) {
        wanted.delete(at);
        missed.add(at);
      }
    }
    if (i >= 12 && (all() || (i >= 28 && ![...chances].some(([x]) => !count.has(x))))) break;
  }
  const went = new Set(walks.flatMap((w) => w.went));
  const stuck = new Map<string, Walk>();
  for (const w of walks) if (w.stuck && !stuck.has(w.stuck)) stuck.set(w.stuck, w);
  for (const [where, w] of [...stuck].slice(0, 5))
    findings.push(
      `STUCK   ${where.split(",")[0]}: a run can stand still for ever: ${where} wait, nobody is asked anything and no time runs. It came there by ${w.went
        .filter((x) => !/^(Desk|Share|Door)/.test(x))
        .slice(-6)
        .join(", ")}`,
    );
  const errors = new Set(walks.flatMap((w) => (w.error ? [w.error] : [])));
  for (const e of [...errors].slice(0, 5)) {
    const w = walks.find((x) => x.error === e)!;
    findings.push(
      `RUN     ${root.name}: a run fails (${e.slice(0, 500)}), after ${w.went
        .filter((x) => !/^(Desk|Share)/.test(x))
        .slice(-5)
        .join(", ")}`,
    );
  }
  // the fewest walks that show the most, one for each end first
  const good = walks.filter((w) => w.end && !w.error && !w.clock);
  const kept: Walk[] = [];
  const shown = new Set<string>();
  const news = (w: Walk) => new Set(w.went.filter((x) => wanted.has(x) && !shown.has(x))).size;
  const take = (w: Walk) => {
    kept.push(w);
    for (const x of w.went) shown.add(x);
  };
  if (good[0]?.seed === 1) take(good[0]);
  for (const e of root.ends) {
    if (kept.some((w) => w.end === e.event)) continue;
    const best = good
      .filter((w) => w.end === e.event)
      .sort((a, b) => news(b) - news(a) || a.answers.length - b.answers.length)[0];
    if (best) take(best);
  }
  while (kept.length < 20) {
    const best = good
      .filter((w) => !kept.includes(w))
      .sort((a, b) => news(b) - news(a) || a.answers.length - b.answers.length)[0];
    if (!best || !news(best)) break;
    take(best);
  }
  // an end no walk came to without time passing: the walk that needed the fewest timers and answers shows it, in a test
  // copy where just these timers pass at once (short.ts)
  for (const e of root.ends) {
    if (kept.some((w) => w.end === e.event)) continue;
    const best = walks
      .filter((w) => w.end === e.event && !w.error && w.clock)
      .sort((a, b) => a.passed.size - b.passed.size || a.answers.length - b.answers.length)[0];
    if (best) take(best);
  }
  // what was read at a desk moves nobody: the test copy closes the run without waiting for it (short.ts)
  const talks = (m.conditions ?? []).some((c) =>
    /\b(said|notices|read)\b/.test(c.fact ?? c.when ?? ""),
  );
  const desk = (a: Json) => !talks && /\/Told\/told$/.test(a.request);
  const names = new Map<string, number>();
  const paths = kept.map((w): GenPath => {
    const n = (names.get(w.end!) ?? 0) + 1;
    names.set(w.end!, n);
    const name = `${w.end!.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}${n > 1 ? `-${n}` : ""}`;
    const rows: GenPath["rows"] = {};
    for (const [p, states] of Object.entries(w.rows)) {
      rows[p] ??= {};
      for (const [s, xs] of Object.entries(states))
        for (const x of xs) listAt(rows[p], s).push({ ...x, when: { path: name, ...x.when } });
    }
    const lives = new Set(
      w.went.filter((x) => !/^(Desk|Share|Door)/.test(x)).map((x) => x.split("/")[0]),
    );
    return {
      name,
      why: `ends ${w.end}, with ${[...lives].join(", ")} side by side; ${w.answers.length} answers`,
      json: {
        process: root.name,
        expect: w.end,
        params: parameters,
        answers: w.answers.filter((a) => !desk(a)),
      },
      rows,
      went: w.went,
      plan: [],
      speculative: true,
      ...(w.clock ? { timers: [...w.passed].sort() } : {}),
    };
  });
  notes.push(
    `${walks.length} walks on the engine, ${walks.filter((w) => w.clock).length} with the clock going on: ${walks.filter((w) => w.end).length} came to an end, ${paths.length} are kept as paths`,
  );
  return { paths, went, findings, notes, walks: walks.length };
}
