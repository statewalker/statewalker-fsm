// How long one change of a shared fact takes to reach all children, and a general assembly with many members.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { runtime } from "../kit/host.mjs";
import { library } from "../kit/run.mjs";
const at = (f) => new URL(f, import.meta.url).pathname;
const small = await library(at("small")), assembly = await library(at("../assembly"));
const bytes = async (files) => { let s = 0; for await (const f of files.list("/", { recursive: true })) s += f.size ?? 0; return Math.round(s / 1024); };
for (const N of (process.argv[2] ?? "10,50,200,1000").split(",").map(Number)) {
  const files = new MemFilesApi();
  let n = 0;
  const rt = await runtime(small.bundles, small.root, files)({ now: () => 1000, call: () => new Promise(() => {}) });
  let first, last, count = 0;
  const send = (values, children) => rt.handle({ id: `e${++n}`, payload: { values, children } });
  await send([], Array.from({ length: N }, (_, i) => ["Now", { id: `k${i}` }]));
  rt.engine.bus.on("step", (e) => { if (e.event === "changed" || e.step?.event === "changed") { count++; last = performance.now(); first ??= last; } });
  let written;
  rt.engine.bus.on("data.written", () => { written ??= performance.now(); });
  const t = performance.now();
  void send(["red"], []);
  while (count < N && performance.now() - t < 20_000) await new Promise((r) => setTimeout(r, 5));
  console.log(`${N} children: ${count} reacted; first after ${Math.round(first - t)} ms, last after ${Math.round(last - t)} ms`);
}
for (const N of (process.argv[3] ?? "12,50,100").split(",").map(Number)) {
  const files = new MemFilesApi();
  const D = 864e5, H = 36e5;
  let now = D, n = 0, calls = 0, lastCall;
  const rt = await runtime(assembly.bundles, assembly.root, files)({ now: () => now, call: async () => (calls++, (lastCall = performance.now()), { ok: true }) });
  const say = async (type, payload) => { now += 1000; const t = performance.now(), c = calls; await rt.handle({ id: `e${++n}`, type, payload, at: now }); return `${type}: ${calls - c} calls, the last after ${calls > c ? Math.round(lastCall - t) : "-"} ms`; };
  const t0 = performance.now();
  for (let i = 1; i <= N; i++) { await say("member.joined", { member: `m${i}`, email: "x@mail.example" }); await say("fee.paid", { member: `m${i}` }); }
  const joined = performance.now() - t0;
  const date = 60 * D;
  await say("meeting.called", { meeting: "g", date });
  await say("motion.sent", { motion: "t1", by: "m1", title: "", text: "", changesArticles: false, about: null, responsible: "m2" });
  await say("motion.supported", { motion: "t1", by: "m2" });
  await say("motion.supported", { motion: "t1", by: "m3" });
  const t1 = performance.now(), c1 = calls;
  while (rt.wake() <= date - 20 * D) { now = Math.max(now, rt.wake()); await rt.tick(); }
  const invited = `the invitation: ${calls - c1} calls in ${Math.round(performance.now() - t1)} ms`;
  now = date - 10 * D;
  const w = await say("motion.withdrawn", { motion: "t1", by: "m1" });
  const s = await say("motion.takenOver", { motion: "t1", by: "m2" });
  for (let i = 1; i <= N / 2; i++) await say("member.arrived", { member: `m${i}` });
  now = date;
  await say("meeting.opened", {});
  await say("vote.opened", { motion: "t1" });
  const t2 = performance.now();
  for (let i = 1; i <= N / 2; i++) await say("ballot.cast", { motion: "t1", by: `m${i}`, for: `m${i}`, choice: "yes" });
  const cast = performance.now() - t2;
  const v = await say("vote.closed", { motion: "t1" });
  console.log(`assembly, ${N} members: joined and paid ${(joined / N / 2).toFixed(0)} ms an event; ${invited}; ${w}; ${s}; a ballot ${(cast / (N / 2)).toFixed(0)} ms; ${v}; store ${await bytes(files)} KB after ${n} events`);
}
process.exit(0);
