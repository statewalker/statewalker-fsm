// The OPFS round trips each store call of a scenario step costs, in a Worker (as the engine runs
// it), counted by opfs-round-trips.ts: the store's calls a step of the engine makes, each in the
// state a step finds it (the run's folders and files already looked up). The counts are the same
// on every machine; opfs.browser.test.ts holds the budgets (statewalker-fsm#484).
import { opfsRunStore } from "../../src/adapters/browser/index.ts";
import { countRoundTrips } from "./opfs-round-trips.ts";
import { freshDir } from "./opfs-util.ts";

type Store = Awaited<ReturnType<typeof opfsRunStore>>;

const bytes = (text: string) => new TextEncoder().encode(text);
async function readAll(store: Store, path: string) {
  let size = 0;
  for await (const part of store.files.read(path)) size += part.length;
  return size;
}

/**
 * The calls a step makes, by case: `prepare` puts the store where a step finds it, `step` makes the
 * calls counted. A loose object's three calls are what the git layer makes to store one (its
 * `stats`, its temporary file, its move into place).
 */
export const ROUND_TRIP_CASES: Record<
  string,
  { prepare(store: Store, i: number): Promise<void>; step(store: Store, i: number): Promise<void> }
> = {
  "read a known file (exists, stats, read)": {
    async prepare(store, i) {
      await store.files.write(`/run/data/f${i}.txt`, [bytes("x".repeat(200))]);
      await readAll(store, `/run/data/f${i}.txt`);
    },
    async step(store, i) {
      await store.files.exists(`/run/data/f${i}.txt`);
      await store.files.stats?.(`/run/data/f${i}.txt`);
      await readAll(store, `/run/data/f${i}.txt`);
    },
  },
  "rewrite a known file": {
    async prepare(store, i) {
      await store.files.write(`/run/data/f${i}.txt`, [bytes("x".repeat(200))]);
      await readAll(store, `/run/data/f${i}.txt`);
    },
    step: (store, i) => store.files.write(`/run/data/f${i}.txt`, [bytes("y".repeat(300))]),
  },
  "write a new file in a known folder": {
    async prepare(store) {
      await store.files.write("/run/data/seed.txt", [bytes("x")]);
    },
    step: (store, i) => store.files.write(`/run/data/new${i}.txt`, [bytes("z".repeat(200))]),
  },
  "store a loose object (stats, createExclusive, move)": {
    async prepare(store, i) {
      // The first exclusive creation also finds where the root is (its Web Lock's name), once.
      if (i === 0) await store.files.createExclusive?.("/run/.git/objects/seed", [bytes("x")]);
    },
    async step(store, i) {
      const object = `/run/.git/objects/${(i + 16).toString(16)}/cdef${i}`;
      await store.files.stats?.(object);
      await store.files.createExclusive?.(`/run/.git/objects/tmp_obj_${i}`, [bytes("blob 3")]);
      await store.files.move?.(`/run/.git/objects/tmp_obj_${i}`, object);
    },
  },
  "append to an open log": {
    async prepare(store) {
      await store.append?.("/run/log/a.jsonl", bytes('{"a":1}\n'));
    },
    step: (store, i) => store.append?.("/run/log/a.jsonl", bytes(`{"a":${i}}\n`)) as Promise<void>,
  },
  "list a known folder of 10 files": {
    async prepare(store) {
      for (let f = 0; f < 10; f++) await store.files.write(`/run/list/f${f}.txt`, [bytes("x")]);
      for await (const _ of store.files.list("/run/list")) {
      }
    },
    async step(store) {
      for await (const _ of store.files.list("/run/list")) {
      }
    },
  },
};

/** Each case's round trips a step, the mean over `steps` steps; detail: `{ counts, perStep }`. */
export function roundTripTests(dir: string, steps = 8) {
  return Object.entries(ROUND_TRIP_CASES).map(([name, c]) => ({
    name,
    run: async () => {
      const store = await opfsRunStore({ root: await freshDir(`${dir}/${name}`) });
      try {
        for (let i = 0; i < steps; i++) await c.prepare(store, i);
        const trips = countRoundTrips();
        try {
          for (let i = 0; i < steps; i++) await c.step(store, i);
        } finally {
          trips.stop();
        }
        return { counts: { ...trips.counts }, perStep: trips.total() / steps };
      } finally {
        await store.close();
      }
    },
  }));
}
