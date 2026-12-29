// The runtime of design C: each storyline is its own small state machine, and scenes are the only places where they
// meet (../kit/C.md). A scene looks who is on stage, does its work, and then moves all its storylines at once.
import { backoff } from "./host.mjs";
import { ms } from "./time.mjs";

const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
/** "open/asked" is in "open" too: a state may stand inside another. */
export const inState = (state, names) =>
  [names].flat().some((n) => state === n || state.startsWith(`${n}/`));
/** The outcomes a scene may have while its storylines stand like this. */
export function allowed(scene, at) {
  const fits = (o) =>
    Object.entries(o.when ?? {}).every(([s, names]) => inState(at[s] ?? "-", names));
  const real = scene.outcomes.filter((o) => !o.else && fits(o));
  return real.length ? real : scene.outcomes.filter((o) => o.else);
}
export const moveOf = (play, name) => {
  const [line, event] = name.split(".");
  return { line, move: play.storylines[line]?.moves?.[event] };
};

/** Where the storylines are kept: in memory here; on the engine in on-engine.mjs. */
export function memoryStore() {
  const all = new Map();
  return {
    get: (line, id) => clone(all.get(`${line}/${id}`)),
    all: () => [...all.values()].map(clone),
    async commit(changes) {
      for (const c of changes) all.set(`${c.storyline}/${c.id}`, clone(c));
    },
    async restart() {},
  };
}

