// The checks a (pure), c, d and e with children of a few states. node checks/small.mjs → results/checks-small.json
import { writeFileSync } from "node:fs";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { runtime } from "../kit/host.mjs";
import { library } from "../kit/run.mjs";

const { bundles, root } = await library(new URL("small", import.meta.url).pathname);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function lab({ calls = 30 } = {}) {
  const files = new MemFilesApi();
  const hook = {}; // hook.written: called after each write of the store
  const store = new Proxy(files, {
    get: (t, k) => (k === "write" ? async (...a) => (await t.write(...a), hook.written?.(a[0])) : typeof t[k] === "function" ? t[k].bind(t) : t[k]),
  });
  let n = 0;
  const rt = await runtime(bundles, root, store)({ now: () => 1000, call: async () => (await pause(calls), { ok: true }) });
  const send = (values = [], children = []) => rt.handle({ id: `e${++n}`, payload: { values, children } });
  const kids = () => Object.fromEntries(rt.run.snapshot().filter((i) => i.process !== "Lab").map((i) => [i.variables.id ?? i.instance, { at: i.machine.path.join("/"), status: i.status, saw: i.variables.saw ?? [], event: i.event }]));
  const shared = async (f) => JSON.parse(await textOf(files, f));
  return { rt, send, kids, files, hook, shared };
}
async function textOf(files, name) {
  for await (const f of files.list("/", { recursive: true }))
    if (f.path.endsWith(`/shared/${name}`)) {
      let s = "";
      const d = new TextDecoder();
      for await (const c of files.read(f.path)) s += d.decode(c, { stream: true });
      return s;
    }
}
const FOUR = ["Now", "Cursor", "Count", "List"];
const four = FOUR.map((k) => [k, { id: k }]);
const saw = (l) => Object.fromEntries(FOUR.map((k) => [k, l.kids()[k].saw.join(" ") || "-"]));
const out = {};

// a. N children decide against each other at once
{
  const rounds = 200;
  const wins = {};
  let bad = 0, again = 0;
  for (let r = 0; r < rounds; r++) {
    const l = await lab();
    const words = ["pay", "cancel", "drop"];
    await l.send([], words.map((w) => ["Decider", { id: w, word: w }]));
    await l.send(["go"]);
    const k = l.kids();
    const { race: { is } } = await l.shared("race.json");
    const tries = Object.values(await l.shared("tries.json")).reduce((a, b) => a + b, 0);
    wins[is] = (wins[is] ?? 0) + 1;
    again += tries - 3;
    if (!words.every((w) => k[w].at === `Decider/${w === is ? "Won" : "Lost"}`)) bad++;
  }
  out.a = { rounds, wins, askedAgainAfterAStaleWrite: again, roundsWithDisagreementAtTheEnd: bad };
}
// c. changes one after another
async function c(name, how, options) {
  const l = await lab(options);
  await l.send([], four);
  await how(l);
  await pause(options?.calls ?? 30);
  await l.send(); // comes to rest
  out.c = { ...out.c, [name]: saw(l) };
}
await c("one change at a time, each dealt with before the next", async (l) => { for (const v of ["red", "green", "red"]) await l.send([v]); });
await c("red, green, red at once, while all wait", (l) => l.send(["red", "green", "red"]));
await c("red, then green and red while each is still busy with the first", async (l) => {
  const first = l.send(["red"]);
  await pause(100);
  const second = l.send(["green"]);
  await pause(60);
  await Promise.all([first, second, l.send(["red"])]);
}, { calls: 400 });
await c("red and back to off while each is still busy with red; then nothing", async (l) => {
  const first = l.send(["red"]);
  await pause(100);
  await Promise.all([first, l.send(["off"])]);
}, { calls: 300 });
await c("red; the machine stops before anyone looked; opened again", async (l) => {
  const stopped = new Promise((r) => {
    l.hook.written = (path) => {
      if (!path.endsWith("/shared/light.json")) return;
      delete l.hook.written;
      out.reactedBeforeTheStop = Object.values(l.kids()).filter((k) => k.saw.length).length;
      l.rt.restart();
      r();
      return new Promise(() => {});
    };
  });
  await Promise.race([l.send(["red"]), stopped]);
  await l.rt.tick();
});
// d. children that start after the changes
{
  const l = await lab();
  await l.send(["red", "green", "red"]);
  await l.send([], four);
  out.d = saw(l);
}
// e. an event that the present state does not take
{
  const l = await lab();
  await l.send([], [["Deaf", { id: "early" }], ["Deaf", { id: "wrong" }]]);
  await l.send(["red"]); // A does not ask for red
  const inA = l.kids().early.at;
  await l.send(["one"]);
  const inB = l.kids().early.at;
  await l.send(["red"]); // B's trigger answers "red", which the chart of B has no way for
  const { early } = l.kids();
  const parent = l.rt.run.snapshot().find((i) => i.process === "Lab");
  const m = await lab();
  await m.send([], [["Deaf", { id: "early" }]]);
  await m.send(["one"]);
  await m.send(["two"]);
  await m.send(["red"]);
  out.e = { "red in A, whose trigger does not ask for it": `stays in ${inA}`, "then one": `goes to ${inB}`, "red in B, whose trigger names it but whose chart has no way": early, "the parent": `${parent.status} ${parent.machine.path.join("/")}`, "red in C, which takes it": m.kids().early.at };
}
console.log(JSON.stringify(out, null, 1));
writeFileSync(new URL("../results/checks-small.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
process.exit(0);
