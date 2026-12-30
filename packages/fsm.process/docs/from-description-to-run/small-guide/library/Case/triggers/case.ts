import { when } from "../lib/records.ts";
import { allRead, endOf, stuck } from "../lib/rules.ts";

const last = (r) => Math.max(0, ...Object.keys(r.inbox).map(Number));
export const Open = when(
  ["kept"],
  [
    "ended",
    (r, v, reached) => {
      const end = (v.kept ?? 0) < last(r) && endOf(r, reached);
      return end && { end, asked: `close-${last(r)}` };
    },
  ],
  [
    "ended",
    (r, v, reached) => {
      const waiting = (v.kept ?? 0) < last(r) && !endOf(r, reached) && stuck(r, reached);
      return waiting && { end: "", waiting: waiting.join(", "), asked: `stuck-${last(r)}` };
    },
  ],
);
export const AskClose = when(
  ["asked", "end"],
  [
    "closed",
    (r, v) => r.desk[v.asked]?.closed && r.inbox[r.desk[v.asked].closed]?.act.do === "close",
  ],
  ["kept", (r, v) => r.desk[v.asked]?.closed && { kept: last(r) }],
  [
    "goesOn",
    (r, v, reached) => allRead(r) && !(v.end ? endOf(r, reached) === v.end : stuck(r, reached)),
  ],
);
