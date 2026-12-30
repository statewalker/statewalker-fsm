import { when } from "../lib/records.ts";
import { dueAt, isOwed } from "../lib/rules.ts";

export const Quiet = when(
  ["person"],
  [
    "late",
    (r, v, reached) => {
      const mine = Object.keys(r.owed).filter(
        (id) => r.owed[id].who === v.person && !r.owed[id].handed && isOwed(r, id),
      );
      const late = mine.filter((id) => {
        const t = dueAt(r, id);
        return t !== undefined && reached(t);
      });
      return late.length > 0 && { owed: late[0], nth: (r.owed[late[0]].reminded ?? 0) + 1 };
    },
  ],
);
export const Chase = when(
  ["owed", "nth"],
  ["chased", (r, v) => (r.owed[v.owed]?.reminded ?? 0) >= v.nth],
);
