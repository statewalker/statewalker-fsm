// Shared facts and the triggers that watch them. This file is copied into lib/ of every process (see library.mjs).
//
// A shared file is a map: id -> what is known of it. A condition is one question about shared facts, written once and
// used by every process it concerns: `watch` names the data, `holds` says no (false), yes (true), or yes with
// variables to set. `first` makes the trigger of a state from its events and their conditions, in order.
import { observe } from "@statewalker/fsm.process/triggers";

// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
type Any = any;
export type View = { get(key: string): Any; now(): number; reached(t?: number): boolean };
export type Condition = {
  watch: string[];
  holds(d: View): boolean | undefined | Record<string, unknown>;
};

/** A shared file, as a trigger sees it. */
export const facts = (d: View, file: string): Record<string, Any> =>
  JSON.parse(d.get(`shared:/${file}.json`) ?? "{}");
export const shared = (...files: string[]) => files.map((f) => `shared:/${f}.json`);

export function first(...rules: [event: string, condition: Condition][]) {
  const watch = [...new Set(rules.flatMap(([, c]) => c.watch))];
  const trigger = observe({ watch }, (d) => {
    for (const [event, c] of rules) {
      const found = c.holds(d as View);
      if (found) return found === true ? event : { event, assign: found };
    }
  });
  return Object.assign(trigger, { rules }); // for the table made by code
}

/** As `first`, for facts that are numbered in the order they were heard: a condition gives the number `n` of what it found,
 *  and the lowest goes first; one without a number (a time that has come) goes last. `wait` holds the later ones back: it
 *  can not be judged yet. The number is kept in the variable `seen`. */
export function inOrder(...rules: [event: string, condition: Condition][]) {
  const watch = [...new Set(["var:seen", ...rules.flatMap(([, c]) => c.watch)])];
  const trigger = observe({ watch }, (d) => {
    let best: { event: string; n: number; found: Any } | undefined;
    for (const [event, c] of rules) {
      const found = c.holds(d as View) as Any;
      const n = found?.n ?? Number.MAX_VALUE;
      if (found && (!best || n < best.n)) best = { event, n, found };
    }
    if (!best || best.found.wait) return;
    const { n, ...assign } = best.found;
    return { event: best.event, assign: n === undefined ? assign : { ...assign, seen: n } };
  });
  return Object.assign(trigger, { rules });
}

/** One change of one shared fact. `to` sees the fact (and all of its file) as it is and gives the new one, or nothing to leave it: if somebody
 *  wrote in between, it is asked again, so the first of two decisions wins. */
export async function change(ctx: Any, file: string, id: string, to: (old: Any, all: Any) => Any) {
  for (;;) {
    const at = await ctx.shared.read(`${file}.json`);
    const all = JSON.parse(at?.content ?? "{}");
    const next = to(all[id], all);
    if (next === undefined || JSON.stringify(next) === JSON.stringify(all[id])) return;
    try {
      await ctx.shared.write(`${file}.json`, JSON.stringify({ ...all, [id]: next }), {
        version: at?.version,
      });
      return;
    } catch (e) {
      if ((e as Any)?.code !== "stale") throw e;
    }
  }
}

/** An outside call, as a recorded job. `key` names the act: done once, however often it is asked for. */
export const call = (ctx: Any, name: string, op: string, input: Any, key: string) =>
  ctx.job(name, { kind: "call", input: { op, input, key }, dedupe: true });
/** The outside call `name` has its answer; `to` may refuse it or make variables of it. */
export const answered = (name: string, to: (answer: Any, d: View) => Any = () => true) => ({
  watch: [`job:${name}`, "clock"],
  holds: (d: View) => {
    const job = d.get(`job:${name}`);
    return job?.status === "done" ? to(job.outcome, d) : false;
  },
});
/** All of these calls have an answer (those never asked for do not count). */
export const allAnswered = (...names: string[]): Condition => ({
  watch: names.map((n) => `job:${n}`),
  holds: (d) => names.every((n) => !d.get(`job:${n}`) || d.get(`job:${n}`).status === "done"),
});

/** The parent's ear: takes the outside events one after the other, writes each down as a fact, starts the children it
 *  brings. `note` must be harmless when done twice. */
export async function listen(ctx: Any, note: (e: Any, n: number) => Promise<void>, children: (e: Any, n: number) => [string, Any][]) {
  let last: string | undefined;
  for (let n = 1; ; n++) {
    const { payload: e } = await ctx.step.waitForEvent(`event ${n}`, { type: "event", timeout: "3650 days" });
    if (e.id === last) continue; // delivered again after a stop
    last = e.id;
    await ctx.step.do(`note ${n}`, async () => void (await note(e, n)));
    for (const [process, parameters] of children(e, n))
      ctx.spawn(`${process}-${Object.values(parameters).join("-")}`.replace(/[^\w.-]/g, "-"), { process, parameters });
  }
}
