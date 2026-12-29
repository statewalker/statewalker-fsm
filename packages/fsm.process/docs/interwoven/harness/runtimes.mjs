// The four runtimes. All keep what they know through a stop, and all are small: the kits (../kit) describe them.

import { backoff } from "./host.mjs";
import { stage } from "./stage.mjs";
import { ms } from "./time.mjs";

const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const settled = () => new Promise((r) => setImmediate(r));

/** Tables of rows. Every write is kept at once. */
export function createDb() {
  const tables = {};
  const t = (name) => {
    tables[name] ??= new Map();
    return tables[name];
  };
  return {
    tables,
    get: (table, id) => clone(t(table).get(String(id))),
    put: (table, id, row) => void t(table).set(String(id), { ...clone(row), id: String(id) }),
    delete: (table, id) => void t(table).delete(String(id)),
    find: (table, test = () => true) => [...t(table).values()].map(clone).filter(test),
  };
}
const shown = (db) =>
  Object.fromEntries(Object.entries(db.tables).map(([k, v]) => [k, [...v.values()]]));

/** A: event handlers over a database, delayed events and jobs that run every so often. */
export const handlers = (code) => async (env, problem) => {
  const db = createDb();
  const delayed = new Map();
  const jobs = Object.entries(code.jobs ?? {}).map(([name, j]) => ({ name, ...j, at: undefined }));
  let begun = false;
  const ctx = {
    db,
    now: env.now,
    call: env.call,
    later: (id, at, type, payload) =>
      void delayed.set(String(id), {
        id: String(id),
        at: Number(at),
        type,
        payload: clone(payload),
      }),
    cancelLater: (id) => void delayed.delete(String(id)),
  };
  const run = async (event) => {
    if (code.on[event.type]) await code.on[event.type](event, ctx);
  };
  return {
    async handle(event) {
      if (!begun) {
        begun = true;
        for (const j of jobs) j.at = env.now() + ms(j.every);
      }
      await run(event);
    },
    async tick() {
      for (const d of [...delayed.values()].sort((a, b) => a.at - b.at))
        if (d.at <= env.now()) {
          try {
            await run({
              id: `later:${d.id}:${d.at}`,
              type: d.type,
              payload: d.payload,
              at: env.now(),
            });
            if (delayed.get(d.id) === d) delayed.delete(d.id);
          } catch (e) {
            d.tries = (d.tries ?? 0) + 1;
            if (d.tries === 3) problem(`trouble with ${d.type}: ${e.message}`);
            if (d.tries >= 10) {
              problem(`gave up on ${d.type}: ${e.message}`);
              delayed.delete(d.id);
            } else d.at = env.now() + backoff(d.tries);
          }
        }
      for (const j of jobs)
        if (j.at <= env.now()) {
          try {
            await j.run(ctx);
            j.tries = 0;
            j.at = env.now() + ms(j.every);
          } catch (e) {
            j.tries = (j.tries ?? 0) + 1;
            if (j.tries === 3) problem(`trouble with ${j.name}: ${e.message}`);
            j.at = env.now() + Math.min(ms(j.every), backoff(j.tries));
          }
        }
    },
    wake() {
      const at = [...[...delayed.values()].map((d) => d.at), ...jobs.map((j) => j.at)].filter(
        (x) => x !== undefined,
      );
      return at.length ? Math.min(...at) : undefined;
    },
    restart: async () => {},
    dump: () => ({ database: shown(db), delayed: [...delayed.values()] }),
  };
};

