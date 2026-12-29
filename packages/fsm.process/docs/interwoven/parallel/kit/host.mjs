// The thin host, the same for every process: hands an incoming event to the run, does the outside calls that the
// engine records as jobs, and moves the engine's clock. It has the shape the earlier harness wants (../../harness/host.mjs).
const { createEngine, createHistory, importLoader, manualClock, singleUserPolicy, webrunVcs, filesRunStore } =
  await import(process.env.ENGINE ?? "../../../../src/index.ts");
const { MemFilesApi } = await import("@statewalker/webrun-files-mem");

const actor = { kind: "service", id: "host" };
const never = new Promise(() => {});
/** A store that a dead engine can no longer write to: what a killed process is. */
const until = (files, life) =>
  new Proxy(files, {
    get: (t, k) => {
      const f = t[k];
      return typeof f !== "function" ? f : (...a) => (life.over ? never : f.apply(t, a));
    },
  });

export const runtime = (bundles, root, files = new MemFilesApi()) => async (env) => {
  const byHash = new Map(bundles.map((b) => [b.manifest.hash, b]));
  const hash = bundles.find((b) => b.manifest.name === root).manifest.hash;
  let life, clock, engine, history, run, busy, retries;
  function open() {
    life = { over: false };
    busy = 0;
    retries = [];
    clock = manualClock(env.now());
    const mine = life;
    const store = filesRunStore(until(files, mine));
    history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    /** An outside call: tried again after 10, 20, 40 … seconds of the clock for as long as it fails. */
    const call = {
      async run({ input }, { signal }) {
        for (let wait = 10_000; ; wait *= 2) {
          busy++;
          try {
            return await env.call(input.op, input.input, input.key);
          } catch {
            const at = env.now() + wait;
            await new Promise((go) => retries.push({ at, go }));
            if (signal.aborted || mine.over) return never;
          } finally {
            busy--;
          }
        }
      },
    };
    engine = createEngine({
      runStore: store, clock, loader: importLoader(async (h) => byHash.get(h)), policy: singleUserPolicy(actor),
      extensions: [history.extension], jobs: { call }, limits: { concurrency: 100_000, spawnsPerState: 100_000 },
    });
  }
  /** Until nothing moves: the engine has no word for "this event is done with". */
  async function rest() {
    const mine = life;
    for (let quiet = 0; quiet < 2 && !mine.over; ) {
      await history.settled("run");
      quiet = busy === retries.length ? quiet + 1 : 0; // the calls left only wait for their next try
    }
  }
  /** Started, or opened again after a stop (which may stop once more: so it is part of the next piece of work). */
  async function up() {
    if (life && !life.over) return;
    const again = !!life;
    open();
    run = again ? await history.resume("run") : await engine.start({ process: hash, actor, runId: "run" });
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
      for (const r of retries.splice(0)) r.at <= env.now() ? r.go() : retries.push(r);
      await rest();
    },
    wake: () => (life?.over ? env.now() : Math.min(clock?.alarm ?? Infinity, ...(retries ?? []).map((r) => r.at))),
    async restart() {
      life.over = true;
    },
    dump: () => run?.snapshot().map((i) => `${i.instance} ${i.process} ${i.status} ${i.machine.path.join("/")} ${JSON.stringify(i.variables)}`),
    get run() { return run; },
    get engine() { return engine; },
  };
};
