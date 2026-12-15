// The static scans of process code: the events a trigger proposes (P2) and the names a file
// exports (P3) are read from its tokens, so strings, comments, nested functions and local helpers
// are told apart (#306).
import { describe, expect, it } from "vitest";
import { exportNames, proposedEvents } from "../../src/definitions/sources.ts";

/** [case, a triggers/ file, the events each export proposes]. */
const CASES: Array<[string, string, Record<string, string[]>]> = [
  [
    "arrow returns literal",
    'export const Run = { watch: [], observe: () => "finished" };\n',
    { Run: ["finished"] },
  ],
  [
    "block return",
    'export const Run = { watch: [], observe: () => { return "finished"; } };\n',
    { Run: ["finished"] },
  ],
  [
    "ternary both branches",
    'export const Run = { watch: ["var:x"], observe: (d: any) => (d.get("var:x") ? "finished" : "failedHere") };\n',
    { Run: ["finished", "failedHere"] },
  ],
  [
    "event field",
    'export const Run = { watch: [], observe: () => ({ event: "finished", facts: {} }) };\n',
    { Run: ["finished"] },
  ],
  [
    "watchFolder added/removed",
    'import { watchFolder } from "@statewalker/fsm-process.core/triggers";\nexport const Run = watchFolder("/inbox", { added: "done", removed: "finished" });\n',
    { Run: ["done", "finished"] },
  ],
  [
    "observe helper with ternary and event object",
    'import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Report = observe({ watch: ["form:issue"] }, (d) => {\n  const r = d.get("form:issue") as any;\n  return r?.status === "answered" && r.answer?.value\n    ? { event: "reported", assign: { issue: r.answer.value, status: "open" } }\n    : undefined;\n});\n',
    { Report: ["reported"] },
  ],
  [
    "nullish default inside nested callback (the #306 case)",
    'import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Label = observe({ watch: ["var:items"] }, (d) => {\n  const items = (d.get("var:items") ?? []) as any[];\n  const labels = items.map((item) => { return item.currentState ?? "unlabeled"; });\n  return labels.length ? "labelled" : undefined;\n});\n',
    { Label: ["labelled"] },
  ],
  [
    "nested arrow returning a literal",
    'import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Pick = observe({ watch: ["var:x"] }, (d) => {\n  const kind = [1, 2].find((n) => n > 1) ? "big" : "small";\n  const names = ["a"].map((a) => "name-" + a);\n  return kind === "big" ? "picked" : undefined;\n});\n',
    { Pick: ["picked"] },
  ],
  [
    "string comparisons and get keys are not events",
    'import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Check = observe({ watch: ["var:s"] }, (d) => (d.get("var:s") === "high" ? "urgent" : "later"));\n',
    { Check: ["urgent", "later"] },
  ],
  [
    "assign values are not events",
    'export const Run = { watch: [], observe: () => ({ event: "finished", assign: { status: "done", label: "x" } }) };\n',
    { Run: ["finished"] },
  ],
  [
    "logical and/or in return position",
    'export const Run = { watch: ["var:a"], observe: (d: any) => d.get("var:a") && "finished" };\nexport const Other = { watch: ["var:b"], observe: (d: any) => { return d.get("var:b") || "fallback"; } };\n',
    { Run: ["finished"], Other: ["fallback"] },
  ],
  [
    "literal in a comment or a string is not an event",
    '// return "commented"\nexport const Run = { watch: [], observe: () => {\n  const msg = \'return "quoted"\';\n  /* => "blockcomment" */\n  return "finished";\n} };\n',
    { Run: ["finished"] },
  ],
  [
    "two exports, each its own events",
    'export const A = { watch: [], observe: () => "a1" };\nexport const B = { watch: [], observe: () => "b1" };\n',
    { A: ["a1"], B: ["b1"] },
  ],
  [
    "subscribe on returns",
    'import { subscribe } from "@statewalker/fsm-process.core/triggers";\nexport const Sum = subscribe({ watch: ["var:n"] }, { init: () => 0, on: (v: any, seen: number) => (v.get("var:n") > seen ? { event: "enough", seen: v.get("var:n") } : { seen }) });\n',
    { Sum: ["enough"] },
  ],
  [
    "local helper returns event (followed)",
    'function decide(v: any) { return v ? "ready" : "waiting"; }\nexport const H = { watch: ["var:v"], observe: (d: any) => decide(d.get("var:v")) };\n',
    { H: ["ready", "waiting"] },
  ],
  [
    "export function in string, regex with quote, template interp",
    'const doc = "export function Fake() { return \\"bogus\\"; }";\nconst re = /"x"|=> "y"/g;\nexport const T = { watch: [], observe: (d: any) => (re.test(`${d ? "inner" : "z"}`) ? `done` : undefined) };\n',
    { T: ["done"] },
  ],
  [
    "method shorthand, object method inside, nested function keyword",
    'export const M = { watch: [], observe(d: any) {\n  const o = { label() { return "notEvent"; } };\n  function inner() { return "alsoNot"; }\n  if (d) return { event: d.x ? "yes" : "no", assign: { event: "deep" } };\n  return o.label() === "q" ? null : "maybe";\n} };\n',
    { M: ["yes", "no", "maybe"] },
  ],
  [
    "subscribe without semicolons, ASI return",
    'import { subscribe } from "@statewalker/fsm-process.core/triggers"\nexport const S = subscribe({ watch: [] }, {\n  init: () => 0,\n  on(v: any, seen: number) {\n    const tag = seen ? "tagged" : "plain"\n    if (seen > 1) return { event: "many", seen }\n    return { seen }\n  },\n})\n',
    { S: ["many"] },
  ],
  [
    "an event held in a local constant (the Expense example's shape)",
    'export const Review = observe({ watch: ["form:r"] }, (d) => {\n  const r = d.get("form:r") as any;\n  const event = r?.status === "answered" ? (r.answer.action as string) : r?.status === "declined" ? "declined" : undefined;\n  return event && { event, assign: { decision: event } };\n});\n',
    { Review: ["declined"] },
  ],
  [
    "a local returned directly, and as `event: name`",
    'export const A = { watch: [], observe: (d: any) => { let e = d ? "declind" : undefined; return e; } };\nexport const B = { watch: [], observe: (d: any) => { const name = "picked"; return { event: name }; } };\n',
    { A: ["declind"], B: ["picked"] },
  ],
];

const asLists = (map: Map<string, Set<string>>) =>
  Object.fromEntries([...map].map(([name, events]) => [name, [...events].sort()]));
const sorted = (events: Record<string, string[]>) =>
  Object.fromEntries(Object.entries(events).map(([name, list]) => [name, [...list].sort()]));

describe("proposedEvents", () => {
  it.each(CASES)("%s", (_, text, events) => {
    expect(asLists(proposedEvents(text))).toEqual(sorted(events));
  });
});

describe("exportNames", () => {
  it("reads the exports, not text that looks like one in a string or a comment", () => {
    const text = [
      'const diff = "+export function limit() {}";',
      "// export const Commented = 1;",
      "export const A = 1;",
      "export async function B() {}",
      "export function* C() {}",
      "export class D {}",
      "const e = 1, f = 2;",
      "export { e as E, f, type G };",
    ].join("\n");
    expect(exportNames(text)).toEqual(["A", "B", "C", "D", "E", "f", "G"]);
  });
});
