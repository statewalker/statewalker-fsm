// Time by triggers alone: "two days before the date" (the date is moved on the way) and "every day while closing".
import { runtime } from "../kit/host.mjs";
import { library } from "../kit/run.mjs";
const { bundles, root } = await library(new URL("small", import.meta.url).pathname);
const DAY = 864e5;
let now = DAY, n = 0;
const rt = await runtime(bundles, root)({ now: () => now, call: async () => ({ ok: true }) });
const send = (values, children = []) => rt.handle({ id: `e${++n}`, payload: { values, children } });
const until = async (t) => {
  while (rt.wake() <= t) { now = Math.max(now, rt.wake()); await rt.tick(); }
  now = t;
};
await send([20 * DAY], [["Clock", { id: "c" }]]);
await until(5 * DAY);
await send([10 * DAY]); // the date comes nearer
await until(9 * DAY);
await rt.restart(); // and a stop between two days
await until(13.5 * DAY);
await send(["off"]);
await until(30 * DAY);
const c = rt.run.snapshot().find((i) => i.process === "Clock");
console.log("fired on the days", c.variables.times.map((t) => t / DAY).join(", "), "|", c.status);
process.exit(0);
