// PROTOTYPE (#687, triggers). A sample process's triggers, each written both ways: tracked (`T`)
// and declared (`D`). Used by the tests, by the Node host and by the Worker Loader isolate.
import { after, at, type DataViewSync, observe, subscribe, type TriggerDef, watchFolder } from "./triggers.ts";

const allEnded = (ends: unknown[]) => ends.length === 3 && ends.every(Boolean);

export const triggers: Record<string, TriggerDef> = {
  // The parent's leaf: a form submitted.
  "Approve.T": observe(async (d) => {
    const form = (await d.get("form:approve")) as { submitted?: boolean } | undefined;
    return form?.submitted ? "approved" : undefined;
  }),
  "Approve.D": observe({ watch: ["form:approve"] }, (d) =>
    (d.get("form:approve") as { submitted?: boolean } | undefined)?.submitted ? "approved" : undefined,
  ),
  // The parent's leaf: all three children ended.
  "Children.T": observe(async (d) => {
    const names = await d.list("child:");
    const ends = await Promise.all(names.map((e) => d.get(`child:${e.name}`)));
    return allEnded(ends) ? "childrenDone" : undefined;
  }),
  "Children.D": observe({ watch: ["child:*"] }, (d) => {
    const ends = d.list("child:").map((e) => d.get(`child:${e.name}`));
    return allEnded(ends) ? "childrenDone" : undefined;
  }),
  // A child's leaf: its variable says it is done (one per child).
  ...Object.fromEntries(
    [1, 2, 3].flatMap((n) => [
      [`Work${n}.T`, observe(async (d) => ((await d.get(`var:c${n}.done`)) ? "done" : undefined))],
      [`Work${n}.D`, observe({ watch: [`var:c${n}`] }, (d) => (d.get(`var:c${n}.done`) ? "done" : undefined))],
    ]),
  ),
  // The inbox: a file appears (subscription, re-armed from its cursor on load).
  Inbox: watchFolder("/inbox", { added: "fileArrived", removed: "fileGone" }),
  // A file exists (observation: no cursor; true whenever the file is there).
  "Ready.T": observe(async (d) => ((await d.get("file:/ready.txt")) !== undefined ? "ready" : undefined)),
  "Ready.D": observe({ watch: ["file:/*"] }, (d) =>
    d.list("file:/").some((e) => e.name === "ready.txt") ? "ready" : undefined,
  ),
  // Shared data reaches a value.
  Quorum: subscribe(
    { watch: ["shared:/votes.json"] },
    {
      init: (d: DataViewSync) => d.get("shared:/votes.json") ?? null,
      on: (d, seen) => {
        const now = d.get("shared:/votes.json") ?? null;
        return now !== seen ? { event: "votesChanged", seen: now } : { seen };
      },
    },
  ),
  // Timers.
  "after:1h": after(3_600_000, "timedOut"),
  "after:5s": after(5_000, "done"),
  "at:deadline": at("deadline", "late"),
  // An undeclared read: fails loudly in declared mode.
  Sloppy: observe({ watch: ["var:a"] }, (d) => (d.get("var:b") ? "x" : undefined)),
};
