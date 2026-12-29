// A small durable runner for the scripts: `step.do`, `step.sleep`, `step.waitForEvent`, as the platform's jobs have them
// (Cloudflare Workflows): the script runs again from its top after a restart or a rest, and steps done are not done again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Json } from "../cases.ts";

export class NonRetryableError extends Error {
  name = "NonRetryableError";
}
const UNIT: Record<string, number> = {
  second: 1e3,
  minute: 6e4,
  hour: 36e5,
  day: 864e5,
  week: 6048e5,
};
export const ms = (d: string | number) => {
  if (typeof d === "number") return d;
  const m = /^([\d.]+)\s*(second|minute|hour|day|week)s?$/.exec(d.trim());
  if (!m) throw new Error(`"${d}" is no duration ("5 minutes")`);
  return Number(m[1]) * UNIT[m[2]];
};
type Kept = {
  done?: true;
  at?: number;
  value?: Json;
  error?: string;
  tries?: number;
  until?: number;
};

export function durable(o: {
  run(event: Json, step: Json, env: Json): Promise<unknown>;
  event: Json;
  env: Json;
  file: string;
  now(): number;
}) {
  let journal: Record<string, Kept> = existsSync(o.file)
    ? JSON.parse(readFileSync(o.file, "utf8"))
    : {};
  let events: { type: string; payload: Json }[] = [];
  let ended: string | undefined;
  let wakeAt: number | undefined;
  /** A restart makes whatever still runs of the script belong to nobody. */
  let life = 0;
  /** Work under way outside the script: a pass ends when there is none and every step it waits for rests. */
  let active = 0;
  let moved = 0;
  let quiet: (() => void) | undefined;
  const look = () => {
    const then = moved;
    setTimeout(() => {
      if (active === 0 && moved === then) quiet?.();
    }, 15);
  };
  /** Counts work a pass must wait for. */
  async function busy<T>(f: () => Promise<T>): Promise<T> {
    active++;
    try {
      return await f();
    } finally {
      active--;
      moved++;
      look();
    }
  }

  async function pass() {
    const mine = ++life;
    const seen: Record<string, number> = {};
    wakeAt = undefined;
    const gone = () => new Promise<never>(() => {});
    const save = () => mine === life && writeFileSync(o.file, JSON.stringify(journal));
    const at = (name: string) => {
      seen[name] = (seen[name] ?? 0) + 1;
      const k = `${name}#${seen[name]}`;
      journal[k] ??= {};
      return journal[k];
    };
    const rest = (t: number) => {
      wakeAt = Math.min(wakeAt ?? Infinity, t);
      moved++;
      look();
      return new Promise<never>(() => {});
    };
    const step = {
      async do(name: string, a: Json, b?: Json) {
        const fn = b ?? a;
        const cfg = b ? a : {};
        const limit = cfg.retries?.limit ?? 5;
        const first = ms(cfg.retries?.delay ?? "10 seconds");
        const back = cfg.retries?.backoff ?? "exponential";
        const k = at(name);
        while (true) {
          if (k.done) {
            if (k.error !== undefined) throw new Error(k.error);
            return k.value;
          }
          if (k.until !== undefined && o.now() < k.until) await rest(k.until);
          try {
            const v = await busy<Json>(async () => fn({ attempt: (k.tries ?? 0) + 1 }));
            if (mine !== life) await gone();
            k.done = true;
            k.at = o.now();
            // what a step gives is kept as JSON
            k.value = v === undefined ? undefined : JSON.parse(JSON.stringify(v));
            save();
          } catch (e) {
            if (mine !== life) await gone();
            k.tries = (k.tries ?? 0) + 1;
            if ((e as Error).name === "NonRetryableError" || k.tries > limit) {
              k.done = true;
              k.at = o.now();
              k.error = (e as Error).message;
            } else {
              const n = k.tries;
              k.until =
                o.now() +
                (back === "constant"
                  ? first
                  : back === "linear"
                    ? first * n
                    : first * 2 ** (n - 1));
            }
            save();
          }
        }
      },
      async sleep(name: string, d: string | number) {
        const k = at(name);
        k.until ??= o.now() + ms(d);
        save();
        if (o.now() < k.until) await rest(k.until);
      },
      async sleepUntil(name: string, t: Date | number) {
        const k = at(name);
        k.until ??= Number(t);
        save();
        if (o.now() < k.until) await rest(k.until);
      },
      async waitForEvent(name: string, w: { type: string; timeout?: string | number }) {
        const k = at(name);
        if (!k.done) {
          k.until ??= o.now() + ms(w.timeout ?? "1 day");
          const i = events.findIndex((e) => e.type === w.type);
          if (i >= 0) {
            k.done = true;
            k.at = o.now();
            k.value = { type: w.type, payload: events[i].payload };
            events.splice(i, 1);
          } else if (o.now() >= k.until) {
            k.done = true;
            k.at = o.now();
            k.error = `timed out waiting for ${w.type}`;
          }
          save();
          if (!k.done) await rest(k.until);
        }
        if (k.error !== undefined) throw new Error(k.error);
        return k.value;
      },
    };
    const resting = new Promise<void>((r) => {
      quiet = r;
    });
    const script = async () => {
      try {
        const v = await o.run({ payload: o.event, timestamp: new Date(o.now()) }, step, o.env);
        if (mine === life)
          ended = `done${v === undefined ? "" : `: ${JSON.stringify(v).slice(0, 200)}`}`;
      } catch (e) {
        if (mine === life) ended = `failed: ${(e as Error).message}`;
      }
    };
    await Promise.race([script(), resting]);
  }
  return {
    pass,
    busy,
    send: (type: string, payload: Json) => events.push({ type, payload }),
    restart() {
      life++;
      active = 0;
      journal = existsSync(o.file) ? JSON.parse(readFileSync(o.file, "utf8")) : {};
      events = [...events];
    },
    end: () => ended,
    wake: () => (ended ? undefined : wakeAt),
  };
}
