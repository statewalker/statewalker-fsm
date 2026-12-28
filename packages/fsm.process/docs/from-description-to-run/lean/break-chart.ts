// break-chart.ts <processes dir> <outdir> <break>: a compiled library with one thing wrong in a chart.
import { cpSync, readFileSync, writeFileSync } from "node:fs";

const [from, to, name] = process.argv.slice(2);
type Any = any;
const find = (s: Any, key: string): Any =>
  s.key === key ? s : (s.states ?? []).map((c: Any) => find(c, key)).find(Boolean);
const route = (s: Any, a: string, event: string, to: string) => {
  s.transitions.find(([f, e]: string[]) => f === a && e === event)[2] = to;
};
const breaks: Record<string, [string, (chart: Any) => void]> = {
  // s1: a large amount goes straight to the order (the compiler refuses a model like that: nothing reaches Finance)
  "large-to-order": ["PurchaseRequest", (c) => route(c, "Amount", "large", "Order")],
  // s8, the parent: it goes on when every team is done, whether it confirmed or not
  "parent-any-end": [
    "Onboarding",
    (c) => {
      find(c, "Prepare").events[0].when = 'children.all(c, c.status == "done")';
    },
  ],
  // s8, the parent: a third round of changes
  "parent-third-round": [
    "Onboarding",
    (c) => {
      for (const e of find(c, "ReviewEmail").events)
        e.when = e.when.replace(">= 2", "> 2").replace("< 2", "<= 2");
    },
  ],
  // s8, the child: a team whose time is up is taken for one that confirmed
  "child-late-confirms": [
    "TeamPart",
    (c) => route(c, "PrepareDeskLate", "timeUp", "ShareConfirmation"),
  ],
};
const [process_, change] = breaks[name];
cpSync(from, to, { recursive: true });
const file = `${to}/${process_}/process.fsm.json`;
const chart = JSON.parse(readFileSync(file, "utf8"));
change(chart);
writeFileSync(file, JSON.stringify(chart, null, 2));
