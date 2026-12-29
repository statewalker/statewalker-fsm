// The cases of a process, with what the reference makes of each: node cases.mjs <process> <first seed> <how many> [change]
import { compare } from "./compare.mjs";
import { playCase } from "./host.mjs";
import { handlers } from "./runtimes.mjs";

export const load = async (process) => {
  const at = `../processes/${process}`;
  const [world, ref, cases, score] = await Promise.all(
    ["world", "reference", "cases", "score"].map((f) => import(`${at}/${f}.mjs`)),
  );
  return { ...world, ...ref, ...cases, ...score };
};
export async function wanted(p, scenario, rules) {
  const seen = await playCase({
    play: p.play,
    silent: p.silent,
    scenario,
    runtime: handlers(p.reference(rules)),
  });
  if (seen.problems.length)
    throw new Error(`${scenario.id}: the reference fails: ${seen.problems}`);
  return seen;
}
export const dropped = [];
/** Half of the cases as they are, half with trouble on the way. */
export async function casesOf(p, from, n, rules) {
  const out = [];
  for (let s = from; s < from + n; s++) {
    let c = p.generate(s, rules);
    c = await p.keep(c, await wanted(p, c, rules), (x) => wanted(p, x, rules));
    let seen = await wanted(p, c, rules);
    if ((s - from) % 2) {
      c = p.trouble(c, seen, s);
      seen = await wanted(p, { ...c, faults: [] }, rules);
    }
    const made = { scenario: c, seen, want: p.lines(seen) };
    // a case whose right end hangs on the second at which a call is tried again is no fair case
    if ((await score(p, made, handlers(p.reference(rules)))).right && (p.fair?.(seen) ?? true))
      out.push(made);
    else dropped.push(c.id);
  }
  return out;
}
export async function score(p, c, runtime) {
  const seen = await playCase({ play: p.play, silent: p.silent, scenario: c.scenario, runtime });
  const faults = compare(c.want, p.lines(seen));
  const broken = p.invariants(seen);
  return {
    id: c.scenario.id,
    tags: c.scenario.tags,
    right: !faults.length && !broken.length,
    faults,
    broken,
    problems: [...new Set(seen.problems)].slice(0, 8),
    stops: seen.stops,
  };
}
