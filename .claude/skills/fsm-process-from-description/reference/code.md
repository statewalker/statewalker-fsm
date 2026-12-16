# Code: triggers, handlers, agent states

Per process: `triggers/<process>.ts` and `handlers/main/<process>.ts` (the process name in kebab-case), each exporting one trigger or handler per state, named exactly as the state. Agent states add `prompts/<State>.md` and a stand-in in `scripted/<process>.ts` (any file of `scripted/`, exported under the state's name). Process code imports nothing from the engine but `@statewalker/fsm.process/triggers`; type the context locally:

```ts
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;   // shown while the visit lasts
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
```

**Paths**: `ctx.files`, `ctx.shared`, `display` and the chart use relative paths (`draft.md`); watch keys are `file:/draft.md`, `shared:/sections/1.md`.

## Triggers (every leaf has one)

```ts
import { observe } from "@statewalker/fsm.process/triggers";
type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

// A person's answer, with a decline as cancel
export const Propose = observe({ watch: ["form:abstract"] }, (d) => {
  const r = d.get("form:abstract") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered" ? { event: "submitted", assign: { proposal: r.answer?.value } } : undefined;
});
// A decision with text: the enum picks the event; sending back carries the reason to the next visit.
// A send-back with no question is asked again (patterns.md, "Asked until given").
export const Chair = observe({ watch: ["form:review"] }, (d) => {
  const v = (d.get("form:review") as Request | undefined)?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack" && !v.question?.trim()) return { event: "unclear", assign: { note: "Say what to change." } };
  if (v.decision === "sendBack") return { event: "sendBack", facts: { reason: v.question }, assign: { question: v.question } };
  return { event: v.decision === "accept" ? "accept" : "decline", assign: { chairDecision: v.decision } };
});
// A decision from data
export const Length = observe({ watch: ["var:proposal"] }, (d) => {
  const minutes = (d.get("var:proposal") as { minutes?: number } | undefined)?.minutes;
  if (minutes === undefined) return undefined;
  return minutes > 30 ? { event: "long", assign: { route: "committee" } } : { event: "short", assign: { route: "chair" } };
});
// A join over this round's children, by spawn key. A failed child never reaches it:
// the engine sends `childFailed` to the parent leaf first, so route that event in the chart.
export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});
// A pass-through leaf (several inner paths leave the composite through one event), or a code state
export const Accepted = observe({ watch: ["state:visit"] }, () => "accepted");
// An agent's file output
export const Draft = observe({ watch: ["file:/draft.md"] }, (d) => (d.get("file:/draft.md") ? "drafted" : undefined));
// A deadline from a parameter (the source's value is its default in process.json), cancelled by an answer
export const AwaitReply = observe({ watch: ["clock", "state:enteredAt", "var:replyWindowMs", "form:reply"] }, (d) => {
  if ((d.get("form:reply") as Request | undefined)?.status === "answered") return "replied";
  const window = d.get("var:replyWindowMs") as number;
  return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
});
```

- A trigger reads only its `watch` keys (`form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit`, `state:enteredAt`) and returns an event name, `{ event, assign, facts }`, or `undefined` while the fact does not hold. Return at most one event per evaluation. `file:/<folder>/*` gives the folder's listing (files added, removed), not the files' contents: a file whose path is computed is read by a handler (`ctx.files.read`, `ctx.shared.read`), which puts the value in a variable the trigger watches.
- `d.get` gives the value itself: a form's request, a variable, a file's text, a job.
- A form answer is `status: "answered"` (its `answer.action` is `accept`) or `status: "declined"` (`answer.reason`).
- Every event a trigger returns is one its leaf declares, an engine event (`failed`) included: `validate` (P2) reads each string the trigger returns as an event, through `?:`, `&&`, `||`, `??`, an `event` field and a local helper's returns. Keep a helper's own strings out of that read: a helper returns problems as an array (`return ["title missing"]`) or an object, never a bare string.
- A trigger or handler file exports only states (P3, P8). Keep event names in the exported triggers themselves: a helper's strings are checked as the export above it, or not at all.
- Variables assigned with the event are written in the same step, and count for rule 1 only if their value changes. Declare each one as an output of the state (`"required": false` when not every event assigns it). On an agent state every declared output is the agent's to write, so its trigger's own counters and flags stay undeclared (an assigned variable needs no declaration).

## Handlers (code and people's steps)

`ctx.form(id, { default: ctx.variables.proposal })` opens a form pre-filled with earlier values (a proposal sent back to be edited); `message` carries the question.

```ts
export function Propose(ctx: Ctx) { ctx.form("abstract", { default: ctx.variables.proposal, message: ctx.previousReason }); }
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

A file at a computed path (`issues/03-<slug>.md`, `docs/adr/0004-<slug>.md`) is written by a handler: the engine undoes every agent change to a path its state does not declare exactly. The agent returns the files' contents in a variable (`tickets: [{ slug, body }]`), a code state after it writes them and declares a variable listing the paths (`written`), and paths check the files by name.

`ctx.visit` counts every visit of the state in its instance, through every re-entry of its composite. Handlers run on every visit and again after a reload: set values, never increment; spawn under fixed keys (per item and round); write only through `ctx`. A handler cannot run commands or reach the network: that is agent work (patterns.md).

## Agent states

- `prompts/<State>.md`: only what the description, outcome, inputs and outputs do not already say, ending with what must exist when done. The engine prepends the state's description, outcome, inputs, outputs and how the previous visit ended (the reason a send-back gave).
- The stand-in (played by default, so runs are reproducible offline) writes the declared output files and returns the declared output variables. It decides its behaviour only from the inputs the real agent also gets (`call.inputs`, the state's declared input variables; `validate` warns (P9) on any other), read as the real agent would read them: a request asking for a strict review, an alert with no readable text, a draft missing a part. Never declare a test setting as an agent state's input: the real agent reads it in its prompt. The other way round too: a prompt asks only what the source asks; a format added so the stand-in can check it, the real reviewer enforces as well.

```ts
type Call = { prompt: string; inputs: Record<string, any>; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); for await (const c of chunks) s += d.decode(c, { stream: true }); return s; };
export async function Review(call: Call) {
  // A reason arrives as "## How the previous visit ended\n\n<reason>\n\n<a fixed sentence>"
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const rejected = reason !== undefined;
  const strict = /strict/i.test(call.inputs.brief?.notes ?? ""); // what the author asked for
  const verdict = strict && !rejected ? "fix" : "accept";
  await call.files.write("/review.md", [new TextEncoder().encode(`Verdict: ${verdict}\n`)]);
  return { outputs: { verdict }, summary: verdict };
}
```

- A stand-in may hold its conclusions in a table keyed by what it reads (an issue's id or title in its input, matched exactly, so one path's key matches no other path's input), standing for the judgment a real agent makes. A check with no honest input to key a wrong-once answer on is listed untested in `RESULT.md`; an input or prompt rule added only for the stand-in changes what the real agent does.
- The state fails (`failed`) when the agent leaves a required output unwritten or, when all its outputs are optional, changes none (rule 1), the adapter fails, or `agent.timeout` (milliseconds) passes: its prompt asks the real agent to write nothing when it cannot do the work (an outside resource missing or unreadable), and the stand-in throws in the same case, so the path means the same with a real agent. A path tests it with a parameter naming no resource (`"repo": "$FIXTURES/missing"`): the one case where the stand-in's table is keyed by a path's spelling, since the real agent finds nothing there either; key on the last segment (`/\/missing$/`), since the run's home folder carries the path file's name.
- The trigger checks every fact of the outcome that later steps read (a heading, a value from a fixed list: `low`, `medium`, `high`) and the condition of the event it sends (`handedBack` "with green CI" needs `ci: "green"`; a red one is another event): a value outside it sends the work back to the agent with `facts: { reason }` naming what is wrong (a loop with no person: bounded, patterns.md), or `failed`, never a default the source does not give. A path tests it with a stand-in that gets it wrong once (keyed by its input, as for any judgment).
- A rule an agent check enforces applies to a declared output that holds everything the rule covers (every finding, the ones the agent adds itself included), or part of what it covers goes unchecked.
- A check reads a form the prompt fixes (a tag, a heading, a `possible <Name>` prefix), never a word anywhere in free text: an honest finding that mentions the word would be sent back. Its wrong-once path uses an honest answer that holds the word.
- A later visit accepts the previous visit's file as it is (rule 1). A trigger that needs a revision keeps the text it accepted (`assign: { lastDiagnosis: text }`) and reads an unchanged file as no revision: it sends the work back again or `failed`. A revision a person asked for (an outline sent back) needs no such check: the person sees the new version and decides. A verdict outside the allowed values (neither accept nor fix) sends the work back with the allowed values as the reason, counted in the loop's bound.
- Agent values arrive as the agent typed them (`41` where the prompt says a string, a SHA in JSON quotes): a trigger normalises what it compares (`String(v).replace(/["'\s]/g, "")` for an id), and text it compares between two outputs is compared without Markdown (backticks, emphasis) and spacing, and the prompt names the exact form ("a bare 40-character hex string"). A real agent returns its output variables through the engine's `submit_outputs` tool; a prompt says "Return the variable `x`: …". A structured value may arrive as an object or as JSON text: the trigger parses it once (`typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v`, so a plain string stays a string) and assigns the parsed value to a variable of another name (`ticketList`): assigning a variable the agent state declares as output is validator warning A2. Any value a trigger computes for later states (`ticketList`, a plan) stays out of its state's outputs, so validate never asks for it: the later states' prompts and triggers name it.
- A re-visited stand-in bases its second answer on the reason or the round, and reads its previous output file (`call.files.read`) when the next round keeps earlier changes.
- The stand-in returns every output the real agent could fill, so the scripted run meets the same trigger the real one does.
- The prompt says what to write when an outside resource is missing or unreadable (a `failed` exit, or a named output), so a real agent ends the same way as the stand-in.
- The prompt gives the exact shape of any text a later step copies verbatim (no headings of its own, one finding per line), inside a fenced code block so Markdown in it (`> `, `*`) reaches the agent as written; a one-sentence output another sentence embeds has no final period. Never add a rule to a prompt only so the stand-in can parse the result. Two prompts that split one subject (standards and spec) each say what belongs to the other and stays out.
- `ctx.previousReason` is set only by a trigger's `facts.reason`, and only for a state visited before: after an agent fails, or on a first visit, there is none. It reaches every state visited before, the state that sent it included: show it only in a state a send-back returns to (`Propose` above). A form's `message` override left `undefined` shows the chart's message. `previousReason` carries one reason at a time, and a step without a reason clears it for every state it leaves, so a form's own re-ask without a reason loses the earlier one: a form asked again by its own trigger (an unusable answer) shows that message from a variable, never from `previousReason`, so another person's question on the same form stays readable. A form whose trigger sends reasons to others shows its own re-ask message from a variable its trigger sets (`assign: { note: "No rounds left" }`, `""` on its other events), and a state that must show why it was reached the first time reads a variable the trigger also assigns (`assign: { why: reason }`). Clear such per-visit variables when the loop moves on (`assign: { question: "" }` on the approving event), so later steps and checks do not read a stale value.