export const stage =
  (code, play, open = memoryStore) =>
  async (env, problem) => {
    const store = await open(play, env);
    let queue = [];
    const took = new Set();
    const history = [];
    let life = 0;
    const get = (line, id) => {
      const x = id === undefined || id === null ? undefined : store.get(line, String(id));
      return x ? { id: x.id, state: x.state, since: x.since, ...x.keeps } : { id, state: "-" };
    };
    const find = (line, test = () => true) => {
      if (!play.storylines[line]) throw new Error(`there is no storyline ${line}`);
      return store
        .all()
        .filter((x) => x.storyline === line)
        .map((x) => ({ id: x.id, state: x.state, since: x.since, ...x.keeps }))
        .filter(test);
    };
    const clockAt = (c, x, i) => {
      const from = x.clocks?.[i];
      if (!from || from.over) return undefined;
      if (c.after) return from.at + ms(c.after) + (from.times ?? 0) * ms(c.every ?? 0);
      const date = x.keeps[c.at];
      if (date === undefined || date === null) return undefined;
      return (
        Number(date) - ms(c.before ?? 0) + ms(c.plus ?? 0) + (from.times ?? 0) * ms(c.every ?? 0)
      );
    };
    /** The clocks of an instance after it moved: those of its new state begin, those it left end. */
    const clocks = (line, before, x) =>
      (play.storylines[line].clocks ?? []).map((c, i) => {
        if (!inState(x.state, c.in)) return null;
        const was = before && inState(before.state, c.in) ? before.clocks?.[i] : undefined;
        // a new date starts the clock again
        const moved = c.at && was?.over && before.keeps[c.at] !== x.keeps[c.at];
        return was && !moved ? was : { at: env.now() };
      });
    const due = () => {
      const out = [];
      for (const x of store.all())
        for (const [i, c] of (play.storylines[x.storyline].clocks ?? []).entries()) {
          const at = clockAt(c, x, i);
          if (at !== undefined) out.push({ at, x, i, c });
        }
      return out.sort((a, b) => a.at - b.at);
    };
    async function ring() {
      for (const { at, x, i, c } of due()) {
        if (at > env.now()) return;
        const id = `${x.storyline}/${x.id}:${c.cue}:${at}`;
        if (!took.has(id)) {
          took.add(id);
          queue.push({ id, cue: c.cue, payload: { id: x.id } });
        }
        const k = x.clocks[i];
        x.clocks[i] = c.every ? { ...k, times: (k.times ?? 0) + 1 } : { ...k, over: true };
        await store.commit([x]);
      }
    }
    async function playOne(e) {
      const scenes = Object.entries(play.scenes).filter(([, s]) => [s.cue].flat().includes(e.cue));
      if (!e.scene) {
        // who is on stage: one cast, several, or nobody
        const parts = [];
        for (const [name] of scenes) {
          const mine = code[name];
          if (!mine?.cast) throw new Error(`scenes.mjs has no cast for ${name}`);
          const event = { id: e.id, type: e.cue, payload: clone(e.payload), at: env.now() };
          const casts = mine.cast({ event, get, find, now: env.now });
          [casts ?? []].flat().forEach((cast, i) => {
            parts.push({ ...e, id: `${e.id}/${name}/${i}`, scene: name, cast: clone(cast) });
          });
        }
        return parts;
      }
      const scene = play.scenes[e.scene];
      const on = {};
      for (const line of scene.on) on[line] = get(line, e.cast[line]);
      const at = Object.fromEntries(scene.on.map((l) => [l, on[l].state]));
      const may = allowed(scene, at);
      if (!may.length) {
        problem(`${e.scene}: no outcome is foreseen for ${JSON.stringify(at)}`);
        return [];
      }
      let n = 0;
      const mine = life;
      const event = { id: e.id, type: e.cue, payload: clone(e.payload), at: env.now() };
      const out =
        (await code[e.scene].play?.({
          event,
          on: clone(on),
          may: may.map((o) => o.event),
          call: (op, input, key) => env.call(op, input, key ?? `${e.id}:${op}:${++n}`),
          now: env.now,
          get,
          find,
        })) ?? {};
      if (mine !== life) return new Promise(() => {});
      const name = out.outcome ?? (may.length === 1 ? may[0].event : undefined);
      const o = may.find((x) => x.event === name);
      if (!o)
        throw new Error(
          `${e.scene} ended with ${name}; while ${JSON.stringify(at)} it may end with ${may.map((x) => x.event)}`,
        );
      const changes = new Map();
      const change = (line, id) => {
        const k = `${line}/${id}`;
        if (!changes.has(k))
          changes.set(
            k,
            store.get(line, String(id)) ?? {
              storyline: line,
              id: String(id),
              state: "-",
              keeps: {},
              fresh: true,
            },
          );
        return changes.get(k);
      };
      const move = (full, id) => {
        const { line, move: m } = moveOf(play, full);
        if (!m) throw new Error(`${e.scene}: there is no move ${full}`);
        if (id === undefined || id === null)
          throw new Error(`${e.scene}: ${full}: nobody of ${line} is on stage`);
        const x = change(line, id);
        if (!inState(x.state, m.from))
          throw new Error(`${e.scene}: ${full} is made while ${line} ${id} is ${x.state}`);
        x.state = m.to;
        x.since = env.now();
      };
      for (const m of o.moves ?? []) move(m, e.cast[m.split(".")[0]]);
      for (const c of out.crowd ?? []) {
        if (c.move) {
          if (!(o.crowd ?? []).includes(c.move))
            throw new Error(`${e.scene}.${name}: ${c.move} is not in its crowd`);
          move(c.move, c.id);
        }
        const x = change((c.move ?? c.storyline).split(".")[0], c.id);
        Object.assign(x.keeps, clone(c.keeps ?? {}));
      }
      for (const [line, keeps] of Object.entries(out.keeps ?? {})) {
        const x = change(line, e.cast[line]);
        if (x.state === "-") throw new Error(`${e.scene}: keeps for ${line}, which has not begun`);
        Object.assign(x.keeps, clone(keeps));
      }
      for (const x of changes.values()) {
        const before = store.get(x.storyline, x.id);
        x.clocks = clocks(x.storyline, before, x);
        delete x.fresh;
      }
      const cues = (out.cues ?? []).map((c, i) => {
        if (!(o.cues ?? []).includes(c.cue))
          throw new Error(`${e.scene}.${name}: ${c.cue} is not in its cues`);
        return { id: `${e.id}>${i}`, cue: c.cue, payload: clone(c.payload ?? {}) };
      });
      history.push({
        at: env.now(),
        scene: e.scene,
        outcome: name,
        on: Object.fromEntries(Object.entries(e.cast)),
      });
      await store.commit([...changes.values()]);
      return cues;
    }
    async function flow() {
      await ring();
      for (let i = 0; queue.length; i++) {
        if (i > 5000) throw new Error("the scenes cue each other for ever");
        const e = queue[0];
        if (e.until !== undefined && e.until > env.now()) return;
        const mine = life;
        try {
          const more = await playOne(e);
          if (mine !== life) return new Promise(() => {});
          queue = [...more, ...queue.slice(1)];
        } catch (x) {
          e.tries = (e.tries ?? 0) + 1;
          if (e.tries === 3) problem(`trouble with ${e.scene ?? e.cue}: ${x.message}`);
          if (e.tries >= 10) {
            problem(`gave up on ${e.scene ?? e.cue}: ${x.message}`);
            queue.shift();
          } else e.until = env.now() + backoff(e.tries);
        }
        if (queue.length === 0) await ring();
      }
    }
    return {
      async handle(event) {
        if (!took.has(event.id)) {
          took.add(event.id);
          queue.push({ id: event.id, cue: event.type, payload: event.payload });
        }
        await flow();
      },
      tick: flow,
      wake() {
        const first = queue[0]?.until ?? (queue.length ? env.now() : undefined);
        const clock = due()[0]?.at;
        // a scene that waits for its next try holds the others back: they keep their order
        return first ?? clock;
      },
      async restart() {
        life++;
        await store.restart();
      },
      dump: () => ({
        storylines: store.all().map(({ clocks: _, ...x }) => x),
        scenesPlayed: history,
      }),
    };
  };
