# Code: triggers, handlers, agent states

Per process: `triggers/<process>.ts` and `handlers/main/<process>.ts` (the process name in kebab-case), each exporting one trigger or handler per state, named exactly as the state. Agent states add `prompts/<State>.md` and a stand-in in `scripted/<process>.ts` (any file of `scripted/`, exported under the state's name). Process code imports nothing from the engine but `@statewalker/fsm-process.core/triggers`; type the context locally:

```ts
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
```

**Paths**: `ctx.files`, `ctx.shared`, `display` and the chart use relative paths (`draft.md`); watch keys are `file:/draft.md`, `shared:/sections/1.md`.

## Triggers (every leaf has one)

```ts
import { observe } from "@statewalker/fsm-process.core/triggers";
type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

// A person's answer, with a decline as cancel
export const Request = observe({ watch: ["form:details"] }, (d) => {
  const r = d.get("form:details") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered" ? { event: "submitted", assign: { request: r.answer?.value } } : undefined;
});
// A decision with text: the enum picks the event; sending back carries the reason to the next visit
export const Manager = observe({ watch: ["form:decide"] }, (d) => {
  const v = (d.get("form:decide") as Request | undefined)?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack") return { event: "sendBack", facts: { reason: v.question }, assign: { question: v.question } };
  return { event: v.decision === "approve" ? "approve" : "reject", assign: { managerDecision: v.decision } };
});
// A decision from data
export const Route = observe({ watch: ["var:request"] }, (d) => {
  const amount = (d.get("var:request") as { amount?: number } | undefined)?.amount;
  if (amount === undefined) return undefined;
  return amount > 1000 ? { event: "large", assign: { route: "finance" } } : { event: "small", assign: { route: "manager" } };
});
// A join over this round's children, by spawn key
export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  if (!keys.length || jobs.some((j) => !j || j.status === "pending")) return undefined;
  return jobs.every((j) => j?.outcome?.status === "completed") ? "written" : "sectionFailed";
});
// An agent's file output
export const Draft = observe({ watch: ["file:/draft.md"] }, (d) => (d.get("file:/draft.md") ? "drafted" : undefined));
// A deadline from a parameter, cancelled by an answer
export const Page = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ack"] }, (d) => {
  if ((d.get("form:ack") as Request | undefined)?.status === "answered") return "acknowledged";
  return d.reached((d.get("state:enteredAt") as number) + (d.get("var:ackWindowMs") as number)) ? "expired" : undefined;
});
```

- A trigger reads only its `watch` keys (`form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit`, `state:enteredAt`) and returns an event name, `{ event, assign, facts }`, or `undefined` while the fact does not hold. Return at most one event per evaluation.
- Every string literal a trigger returns is read as an event (P2): keep other strings in constants.
- Variables assigned with the event are written in the same step, and count for rule 1 only if their value changes.

## Handlers (code and people's steps)

```ts
export function Request(ctx: Ctx) { ctx.form("details"); }
export function Write(ctx: Ctx) {
  const items: string[] = ctx.variables.items ?? [];
  const keys = items.map((_, i) => `section-${i + 1}-r${ctx.visit}`);
  keys.forEach((key, i) => ctx.spawn(key, { process: "Section", parameters: { slot: i + 1, topic: items[i] } }));
  ctx.variables.pending = keys;
}
export async function Publish(ctx: Ctx) {   // a child's last state: its result to the shared data
  const path = `sections/${ctx.variables.slot}.md`;
  const text = (await ctx.files.read("section.md")) ?? "";
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
```

Handlers run on every visit and again after a reload: set values, never increment; spawn under fixed keys (per item and round); write only through `ctx`. A handler cannot run commands or reach the network: that is agent work (patterns.md).

## Agent states

- `prompts/<State>.md`: only what the description, outcome, inputs and outputs do not already say, ending with what must exist when done. The engine prepends the state's description, outcome, inputs (``- variable `name` = <json>``), outputs and any rejection reason.
- The stand-in (played by default, so runs are reproducible offline) writes the declared output files and returns the declared output variables; it decides its behaviour only from its inputs, so an answers file can steer it through a parameter or a form field meant for it (never a marker inside text a person reads):

```ts
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
export async function Review(call: Call) {
  const rejected = /Your previous attempt was rejected/.test(call.prompt);
  const strict = input(call.prompt, "reviewMode") === "strict";       // a parameter the answers file sets
  const verdict = strict && !rejected ? "fix" : "accept";
  await call.files.write("/review.md", [new TextEncoder().encode(`Verdict: ${verdict}\n`)]);
  return { outputs: { verdict }, summary: verdict };
}
```

A re-visited agent state must produce different outputs (rule 1): base the second answer on the rejection reason or the round.
