// A stop between the first write of a run and its first commit: can the run with this id still be had?   node checks/cut-start.mjs
import { MemFilesApi } from "@statewalker/webrun-files-mem";
const { buildLibrary, createEngine, createHistory, filesRunStore, importLoader, manualClock, singleUserPolicy, webrunVcs } = await import(process.env.ENGINE ?? "../../../../src/index.ts");
const { nodeBundler } = await import(process.env.ENGINE_NODE ?? "../../../../src/node/index.ts");
const files = {
  "Top/process.json": JSON.stringify({ name: "Top", version: 1, description: "Top" }),
  "Top/process.fsm.json": JSON.stringify({ key: "Top", description: "Top", outcome: "Over.", transitions: [["", "*", "Wait"], ["Wait", "done", ""]], states: [{ key: "Wait", description: "Waits.", outcome: "Over.", events: { done: "Never." } }] }),
  "Top/triggers/top.ts": `import { observe } from "@statewalker/fsm.process/triggers";\nexport const Wait = observe({ watch: ["clock"] }, () => undefined);`,
};
const { bundles } = await buildLibrary(files, { bundler: nodeBundler() });
const actor = { kind: "service", id: "host" };
const found = {};
for (let cut = 0; ; cut++) {
  const mem = new MemFilesApi();
  let left = cut, dead = false;
  const cutting = new Proxy(mem, { get: (t, k) => (["write", "remove", "move", "copy"].includes(k) ? async (...a) => { if (left-- <= 0) dead = true; if (dead) throw new Error("the machine has stopped"); return t[k](...a); } : typeof t[k] === "function" ? t[k].bind(t) : t[k]) });
  const engine = (api) => {
    const store = filesRunStore(api);
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const engine = createEngine({ runStore: store, clock: manualClock(0), policy: singleUserPolicy(actor), extensions: [history.extension], loader: importLoader(async (h) => bundles.find((b) => b.manifest.hash === h)) });
    history.attach?.(engine);
    return { start: (o) => engine.start(o), resume: (id) => history.resume(id) };
  };
  const start = (api) => engine(api).start({ process: bundles[0].manifest.hash, actor, runId: "r" });
  await start(cutting).catch(() => {});
  await new Promise((r) => setTimeout(r, 20));
  if (!dead) break;
  const say = (p) => p.then(() => "works", (e) => `${e.constructor.name}: ${e.message}`.slice(0, 90));
  const resumed = await say(engine(mem).resume("r"));
  const how = `resume ${resumed}${resumed === "works" ? "" : `; start again ${await say(start(mem))}`}`;
  (found[how] ??= []).push(cut);
}
for (const [how, cuts] of Object.entries(found)) console.log(`stopped at write ${cuts.map((c) => c + 1).join(", ")}: ${how}`);
process.exit(0);
