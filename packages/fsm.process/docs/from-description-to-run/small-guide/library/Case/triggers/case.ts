import { when } from "../lib/records.ts";
import { allRead, endOf } from "../lib/rules.ts";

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
);
export const AskClose = when(
  ["asked"],
  [
    "closed",
    (r, v) => r.desk[v.asked]?.closed && r.inbox[r.desk[v.asked].closed].act.do === "close",
  ],
  ["kept", (r, v) => r.desk[v.asked]?.closed && { kept: last(r) }],
  ["goesOn", (r, _, reached) => allRead(r) && !endOf(r, reached)],
);
