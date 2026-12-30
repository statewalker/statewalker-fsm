import { answered, first } from "../lib/facts.ts";
import { when } from "../lib/records.ts";

const next = (kind) => (r) => {
  const n = Object.keys(r.inbox)
    .map(Number)
    .sort((a, b) => a - b)
    .find((n) => !r.inbox[n].settled);
  return n && r.inbox[n].kind === kind && { n, lines: r.inbox[n].act?.lines ?? [] };
};
export const Idle = when([], ["message", next("message")], ["act", next("lead")]);
export const Read = first(["read", answered("read", (a) => ({ lines: a.lines }))]);
export const Settle = when(["n"], ["settled", (r, v) => r.inbox[v.n]?.settled]);
