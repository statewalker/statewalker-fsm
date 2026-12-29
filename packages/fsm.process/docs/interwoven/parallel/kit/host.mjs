// The thin host, the same for every process: hands an incoming event to the run, does the outside calls that the
// engine records as jobs, and moves the engine's clock. It has the shape the earlier harness wants (../../harness/host.mjs).
const { createEngine, createHistory, importLoader, manualClock, singleUserPolicy, webrunVcs, filesRunStore } =
  await import(process.env.ENGINE ?? "../../../../src/index.ts");
const { MemFilesApi } = await import("@statewalker/webrun-files-mem");

const actor = { kind: "service", id: "host" };
const never = new Promise(() => {});
/** The store of one life of the engine: a dead one can write no more (what a killed process is); writes under way are counted. */
const until = (files, life) =>
  new Proxy(files, {
    get: (t, k) => {
      const f = t[k];
      if (typeof f !== "function") return f;
      return (...a) => {
        if (life.over) return never;
        if (k !== "write") return f.apply(t, a);
        life.busy++;
        return f.apply(t, a).finally(() => life.busy--);
      };
    },
  });

export const runtime = (bundles, root, files = new MemFilesApi(), id) => async (env) => {
  const byHash = new Map(bundles.map((b) => [b.manifest.hash, b]));
  const hash = bundles.find((b) => b.manifest.name === root).manifest.hash;
  let life, clock, engine, history, run;
  function open() {
    life = { over: false, busy: 0, retries: [] };
    clock = manualClock(env.now());
    const mine = life;
    const store = filesRunStore(until(files, mine));
    history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    /** An outside call: tried again after 10, 20, 40 … seconds of the clock for as long as it fails. */
    const call = {
      async run({ input }, { signal }) {
        for (let wait = 10_000; ; wait *= 2) {
          mine.busy++;
          try {
            return await env.call(input.op, input.input, input.key);
          } catch {
            const at = env.now() + wait;
            await new Promise((go) => mine.retries.push({ at, go }));
            if (signal.aborted || mine.over) return never;
          } finally {
            mine.busy--;
          }
        }
      },
    };
    engine = createEngine({
      runStore: store, clock, loader: importLoader(async (h) => byHash.get(h)), policy: singleUserPolicy(actor),
      extensions: [history.extension], jobs: { call }, hotSet: process.env.HOT === "1", ...(process.env.HOT === "defaults" ? { hotSet: undefined } : { limits: { concurrency: 100_000, spawnsPerState: 100_000 } }),
    });
  }
  /** Until nothing moves: the engine has no word for "this event is done with". */
  async function rest() {
    const mine = life;
    for (let quiet = 0; quiet < 2 && !mine.over; ) {
      await history.settled(id);
      await new Promise((r) => setImmediate(r));
      quiet = mine.busy === mine.retries.length ? quiet + 1 : 0; // the calls left only wait for their next try
    }
  }
  /** Started, or opened again after a stop (which may stop once more: so it is part of the next piece of work). */
  async function up() {
    if (life && !life.over) return;
    open();
    const mine = life;
    if (id) return void (run = await history.resume(id));
    // A start cut short before the run's first commit can not be resumed, and its id is taken: so a new id.
    const next = `run-${crypto.randomUUID()}`;
    run = await engine.start({ process: hash, actor, runId: next });
    if (!mine.over) id = next;
  }
  return {
    async handle(event) {
      await up();
      clock.set(env.now());
      await run.sendEvent({ type: "event", payload: event }, { actor });
      await rest();
    },
    async tick() {
      await up();
      clock.set(env.now());
      for (const r of life.retries.splice(0)) r.at <= env.now() ? r.go() : life.retries.push(r);
      await rest();
    },
    wake: () => (life?.over ? env.now() : Math.min(clock?.alarm ?? Infinity, ...(life?.retries ?? []).map((r) => r.at))),
    async restart() {
      life.over = true;
    },
    dump: () => run?.snapshot().map((i) => `${i.instance} ${i.process} ${i.status} ${i.machine.path.join("/")} ${JSON.stringify(i.variables)}`),
    get run() { return run; },
    get engine() { return engine; },
    get id() { return id; },
  };
};
