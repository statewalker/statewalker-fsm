// C's storylines on the engine: each one is a run of a small library made from play.json. This is the addition the
// engine needs (see README, "engine"): a move of several runs that is whole or not at all (a journal beside the engine),
// data that a move carries, and reading the state of other runs. The clocks stay in stage.mjs: the engine's `after`
// leaves the state, and cannot take "two days before a date the state keeps".
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildLibrary, manualClock, singleUserPolicy } from "../../../src/index.ts";
import { createNodeHost, nodeBundler } from "../../../src/node/index.ts";

const name = (s) =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");
const text = { type: "string" };

export function libraryOf(play) {
  const files = {};
  for (const [id, l] of Object.entries(play.storylines)) {
    const inside = (n) => Object.keys(l.states).filter((s) => s === n || s.startsWith(`${n}/`));
    const out = Object.fromEntries(Object.keys(l.states).map((s) => [s, []]));
    const begins = new Set();
    for (const [move, m] of Object.entries(l.moves))
      for (const from of [m.from].flat())
        if (from === "-") begins.add(m.to);
        else for (const s of inside(from)) out[s].push([move, m.to]);
    // a name that only groups others ("open" of "open/asked") is no state of its own: the engine refuses what is never reached
    const reached = new Set(begins);
    for (const r of reached) for (const [, to] of out[r]) reached.add(to);
    for (const k of Object.keys(out)) if (!reached.has(k)) delete out[k];
    const keeps = {
      name: "keeps",
      description: "The storyline's data, as JSON.",
      schema: text,
      required: false,
    };
    const state = (key, moves, says) => ({
      key,
      description: says,
      outcome: "keeps holds the storyline's data after the move.",
      inputs: { variables: [keeps] },
      outputs: { variables: [keeps] },
      asks: {
        move: {
          kind: "choice",
          options: moves.map((value) => ({ value, label: value })),
          // biome-ignore lint/suspicious/noTemplateCurlyInString: the engine's own form of a text with a value
          message: '${has(vars.keeps) ? vars.keeps : "{}"}',
          schema: {
            type: "object",
            required: ["choice", "keeps"],
            properties: { choice: { type: "string", enum: moves }, keeps: text },
          },
        },
      },
      events: moves.map((m) => ({
        event: m,
        when: `forms.move.status == "answered" && forms.move.value.choice == "${m}"`,
        set: { keeps: "forms.move.value.keeps" },
      })),
    });
    const first = [...begins];
    files[`${name(id)}/process.json`] = JSON.stringify({
      name: name(id),
      version: 1,
      description: l.about,
      parameters: { type: "object", properties: { id: text }, required: ["id"] },
    });
    files[`${name(id)}/process.fsm.json`] = JSON.stringify({
      key: name(id),
      description: l.about,
      cells: { variables: [keeps] },
      transitions: [
        ["", "*", "NotBegun"],
        ...first.map((s) => ["NotBegun", `to${name(s)}`, name(s)]),
        ...Object.entries(out).flatMap(([s, moves]) => [
          [name(s), "stay", name(s)],
          ...moves.map(([m, to]) => [name(s), `m${name(m)}`, name(to)]),
        ]),
      ],
      states: [
        state(
          "NotBegun",
          first.map((s) => `to${name(s)}`),
          "The storyline has not begun.",
        ),
        ...Object.entries(out).map(([s, moves]) =>
          state(name(s), ["stay", ...moves.map(([m]) => `m${name(m)}`)], l.states[s]),
        ),
      ],
      ends: [],
    });
  }
  return files;
}
/** Where stage.mjs keeps the storylines, on the engine's Node host. `trace` counts what it does. */
export const engineStore = (home, trace) => async (play, env) => {
  const built = await buildLibrary(libraryOf(play), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(built.issues.map((i) => i.message).join("\n"));
  mkdirSync(home, { recursive: true });
  const journal = join(home, "commit.json");
  const actor = { kind: "person", id: "stage" };
  const clock = manualClock(env.now());
  const open = () => createNodeHost({ home, actor, clock, policy: singleUserPolicy(actor) });
  let host = await open();
  await host.publish(built.bundles);
  const runs = new Map();
  const all = new Map();
  const runId = (k) => k.replace(/[^A-Za-z0-9]+/g, "-");
  const request = async (run) => {
    for (let i = 0; i < 2000; i++) {
      const r = run.openRequests()[0];
      if (r) return r;
      await new Promise((f) => setTimeout(f, 1));
    }
    throw new Error("the run opens no form");
  };
  async function apply(changes) {
    for (const c of changes) {
      const k = `${c.storyline}/${c.id}`;
      let run = runs.get(k);
      if (!run) {
        run = await host.start(name(c.storyline), { runId: runId(k), parameters: { id: c.id } });
        runs.set(k, run);
        trace.runs++;
      }
      const q = await request(run);
      const at = JSON.parse(q.request.message);
      if (at.seq >= c.seq) continue; // done before the stop
      const l = play.storylines[c.storyline];
      const from = at.state;
      const way = !from
        ? `to${name(c.state)}`
        : from === c.state
          ? "stay"
          : `m${name(Object.keys(l.moves).find((m) => l.moves[m].to === c.state && [l.moves[m].from].flat().some((f) => from === f || from.startsWith(`${f}/`))))}`;
      const done = await run.answer(q.surface, {
        action: "accept",
        value: { choice: way, keeps: JSON.stringify(c) },
      });
      if (!done.accepted) throw new Error(`${k}: the engine refuses ${way} from ${q.state}`);
      trace.answers++;
      const now = await request(run);
      if (now.state !== name(c.state)) throw new Error(`${k} is at ${now.state}, not ${c.state}`);
      all.set(k, c);
    }
  }
  return {
    get: (line, id) => structuredClone(all.get(`${line}/${id}`)),
    all: () => [...all.values()].map((x) => structuredClone(x)),
    async commit(changes) {
      const t = performance.now();
      clock.set(env.now());
      const next = changes.map((c) => ({
        ...c,
        seq: (all.get(`${c.storyline}/${c.id}`)?.seq ?? 0) + 1,
      }));
      writeFileSync(journal, JSON.stringify(next));
      await apply(next);
      rmSync(journal);
      trace.ms += performance.now() - t;
    },
    async restart() {
      const t = performance.now();
      await host.close();
      host = await open();
      for (const k of runs.keys()) {
        const run = await host.open(runId(k));
        runs.set(k, run);
        all.set(k, JSON.parse((await request(run)).request.message));
      }
      if (existsSync(journal)) await apply(JSON.parse(readFileSync(journal, "utf8")));
      trace.restarts++;
      trace.ms += performance.now() - t;
    },
    close: () => host.close(),
  };
};
