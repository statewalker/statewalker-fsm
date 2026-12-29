// Check b with a real process and real files: node checks/kill.mjs <rounds> (HOT=1: with the engine's unloading)
// The shop runs in a process of its own on a folder of the disk and is killed (SIGKILL) again and again until it is through.
import { fork } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HOUR = 36e5;
const items = [{ sku: "lamp-1", qty: 1, price: 100 }];
const EVENTS = [
  [1, "customer.registered", { email: "ada@mail.example", name: "ada", basket: "b1" }],
  [2, "customer.linkClicked", { token: "ada@mail.example#1" }],
  [3, "basket.changed", { basket: "b1", items }],
  [4, "basket.order", { basket: "b1", email: "ada@mail.example" }],
  [5, "payment.notice", { payment: "p-1", says: "confirmed" }],
  [5, "customer.cancelled", { basket: "b1" }],
  [6, null],
].map(([h, type, payload], i) => ({ id: `e${i}`, type, payload, at: h * HOUR }));
const ANSWERS = { "warehouse.hold": { ok: true, hold: "h-1" }, "payments.request": { ok: true, payment: "p-1" }, "orders.write": { ok: true, order: "o-1" }, "courier.book": { ok: true, parcel: "c-1" } };
const read = (f, or) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : or);
const save = (f, v) => (writeFileSync(`${f}.new`, JSON.stringify(v)), renameSync(`${f}.new`, f));

if (process.send) {
  const home = process.argv[2];
  const { nodeRunStore } = await import("../../../../src/node/index.ts");
  const { runtime } = await import("../kit/host.mjs");
  const { library } = await import("../kit/run.mjs");
  const { bundles, root } = await library(new URL("../checkout", import.meta.url).pathname);
  const at = join(home, "at.json"), world = join(home, "world.json");
  const here = read(at, { next: 0, id: undefined });
  let now = EVENTS[here.next].at;
  const call = async (op, input, key) => {
    const w = read(world, {});
    w[`${op}${input.kind ? ` ${input.kind}` : ""} ${key}`] ??= 1;
    save(world, w);
    return ANSWERS[op] ?? { ok: true };
  };
  const rt = await runtime(bundles, root, nodeRunStore(join(home, "store")).files, here.id)({ now: () => now, call });
  process.send("up");
  await rt.tick();
  save(at, { next: here.next, id: rt.id });
  for (let i = here.next; i < EVENTS.length; i++) {
    now = EVENTS[i].at;
    if (EVENTS[i].type) await rt.handle(EVENTS[i]);
    else await rt.tick();
    save(at, { next: Math.min(i + 1, EVENTS.length - 1), id: rt.id });
  }
  process.send({ calls: Object.keys(read(world, {})).sort(), ends: rt.dump().map((l) => l.split(" ").slice(1, 4).join(" ")).sort() });
  await new Promise((r) => setTimeout(r, 50));
  process.exit(0);
}
async function round(most) {
  const home = mkdtempSync(join(tmpdir(), "kill-"));
  let kills = 0;
  for (;;) {
    const got = await new Promise((done) => {
      const c = fork(import.meta.filename, [home], { stdio: ["ignore", "ignore", "pipe", "ipc"] });
      let err = "";
      c.stderr.on("data", (d) => (err += d));
      let result;
      c.on("message", (m) => {
        if (m !== "up") return void (result = m);
        if (kills < most) setTimeout(() => c.kill("SIGKILL"), Math.random() * 220);
        else setTimeout(() => c.kill("SIGKILL"), 8000).unref();
      });
      c.on("exit", (code, signal) => done(result ?? (signal && kills < most ? "killed" : { broken: err.slice(0, 400) || `ended with ${code ?? signal}` })));
    });
    if (got !== "killed") {
      if (!got.broken) rmSync(home, { recursive: true, force: true });
      return { ...got, kills, home: got.broken && home };
    }
    kills++;
  }
}
const n = Number(process.argv[2] ?? 4);
const good = await round(0);
const found = {};
let kills = 0;
const part = async (m) => {
  for (let i = 0; i < m; i++) {
    const r = await round(6);
    kills += r.kills;
    const k = r.broken ? `broken ${r.broken} ${r.home}` : JSON.stringify([r.calls, r.ends]);
    found[k] = (found[k] ?? 0) + 1;
  }
};
await Promise.all([part(Math.ceil(n / 3)), part(Math.ceil(n / 3)), part(Math.ceil(n / 3))]);
console.log("undisturbed", JSON.stringify([good.calls ?? good, good.ends]));
console.log("kills", kills);
for (const [k, c] of Object.entries(found)) console.log(c, k === JSON.stringify([good.calls, good.ends]) ? "the same" : k);
