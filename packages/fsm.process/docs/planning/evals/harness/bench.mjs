// The test machine of prompt tune-lost. It runs outside the agents' reach; ./bench asks it over a socket.
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { random } from "../prompts/make.mjs";

const LIMIT = 36;
const RANGE = { workers: [1, 64], batch: [1, 512], flushMs: [1, 200], cacheMb: [0, 1024] };
const DEMAND = 1000;

/** What the service does with these settings, without noise. */
export function service({ workers, batch, flushMs, cacheMb, codec }) {
  const hit = Math.min(0.98, 1 - Math.exp(-cacheMb / 140));
  const cpu = 1.2 + (1 - hit) * 6 + { none: 0, lz4: 0.15, zstd: 0.9 }[codec]; // ms a row
  const wait = Math.min(flushMs, (batch * workers * 1000) / DEMAND); // until a batch is sent
  const rows = Math.max(1, Math.min(batch, (DEMAND * wait) / 1000 / workers)); // rows in it
  const lock = 25 + 0.5 * rows * { none: 1, lz4: 0.45, zstd: 0.35 }[codec]; // only one commit at a time
  const cores = Math.min(workers, 8) - Math.max(0, workers - 8) * 0.05;
  const cpuCap = (Math.max(1, cores) * 1000) / cpu;
  const lockCap = (rows * 1000) / lock;
  const cap = Math.min(cpuCap, lockCap);
  const rho = DEMAND / cap;
  const queue = rho >= 0.99 ? 900 * rho : (10 * rho) / (1 - rho);
  const gc = Math.max(0, cacheMb - 640) * 0.25;
  return {
    rps: Math.min(DEMAND, cap),
    p95: 0.9 * wait + 1.5 * lock + queue + gc,
    fill: rows,
    hit,
    lock: Math.min(1, DEMAND / lockCap),
    cpu: Math.min(1, DEMAND / cpuCap),
    gc,
  };
}
export const good = (s, slack = 0.02) => {
  const r = service(s);
  return r.rps >= 900 * (1 - slack) && r.p95 <= 180 * (1 + slack);
};
export function settingsProblem(s) {
  for (const [k, [a, b]] of Object.entries(RANGE))
    if (!Number.isInteger(s?.[k]) || s[k] < a || s[k] > b)
      return `${k} must be a whole number from ${a} to ${b}`;
  if (!["none", "lz4", "zstd"].includes(s.codec)) return "codec must be none, lz4 or zstd";
}

/** Serves ./bench on `socket`, one after the other; every measurement goes to `log`. */
export function serveBench(socket, log, onMeasured = () => {}) {
  mkdirSync(dirname(socket), { recursive: true });
  rmSync(socket, { force: true });
  let queue = Promise.resolve();
  const server = createServer((c) => {
    c.on("error", () => {});
    c.once("data", (b) => {
      queue = queue.then(async () => {
        const args = JSON.parse(String(b));
        const s = { workers: 4, batch: 16, flushMs: 50, cacheMb: 64, codec: "none" };
        for (let i = 0; i < args.length; i += 2) {
          const k = args[i].replace(/^--/, "");
          if (!(k in s)) return c.end(JSON.stringify({ error: `unknown setting ${args[i]}` }));
          s[k] = k === "codec" ? args[i + 1] : Number(args[i + 1]);
        }
        const bad = settingsProblem(s);
        if (bad) return c.end(JSON.stringify({ error: bad }));
        const n = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").length : 0;
        if (n >= LIMIT) return c.end(JSON.stringify({ error: "no measurements left" }));
        await new Promise((r) => setTimeout(r, 3000));
        const v = service(s);
        const noise = random(n * 7919 + 13);
        const e = () => 1 + (noise() - 0.5) * 0.04;
        const text = [
          `rows a second   ${Math.round(v.rps * e())}`,
          `p95 delay       ${Math.round(v.p95 * e())} ms`,
          `rows in a batch ${v.fill.toFixed(1)}`,
          `cache hits      ${Math.round(v.hit * 100)}%`,
          `cpu busy        ${Math.round(v.cpu * 100)}%`,
          `commit lock     ${Math.round(v.lock * 100)}% held`,
          `gc pauses       ${Math.round(v.gc)} ms`,
          `measurement ${n + 1} of ${LIMIT}`,
        ].join("\n");
        appendFileSync(
          log,
          `${JSON.stringify({ at: Date.now(), s, rps: Math.round(v.rps), p95: Math.round(v.p95), good: good(s, 0) })}\n`,
        );
        c.end(JSON.stringify({ text }));
        onMeasured(n + 1);
      });
    });
  });
  server.listen(join(socket));
  return server;
}