/** B: durable scripts. A script runs again from its top over its finished steps; events wait until it asks for them. */
export const scripts = (code) => async (env, problem) => {
  const db = createDb();
  const runs = new Map(); // `${script}/${id}` → { journal, inbox, ended, wake }
  const inbox = [];
  let life = 0;
  let routed = 0;
  async function pass(key) {
    const r = runs.get(key);
    const mine = life;
    const seen = {};
    r.wake = undefined;
    const never = () => new Promise(() => {});
    const at = (name) => {
      seen[name] = (seen[name] ?? 0) + 1;
      const k = `${name}#${seen[name]}`;
      r.journal[k] ??= {};
      return r.journal[k];
    };
    const rest = (t) => {
      r.wake = Math.min(r.wake ?? Infinity, t);
      return never();
    };
    const step = {
      async do(name, a, b) {
        const fn = b ?? a;
        const limit = (b ? a.tries : undefined) ?? 10;
        const k = at(name);
        while (true) {
          if (k.done) {
            if (k.error !== undefined) throw new Error(k.error);
            return clone(k.value);
          }
          if (k.until !== undefined && env.now() < k.until) await rest(k.until);
          try {
            const v = await fn();
            if (mine !== life) await never();
            Object.assign(k, { done: true, value: clone(v) });
          } catch (e) {
            if (mine !== life) await never();
            k.tries = (k.tries ?? 0) + 1;
            if (k.tries === 3) problem(`trouble with step ${name}: ${e.message}`);
            if (k.tries >= limit) Object.assign(k, { done: true, error: e.message });
            else k.until = env.now() + backoff(k.tries);
          }
        }
      },
      async sleepUntil(name, t) {
        const k = at(name);
        k.until ??= Number(t);
        if (env.now() < k.until) await rest(k.until);
      },
      sleep: (name, d) => step.sleepUntil(name, env.now() + ms(d)),
      async waitForEvent(name, w = {}) {
        const k = at(name);
        if (!k.done) {
          k.until ??=
            w.until !== undefined ? Number(w.until) : env.now() + ms(w.timeout ?? "3650 days");
          const types = w.type === undefined ? undefined : [w.type].flat();
          const i = r.inbox.findIndex(
            (e) => (!types || types.includes(e.type)) && (!w.match || w.match(clone(e.payload), e)),
          );
          if (i >= 0) Object.assign(k, { done: true, value: r.inbox.splice(i, 1)[0] });
          else if (env.now() >= k.until) Object.assign(k, { done: true, value: null });
          else await rest(k.until);
        }
        return clone(k.value);
      },
    };
    const mineEnv = {
      now: env.now,
      call: env.call,
      db,
      emit: async (type, payload, id) => {
        const known = id ?? `${key}:${type}:${++routed}`;
        if (!inbox.some((e) => e.id === known))
          inbox.push({ id: known, type, payload: clone(payload), at: env.now() });
      },
    };
    const [script] = key.split("/");
    const work = (async () => {
      try {
        await code.scripts[script](clone(r.event), step, mineEnv);
        if (mine === life) r.ended = "done";
      } catch (e) {
        if (mine === life) {
          r.ended = `failed: ${e.message}`;
          problem(`the script ${key} failed: ${e.message}`);
        }
      }
    })();
    await Promise.race([work, settled().then(settled)]);
  }
  /** Runs everything that can go on now: emitted events first, then the runs they woke. */
  async function flow(due) {
    const go = new Set(due);
    for (let i = 0; i < 1000 && (go.size || inbox.some((e) => !e.sent)); i++) {
      for (const e of inbox.filter((x) => !x.sent)) {
        for (const t of code.route(clone(e), {
          db,
          running: (s, id) => runs.has(`${s}/${id}`) && !runs.get(`${s}/${id}`).ended,
        }) ?? []) {
          const key = `${t.script}/${t.id}`;
          if (!code.scripts[t.script]) throw new Error(`route names ${t.script}, no script`);
          const r = runs.get(key);
          if (!r && t.start) runs.set(key, { event: e, journal: {}, inbox: [], began: env.now() });
          else if (r && !r.ended) r.inbox.push(e);
          else continue;
          go.add(key);
        }
        e.sent = true;
      }
      const [key] = go;
      if (!key) continue;
      go.delete(key);
      if (!runs.get(key).ended) await pass(key);
    }
  }
  const dueNow = () =>
    [...runs]
      .filter(([, r]) => !r.ended && r.wake !== undefined && r.wake <= env.now())
      .map(([k]) => k);
  return {
    async handle(event) {
      if (!inbox.some((e) => e.id === event.id)) inbox.push(event);
      await flow(dueNow());
    },
    tick: () => flow(dueNow()),
    wake() {
      const at = [...runs.values()]
        .filter((r) => !r.ended && r.wake !== undefined)
        .map((r) => r.wake);
      return at.length ? Math.min(...at) : undefined;
    },
    async restart() {
      life++;
      await flow([...runs].filter(([, r]) => !r.ended).map(([k]) => k));
    },
    dump: () => ({
      database: shown(db),
      runs: [...runs].map(([run, r]) => ({
        run,
        began: r.began,
        ...(r.ended ? { ended: r.ended } : {}),
        steps: Object.entries(r.journal).map(([step, k]) => ({ step, ...k })),
        ...(r.inbox.length ? { waitingEvents: r.inbox } : {}),
      })),
    }),
  };
};

/** D: dated facts, and rules that derive what is due from them. */
export const facts = (code) => async (env, problem) => {
  const all = [];
  const done = new Set();
  const tries = new Map();
  let wakeAt;
  const list = () => {
    const l = all.map((f) => f);
    return l;
  };
  async function flow() {
    for (let i = 0; i < 2000; i++) {
      wakeAt = undefined;
      const due = code.rules
        .flatMap((r) => r(list(), env.now()) ?? [])
        .filter((d) => d && !done.has(d.id));
      for (const d of due) if (typeof d.id !== "string") throw new Error("what is due needs an id");
      const when = (d) => Math.max(Number(d.at ?? 0), tries.get(d.id)?.until ?? 0);
      const first = due.find((d) => when(d) <= env.now());
      if (!first) {
        const at = due.map(when);
        if (at.length) wakeAt = Math.min(...at);
        return;
      }
      if (first.state) {
        all.push({
          n: all.length + 1,
          at: env.now(),
          type: first.state.type,
          payload: clone(first.state.payload ?? {}),
          by: first.id,
        });
        done.add(first.id);
        continue;
      }
      try {
        const answer = await env.call(first.call, first.input, first.id);
        done.add(first.id);
        all.push({
          n: all.length + 1,
          at: env.now(),
          type: `did:${first.call}`,
          payload: { id: first.id, input: clone(first.input), answer },
        });
      } catch (e) {
        const t = tries.get(first.id) ?? { n: 0 };
        t.n++;
        if (t.n === 3) problem(`trouble with ${first.id}: ${e.message}`);
        t.until = env.now() + (t.n >= 10 ? 864e7 : backoff(t.n));
        tries.set(first.id, t);
      }
    }
    throw new Error("the rules find no end: something is due again and again");
  }
  const took = new Set();
  return {
    async handle(event) {
      if (!took.has(event.id)) {
        took.add(event.id);
        all.push({ n: all.length + 1, at: event.at, type: event.type, payload: event.payload });
      }
      await flow();
    },
    tick: flow,
    wake: () => wakeAt,
    // what was due when the machine stopped is due still
    async restart() {
      wakeAt = env.now();
    },
    dump: () => ({ facts: all }),
  };
};

export const RUNTIMES = {
  handlers: { file: "handlers.mjs", runtime: (m) => handlers(m) },
  scripts: { file: "scripts.mjs", runtime: (m) => scripts(m) },
  stage: { file: "scenes.mjs", more: "play.json", runtime: (m, play) => stage(m, play) },
  facts: { file: "rules.mjs", runtime: (m) => facts(m) },
};
