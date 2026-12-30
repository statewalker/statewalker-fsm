import { answered, first } from "../lib/facts.ts";
import { when } from "../lib/records.ts";
import { allRead, toTell } from "../lib/rules.ts";

const next = (v) => ({ count: (v.count ?? 0) + 1, draft: `${v.person}#${(v.count ?? 0) + 1}` });
const mine = (is) => (r, v, _, d) => r.drafts[v.draft]?.is === is && { at: d.now() };
export const Empty = when(["person"], ["waits", (r, v) => toTell(r, v.person).length > 0]);
export const Gather = when(
  ["person", "count"],
  ["nothing", (r, v) => !toTell(r, v.person).length],
  [
    "write",
    (r, v, reached, d) =>
      reached(d.get("state:enteredAt") + 6e4) &&
      allRead(r) && { ...next(v), items: toTell(r, v.person), hint: "", found: "" },
  ],
);
export const Write = first([
  "written",
  answered("write", (a) => ({ text: a.text, missing: a.missing ?? "" })),
]);
export const Check = when(
  ["person", "draft", "count", "text", "job:check"],
  [
    "again",
    (r, v) =>
      r.drafts[v.draft]?.is === "again" && {
        ...next(v),
        hint: `${r.drafts[v.draft].warnings.join("; ")}. The draft was: ${v.text}`,
      },
  ],
  [
    "checked",
    (r, v) => {
      const d = r.drafts[v.draft];
      if (!d || d.text !== v.text) return;
      if (!d.items.some((i) => r.post[i].final)) return true;
      return v["job:check"]?.status === "done" && { found: v["job:check"].outcome.wrong ?? "" };
    },
  ],
);
const faster = [
  ["send", mine("send")],
  ["drop", mine("drop")],
];
export const Lead = when(["person", "draft"], ...faster, [
  "changed",
  (r, v) =>
    r.drafts[v.draft]?.ready &&
    allRead(r) &&
    toTell(r, v.person).join() !== r.drafts[v.draft].items.join(),
]);
export const Withdraw = when(["draft"], ...faster, ["old", mine("old")]);
export const Send = first(["sent", answered("send", (a) => ({ at: a.at }))]);
export const Sent = when(["draft"], ["noted", (r, v) => r.drafts[v.draft].is === "sent"]);
export const Dropped = when(["draft"], ["noted", (r, v) => r.drafts[v.draft].is === "dropped"]);
