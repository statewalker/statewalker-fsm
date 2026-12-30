// Cases nobody wrote: people say anything at any time, the lead decides anything, the program stops now and then.
import { describe, expect, it } from "vitest";
import {
  holds,
  isOwed,
  toTell,
} from "../../docs/from-description-to-run/small-guide/shared/rules.ts";
import { type Json, planNamed, play } from "./helpers.ts";

const CASTS: Json = {
  "guest-talk": { Hanna: ["host"], Gus: ["guest"], Cara: ["caretaker"] },
  "boat-repair": {
    Finn: ["finder"],
    Kim: ["keeper"],
    Bo: ["board"],
    Bea: ["board"],
    Yard: ["yard"],
    Rowers: ["rowers"],
  },
};
const dice = (seed: number) => {
  let s = seed;
  return (n: number) => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223) | 0;
    return (s >>> 0) % n;
  };
};
async function anything(name: string, seed: number) {
  const d = dice(seed);
  const plan = planNamed(name);
  const cast = CASTS[name];
  const p = await play(plan, cast);
  const pick = <T>(xs: T[]) => xs[d(xs.length)] as T;
  const value = (f: Json) =>
    f.kind === "choice"
      ? pick(f.options as string[])
      : f.kind === "date"
        ? new Date(Date.parse(p.iso()) + (d(30) - 3) * 864e5).toISOString().slice(0, 10)
        : f.kind === "text"
          ? `something ${d(9)}`
          : "yes";
  let nth = 0;
  for (let i = 0; i < 25 && !p.g.closed(); i++) {
    const r = await p.records();
    const owed = Object.keys(r.owed).filter((o) => isOwed(r, o));
    const f = pick(plan.facts as Json[]);
    const [ask] = await p.desk();
    const what = d(10);
    if (ask && what < 6)
      await p.act(
        ask.kind === "close"
          ? { do: d(4) ? "close" : "keep", desk: ask.id }
          : ask.kind === "rounds"
            ? {
                do: "settle",
                desk: ask.id,
                lines: [{ kind: "move", line: ask.line, stage: pick(["over", ask.stage]) }],
              }
            : { do: "settle", desk: ask.id, lines: d(2) && ask.line?.fact ? [ask.line] : [] },
      );
    else if (what < 2)
      await p.until(new Date(Date.parse(`${p.iso()}Z`) + (1 + d(100)) * 36e5).toISOString());
    else if (what === 2) await p.restart();
    else {
      // mostly somebody answers what they were asked; else anybody says anything
      const o = owed.length && d(4) ? r.owed[pick(owed)] : undefined;
      const who = o?.who ?? pick(Object.keys(cast));
      const may = plan.facts.filter((x: Json) =>
        x.mayBeSaidBy.some((q: string) => cast[who].includes(q)),
      );
      const g = o && may.length ? pick(may as Json[]) : f;
      await p.says(who, `Word ${++nth} of ${who}.`, {
        fact: g.id,
        value: value(g),
        sure: d(8) ? "clear" : "condition",
      });
    }
    const now = await p.records();
    // everything said is in the records, read, and nobody's news lies about
    expect(Object.values<Json>(now.inbox).every((e) => e.settled)).toBe(true);
    if (p.g.closed()) break;
    for (const who of Object.keys(cast)) expect(toTell(now, who)).toEqual([]);
    // it never waits for nothing: something is due, or the lead has a question, or a stage waits for a fact of the plan
    const waits = Object.keys(now.owed).some((x) => isOwed(now, x));
    if (waits && !(await p.desk()).length) expect(p.g.wake()).toBeLessThan(Infinity);
    for (const [id, l] of Object.entries<Json>(now.lines)) {
      const s = plan.storylines
        .find((x: Json) => x.id === id)
        .stages.find((x: Json) => x.id === l.stage);
      if (l.is === "waiting" && s) expect(holds(s.needs, now, () => false, l.since)).toBe(false);
    }
  }
  const drafts = Object.values<Json>((await p.records()).drafts);
  expect(p.sent).toHaveLength(drafts.filter((x) => x.is === "sent").length);
  return p;
}

const [from, count] = (process.env.SEEDS ?? "1,8").split(",").map(Number) as [number, number];
describe.each(Object.keys(CASTS))("anything may happen: %s", (name) => {
  it.each(Array.from({ length: count }, (_, i) => from + i))("seed %i", async (seed) => {
    await anything(name, seed);
  });
});
