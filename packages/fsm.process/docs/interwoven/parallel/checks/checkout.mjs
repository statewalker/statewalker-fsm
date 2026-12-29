// The checks a and b on the whole checkout, played in the earlier harness.
//   node checks/checkout.mjs race <rounds>        money and cancel handed over together, the store slow by chance
//                                               IN_ORDER=1 keeps the order of the writes; HOT=1 lets the engine unload
//   node checks/checkout.mjs stop <part> <of>     a hard stop after (and one before) each write of the store, one per play
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { playCase } from "../../harness/host.mjs";
import { play, silent } from "../../processes/checkout/world.mjs";
import { runtime } from "../kit/host.mjs";
import { library } from "../kit/run.mjs";

const { bundles, root } = await library(new URL("../checkout", import.meta.url).pathname);
const never = new Promise(() => {});
const items = [{ sku: "lamp-1", qty: 1, price: 100 }];
const E = (at, type, payload) => ({ at, type, payload });
const START = [
  E("1 hours", "customer.registered", { email: "ada@mail.example", name: "ada", basket: "b1" }),
  E("2 hours", "basket.changed", { basket: "b1", items }),
  E("3 hours", "basket.order", { basket: "b1", email: "ada@mail.example" }),
];
const plan = (after, more = {}) => ({ links: { "ada@mail.example": [["10 minutes"]] }, pays: { b1: [{ notices: [{ after, says: "confirmed" }], ...more }] }, parcel: { b1: { notices: [{ after: "2 days", says: "collected" }] } } });
export const SCENES = {
  "money, a moment later the cancel": { events: [...START, E("5 hours", "customer.cancelled", { basket: "b1" })], plan: plan("2 hours") },
  "the cancel, a moment later the money of a slow bank": { events: [...START, E("299 minutes", "customer.cancelled", { basket: "b1" })], plan: plan("2 hours", { slow: true }) },
};
/** Plays a scene. `hooks.write(path, n)` is asked around each write; "before"/"after" stops the machine there. */
async function run(scene, { stopAt, side, together, jitter } = {}) {
  const files = new MemFilesApi();
  let n = 0, crash, held, line = Promise.resolve();
  const store = new Proxy(files, {
    get: (t, k) => {
      if (typeof t[k] !== "function") return t[k];
      if (k !== "write") return t[k].bind(t);
      return async (...a) => {
        const me = ++n;
        const late = () => new Promise((r) => setTimeout(r, Math.random() * jitter));
        if (jitter) await (process.env.IN_ORDER ? (line = line.then(late)) : late());
        if (me === stopAt && side === "before") return crash(), never;
        await t.write(...a);
        if (me === stopAt) return crash(), never;
      };
    },
  });
  const wrapped = async (env) => {
    const rt = await runtime(bundles, root, store)(env);
    const guard = async (work) => {
      const stopped = new Promise((r) => (crash = () => (rt.restart(), r("stopped"))));
      return Promise.race([work(), stopped]);
    };
    return {
      ...rt,
      async handle(e) {
        if (together && (e.type === "payment.notice" || e.type === "customer.cancelled") && !held?.done) {
          if (!held) return void (held = { e }); // keep it back: handed over with the other
          held.done = true;
          await Promise.all((Math.random() < 0.5 ? [held.e, e] : [e, held.e]).map((x) => rt.handle(x)));
          await new Promise((r) => setTimeout(r, 300)); // simulated time stands still until the slow store is done
          return;
        }
        if ((await guard(() => rt.handle(e))) === "stopped") await rt.handle(e); // at least once
      },
      tick: async () => void ((await guard(() => rt.tick())) === "stopped" && (await rt.tick())),
      dump: () => rt.dump(),
    };
  };
  const seen = await playCase({ play, silent, scenario: SCENES[scene], runtime: wrapped, until: "60 days" });
  const calls = seen.records.map((r) => `${r.op}${r.input.kind ? ` ${r.input.kind}` : ""}${r.answer.ok ? "" : ` (${r.answer.code})`}`).sort();
  const ends = (seen.dump ?? []).map((l) => l.split(" ").slice(1, 4).join(" ")).filter((l) => !l.startsWith("Payment completed  ")).sort();
  return { calls, ends, problems: seen.problems, writes: n };
}
const key = (r) => JSON.stringify([r.calls, r.ends, r.problems]);
const [what, x, y] = process.argv.slice(2);
if (what === "race") {
  const found = {};
  for (let i = 0; i < Number(x); i++) {
    const r = await Promise.race([
      run(Object.keys(SCENES)[i % 2], { together: true, jitter: 3 }),
      new Promise((r) => setTimeout(r, 6000, { ends: "stuck" })),
    ]);
    found[key(r)] = (found[key(r)] ?? 0) + 1;
  }
  console.log(JSON.stringify(Object.entries(found).map(([k, n]) => ({ n, ends: JSON.parse(k) })), null, 1));
} else {
  for (const scene of Object.keys(SCENES)) {
    const good = await run(scene);
    let plays = 0;
    const other = [];
    for (let k = 1 + Number(x); k <= good.writes; k += Number(y))
      for (const side of ["before", "after"]) {
        const r = await run(scene, { stopAt: k, side });
        plays++;
        if (key(r) !== key(good)) other.push({ k, side, calls: r.calls, ends: r.ends, problems: r.problems });
      }
    console.log(JSON.stringify({ scene, writes: good.writes, plays, other: other.length, first: other[0], good: x === "0" ? [good.calls, good.ends] : undefined }));
  }
}
process.exit(0);
