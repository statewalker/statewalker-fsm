// The engine's unloading and a slow store, without any of this folder's kit. A child writes a shared fact,
// which some bystanders watch, and asks for a job. When the job is done it goes on, starts a grandchild and writes again.
//   node checks/unloading.mjs [rounds]      with and without `hotSet`, on a store that takes 0 to 3 ms for a write, in order
import { MemFilesApi } from "@statewalker/webrun-files-mem";
const { buildLibrary, createEngine, createHistory, filesRunStore, importLoader, manualClock, singleUserPolicy, webrunVcs } = await import(process.env.ENGINE ?? "../../../../src/index.ts");
const { nodeBundler } = await import(process.env.ENGINE_NODE ?? "../../../../src/node/index.ts");
const leaf = (key, events) => ({ key, description: key, outcome: "Left.", events, outputs: { variables: [{ name: "none", required: false }] } });
const chart = (key, transitions, states, more) => JSON.stringify({ key, description: key, outcome: "Over.", transitions, states, ...more });
const about = (name, more) => JSON.stringify({ name, version: 1, description: name, ...more });
const observe = `import { observe } from "@statewalker/fsm.process/triggers";\n`;
const put = `const put = async (ctx, f, v = "1") => { for (;;) try { return await ctx.shared.write(f, v, { version: (await ctx.shared.read(f))?.version }); } catch (e) { if (e?.code !== "stale") throw e; } };\n`;
const files = {
  "Top/process.json": about("Top"),
  "Top/process.fsm.json": chart("Top", [["", "*", "Start"], ["Start", "done", ""], ["Start", "childFailed", "Bad"], ["Bad", "seen", ""]], [{ ...leaf("Start", { done: "It has ended." }), spawns: ["Child", "Bystander"] }, leaf("Bad", { seen: "Seen." })]),
  "Top/handlers/main/top.ts": `export const Start = (ctx) => { ctx.spawn("child", { process: "Child" }); for (const n of [1, 2, 3]) ctx.spawn("bystander-" + n, { process: "Bystander" }); };`,
  "Top/triggers/top.ts": `${observe}export const Start = observe({ watch: ["children:Start"] }, (d) => d.get("children:Start").completed ? "done" : undefined);\nexport const Bad = observe({ watch: ["clock"] }, () => undefined);`,
  "Child/process.json": about("Child", process.env.NO_EXPORTS ? {} : { exports: { shared: [{ path: "other.json", merge: true }] } }),
  "Child/process.fsm.json": chart("Child", [["", "*", "Before"], ["Before", "written", "Ask"], ["Ask", "answered", "Work"], ["Work", "done", ""]], [leaf("Before", { written: "The fact is there." }), leaf("Ask", { answered: "There is an answer." }), {
    key: "Work", description: "Work", outcome: "Over.", spawns: ["Grandchild"], events: { done: "Done." }, transitions: [["", "*", "Wait"], ["Wait", "done", ""]], states: [leaf("Wait", { done: "The grandchild has said so." })] }]),
  "Child/handlers/main/child.ts": `${put}export const Before = (ctx) => put(ctx, "other.json", "1");\nexport const Ask = (ctx) => void ctx.job("ask", { kind: "call", input: {}, dedupe: true });\nexport const Work = (ctx) => void ctx.spawn("grandchild", { process: "Grandchild" });\nexport const Wait = (ctx) => put(ctx, "other.json", "2");`,
  "Child/triggers/child.ts": `${observe}export const Before = observe({ watch: ["shared:/other.json"] }, (d) => d.get("shared:/other.json") ? "written" : undefined);\nexport const Ask = observe({ watch: ["job:ask", "shared:/other.json"] }, (d) => d.get("job:ask")?.status === "done" ? "answered" : undefined);\nexport const Wait = observe({ watch: ["shared:/word.json"] }, (d) => d.get("shared:/word.json") ? "done" : undefined);`,
  "Bystander/process.json": about("Bystander"),
  "Bystander/process.fsm.json": chart("Bystander", [["", "*", "Look"], ["Look", "never", ""]], [leaf("Look", { never: "Never." })]),
  "Bystander/triggers/bystander.ts": `${observe}export const Look = observe({ watch: ["shared:/other.json"] }, () => undefined);`,
  "Grandchild/process.json": about("Grandchild", process.env.NO_EXPORTS ? {} : { exports: { shared: [{ path: "word.json", merge: true }] } }),
  "Grandchild/process.fsm.json": chart("Grandchild", [["", "*", "Say"], ["Say", "said", ""]], [leaf("Say", { said: "Said." })]),
  "Grandchild/handlers/main/grandchild.ts": `${put}export const Say = (ctx) => put(ctx, "word.json");`,
  "Grandchild/triggers/grandchild.ts": `${observe}export const Say = observe({ watch: ["shared:/word.json"] }, (d) => d.get("shared:/word.json") ? "said" : undefined);`,
};
const { bundles, valid, issues } = await buildLibrary(files, { bundler: nodeBundler() });
if (!valid) throw new Error(issues.filter((i) => i.severity === "error").map((i) => i.message).join("\n"));
const hash = (n) => bundles.find((b) => b.manifest.name === n).manifest.hash;
const actor = { kind: "service", id: "host" };
async function round(hotSet) {
  const mem = new MemFilesApi();
  let line = Promise.resolve();
  const late = () => new Promise((r) => setTimeout(r, Math.random() * 3));
  const slow = new Proxy(mem, { get: (t, k) => (k === "write" ? async (...a) => (await (line = line.then(late)), t.write(...a)) : typeof t[k] === "function" ? t[k].bind(t) : t[k]) });
  const store = filesRunStore(slow);
  const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
  const engine = createEngine({
    runStore: store, clock: manualClock(0), policy: singleUserPolicy(actor), extensions: [history.extension], hotSet,
    loader: importLoader(async (h) => bundles.find((b) => b.manifest.hash === h)), jobs: { call: { run: async () => ({ ok: true }) } },
  });
  let why;
  engine.bus.on("step", (e) => (why ??= (e.facts ?? e.step?.facts)?.message));
  const run = await engine.start({ process: hash("Top"), actor, runId: "r" });
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setTimeout(r, 10));
    const all = run.snapshot();
    const top = all.find((x) => x.process === "Top");
    if (top.status !== "running") return "went through";
    if (top.machine.path.at(-1) === "Bad") return `a child failed: ${why ?? ""}`;
  }
  return `stands still: ${run.snapshot().map((x) => `${x.process} ${x.status} ${x.machine.path.at(-1) ?? ""}`).join(", ")}`;
}
for (const hotSet of [true, false]) {
  const found = {};
  for (const r of await Promise.all(Array.from({ length: Number(process.argv[2] ?? 30) }, () => round(hotSet)))) found[r] = (found[r] ?? 0) + 1;
  console.log(`hotSet: ${hotSet}`, JSON.stringify(found));
}
process.exit(0);
