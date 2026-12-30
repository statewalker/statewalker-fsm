import { when } from "../lib/records.ts";
import { holds, movedBy, nextStage, planOf, stageDone, stageOf } from "../lib/rules.ts";

const VARS = ["line", "moved", "visit"];
const moved = (r, v) => {
  const to = planOf(r) && movedBy(r, v.line, v.moved ?? 0);
  return to && { ...to, visit: (v.visit ?? 1) + 1 };
};
const next = (r, v, reached) => {
  const l = r.lines[v.line];
  return { ...nextStage(r, v.line, l.stage, l.since, reached), visit: l.visit + 1 };
};
const stage = (r, v) => r.lines[v.line] && stageOf(planOf(r), v.line, r.lines[v.line].stage);

export const Ready = when(
  VARS,
  ["moved", moved],
  ["over", (r, v) => r.lines[v.line]?.stage === "over"],
  [
    "skipped",
    (r, v, reached) => {
      const s = stage(r, v);
      return (
        s?.asks &&
        holds(s.needs, r, reached) &&
        holds(s.until, r, reached, r.lines[v.line].since) &&
        next(r, v, reached)
      );
    },
  ],
  [
    "begun",
    // What a stage builds on counts whenever it was said, also after going back; only its own answers are asked anew.
    (r, v, reached) => stage(r, v) && holds(stage(r, v).needs, r, reached),
  ],
);
export const Open = when(
  VARS,
  ["moved", moved],
  ["done", (r, v, reached) => stageDone(r, v.line, reached) && next(r, v, reached)],
);
export const Over = when(VARS, ["moved", moved]);
