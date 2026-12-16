// The static scans of process code: the events a trigger proposes (P2) and the names a file
// exports (P3) are read from its tokens, so strings, comments, nested functions and local helpers
// are told apart (#306).
import { describe, expect, it } from "vitest";
import {
  exportNames,
  handlerVariableReads,
  proposedEvents,
  returnedEvents,
} from "../../src/definitions/sources.ts";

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
    'import { watchFolder } from "@statewalker/fsm.process/triggers";\nexport const Run = watchFolder("/inbox", { added: "done", removed: "finished" });\n',
    { Run: ["done", "finished"] },
  ],
  [
    "observe helper with ternary and event object",
    'import { observe } from "@statewalker/fsm.process/triggers";\nexport const Report = observe({ watch: ["form:issue"] }, (d) => {\n  const r = d.get("form:issue") as any;\n  return r?.status === "answered" && r.answer?.value\n    ? { event: "reported", assign: { issue: r.answer.value, status: "open" } }\n    : undefined;\n});\n',
    { Report: ["reported"] },
  ],
  [
    "nullish default inside nested callback (the #306 case)",
    'import { observe } from "@statewalker/fsm.process/triggers";\nexport const Label = observe({ watch: ["var:items"] }, (d) => {\n  const items = (d.get("var:items") ?? []) as any[];\n  const labels = items.map((item) => { return item.currentState ?? "unlabeled"; });\n  return labels.length ? "labelled" : undefined;\n});\n',
    { Label: ["labelled"] },
  ],
  [
    "nested arrow returning a literal",
    'import { observe } from "@statewalker/fsm.process/triggers";\nexport const Pick = observe({ watch: ["var:x"] }, (d) => {\n  const kind = [1, 2].find((n) => n > 1) ? "big" : "small";\n  const names = ["a"].map((a) => "name-" + a);\n  return kind === "big" ? "picked" : undefined;\n});\n',
    { Pick: ["picked"] },
  ],
  [
    "string comparisons and get keys are not events",
    'import { observe } from "@statewalker/fsm.process/triggers";\nexport const Check = observe({ watch: ["var:s"] }, (d) => (d.get("var:s") === "high" ? "urgent" : "later"));\n',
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
    'import { subscribe } from "@statewalker/fsm.process/triggers";\nexport const Sum = subscribe({ watch: ["var:n"] }, { init: () => 0, on: (v: any, seen: number) => (v.get("var:n") > seen ? { event: "enough", seen: v.get("var:n") } : { seen }) });\n',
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
    'import { subscribe } from "@statewalker/fsm.process/triggers"\nexport const S = subscribe({ watch: [] }, {\n  init: () => 0,\n  on(v: any, seen: number) {\n    const tag = seen ? "tagged" : "plain"\n    if (seen > 1) return { event: "many", seen }\n    return { seen }\n  },\n})\n',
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

/**
 * [case, a triggers/ file, whether each export's events are all known] (P10, statewalker-fsm#427):
 * complete only when every value the trigger can return is a literal event or no event.
 */
const COMPLETENESS: Array<[string, string, Record<string, boolean>]> = [
  ["a literal", 'export const R = { watch: [], observe: () => "done" };\n', { R: true }],
  [
    "a ternary with undefined, a bare return, and no return",
    'export const R = { watch: [], observe: (d: any) => { if (!d) return; return d.x ? "a" : undefined; } };\nexport const S = { watch: [], observe: () => {} };\n',
    { R: true, S: true },
  ],
  [
    "null, false and an && guard",
    'export const R = { watch: [], observe: (d: any) => (d.x ? null : d.y && "b") };\nexport const S = { watch: [], observe: (d: any) => (d.x ? false : "c") };\n',
    { R: true, S: true },
  ],
  [
    "a value read from the view",
    'export const R = { watch: ["var:next"], observe: (d: any) => d.get("var:next") };\n',
    { R: false },
  ],
  [
    "?? and || can return their left side",
    'export const R = { watch: [], observe: (d: any) => d.x ?? "a" };\nexport const S = { watch: [], observe: (d: any) => d.x || "a" };\n',
    { R: false, S: false },
  ],
  [
    "an event field that is not a literal",
    "export const R = { watch: [], observe: (d: any) => ({ event: d.x }) };\n",
    { R: false },
  ],
  [
    "an object with a spread",
    "export const R = { watch: [], observe: (d: any) => ({ ...d.x }) };\n",
    { R: false },
  ],
  [
    "an object without an event, and subscribe's { seen }",
    'import { subscribe } from "@statewalker/fsm.process/triggers";\nexport const S = subscribe({ watch: [] }, {\n  init: () => 0,\n  on(v: any, seen: number) {\n    if (seen > 1) return { event: "many", seen };\n    return { seen };\n  },\n});\n',
    { S: true },
  ],
  [
    "a local guarded by && and returned as the event (the Ballot example's shape)",
    'export const R = observe({ watch: ["form:b"] }, (d) => {\n  const r = d.get("form:b") as any;\n  const choice = r?.status === "answered" ? r.answer?.value?.choice : undefined;\n  return choice && { event: choice, assign: { vote: choice } };\n});\n',
    { R: false },
  ],
  [
    "a local reassigned after its declaration",
    'export const R = { watch: [], observe: (d: any) => { let e = "a"; if (d) e = "b"; return e; } };\n',
    { R: false },
  ],
  [
    "a local helper (followed) and an imported one (not seen)",
    'import { pick } from "../lib/pick.ts";\nfunction decide(v: any) { return v ? "ready" : undefined; }\nexport const H = { watch: [], observe: (d: any) => decide(d) };\nexport const I = { watch: [], observe: (d: any) => pick(d) };\n',
    { H: true, I: false },
  ],
  [
    "a trigger not written with observe, subscribe or watchFolder",
    'import { other } from "../lib/other.ts";\nexport const R = other("a");\nexport const S = { watch: [], observe: decideLater };\n',
    { R: false, S: false },
  ],
  [
    "watchFolder with literals, and with a name",
    'import { watchFolder } from "@statewalker/fsm.process/triggers";\nexport const W = watchFolder("/in", { added: "got" });\nconst ev = pickEvent();\nexport const V = watchFolder("/in", { added: ev });\n',
    { W: true, V: false },
  ],
  [
    "watchFolder whose events are not written out as key: value (review H1)",
    'import { watchFolder } from "@statewalker/fsm.process/triggers";\nconst events = { added: "received" };\nexport const A = watchFolder("/in", events);\nconst added = "received";\nexport const B = watchFolder("/in", { added });\nexport const C = watchFolder("/in", { ...events, removed: "gone" });\n',
    { A: false, B: false, C: false },
  ],
  [
    "an object with a computed key (review H2)",
    'const K = "event";\nexport const R = { watch: [], observe: (d: any) => ({ [K]: d.get("var:x") }) };\n',
    { R: false },
  ],
];

describe("returnedEvents", () => {
  it.each(COMPLETENESS)("%s", (_, text, complete) => {
    const out = Object.fromEntries([...returnedEvents(text)].map(([n, r]) => [n, r.complete]));
    expect(out).toEqual(complete);
  });

  it("gives the same events as proposedEvents", () => {
    for (const [, text] of CASES) {
      const events = Object.fromEntries(
        [...returnedEvents(text)].map(([n, r]) => [n, [...r.events].sort()]),
      );
      expect(events).toEqual(asLists(proposedEvents(text)));
    }
  });
});

/** [case, a handlers/ file, the variables each export reads] (P11, statewalker-fsm#436). */
const READS: Array<[string, string, Record<string, string[]>]> = [
  [
    "member, optional member and a literal index",
    'export async function A(ctx: any) {\n  return ctx.variables.a + ctx.variables?.b + ctx.variables["c"];\n}\n',
    { A: ["a", "b", "c"] },
  ],
  [
    "destructuring with defaults, renames and a rest",
    'export async function A(ctx: any) {\n  const { a, b = 1, c: renamed, "d": e, ...rest } = ctx.variables;\n  return [a, b, renamed, e, rest];\n}\n',
    { A: ["a", "b", "c", "d"] },
  ],
  [
    "an alias of the variables, and the variables destructured from the context",
    "export async function A(ctx: any) {\n  const vars = ctx.variables;\n  return vars.a;\n}\nexport async function B(ctx: any) {\n  const { files, variables: v } = ctx;\n  const { b } = v;\n  return [files, b];\n}\nexport const C = async ({ variables }: any) => variables.c;\n",
    { A: ["a"], B: ["b"], C: ["c"] },
  ],
  [
    "another name for the context",
    "export const A = async (c: any) => {\n  return c.variables.a;\n};\n",
    { A: ["a"] },
  ],
  [
    "writes are not reads, a compound assignment is",
    'export async function A(ctx: any) {\n  ctx.variables.out = 1;\n  ctx.variables["other"] = 2;\n  ctx.variables.count += 1;\n  delete ctx.variables.gone;\n}\n',
    { A: ["count"] },
  ],
  [
    "computed names, spreads and the whole object passed on are not guessed",
    "export async function A(ctx: any, name: string) {\n  helper(ctx.variables);\n  const copy = { ...ctx.variables };\n  return [ctx.variables[name], ctx.variables[`x${name}`], copy];\n}\n",
    { A: [] },
  ],
  [
    "each handler's own code only, not text in strings or comments",
    'const note = "ctx.variables.nope";\n// ctx.variables.commented\nexport async function A(ctx: any) {\n  return ctx.variables.a;\n}\nexport async function B(ctx: any) {\n  return ctx.variables.b;\n}\n',
    { A: ["a"], B: ["b"] },
  ],
  [
    "another object's variables are not the context's",
    "export async function A(ctx: any) {\n  const other = { variables: { x: 1 } };\n  return other.variables.x + ctx.state.variables;\n}\n",
    { A: [] },
  ],
  [
    "a helper after a handler is not the handler's code (review H3)",
    "export async function A(ctx: any) {\n  return ctx.variables.a;\n}\nfunction summary(ctx: any) {\n  return ctx.variables.notes;\n}\nexport const B = (ctx: any) => summary(ctx);\nfunction more(ctx: any) {\n  return ctx.variables.more;\n}\n",
    { A: ["a"], B: [] },
  ],
  [
    "a method called on the variables, and an alias shadowed by a parameter (review H3)",
    'export async function A(ctx: any) {\n  const v = ctx.variables;\n  const has = ctx.variables.hasOwnProperty("x");\n  return [has, [1].map((v: any) => v.label)];\n}\n',
    { A: [] },
  ],
];

describe("handlerVariableReads", () => {
  it.each(READS)("%s", (_, text, reads) => {
    expect(asLists(handlerVariableReads(text))).toEqual(sorted(reads));
  });
});
