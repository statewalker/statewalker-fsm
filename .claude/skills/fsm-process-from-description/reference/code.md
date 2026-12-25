# Code: triggers, handlers, agent states

Per process: `triggers/<process>.ts` and `handlers/main/<process>.ts` (process name in kebab-case), exporting one trigger or handler per state, named as the state. Agent states add `prompts/<State>.md` and a stand-in in `scripted/<process>.ts` (any file of `scripted/`, exported under the state's name). Process code imports nothing from the engine but `@statewalker/fsm.process/triggers`; type the context locally:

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

## Triggers (every leaf has one)

```ts
import { observe } from "@statewalker/fsm.process/triggers";
type Request = { status: string; answer?: { action: string; value?: any; reason?: string };
  answeredBy?: { kind: string; id: string; name?: string } | "deadline" }; // a CLI run answers every form as id "user"
type Job = { status: string; outcome?: { status: string; event?: string } };

// A person's answer, with a decline as cancel
export const Propose = observe({ watch: ["form:abstract"] }, (d) => {
  const r = d.get("form:abstract") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered" ? { event: "submitted", assign: { proposal: r.answer?.value } } : undefined;
});
// A decision with text: the enum picks the event; a send-back carries its reason to the next visit,
// and one with no question is asked again (patterns.md, "Asked until given").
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
// A join over this round's children, by spawn key (a failed child never reaches it: SKILL.md rule 5)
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

- A trigger reads only its `watch` keys (`form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `shared:/<folder>/*`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit` (1 on the first visit), `state:enteredAt`); `d.get` gives the value itself (a form's request, a variable, a file's text, a job). A folder pattern is read with `d.list("file:/<folder>")` (`[{ name }]`; `d.get` of the pattern reads a file named `*`), never its contents: a file at a computed path is read by a handler (`ctx.files.read`, `ctx.shared.read`) into a variable the trigger watches.
- It returns an event name, `{ event, assign, facts }`, or `undefined` while the fact does not hold: at most one event per evaluation.
- A form answer is `status: "answered"` (`answer.action` is `accept`) or `status: "declined"` (`answer.reason`).
- Every event a trigger returns, an engine event (`failed`) included, is declared by its leaf: `validate` (P2) reads every string the trigger returns as an event, through `?:`, `&&`, `||`, `??`, an `event` field and a local helper's returns. Keep other strings in constants; a helper returns problems as an array (`return ["title missing"]`) or an object.
- A trigger or handler file exports only states (P3, P8), event names in the exported triggers themselves: a helper's strings are checked as the export above it, or not at all.
- Variables assigned with the event are written in the same step and count for rule 1 only if their value changes. Declare each as an output (`"required": false` when not every event assigns it), except on an agent state, whose declared outputs are the agent's: its trigger's counters and flags stay undeclared.

## Handlers (code and people's steps)

`ctx.form(id, { default, message })` opens a form pre-filled with earlier values; `message` carries the question.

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

- `ctx.visit` counts every visit of the state in its instance, through every re-entry of its composite. Handlers run on every visit and again after a reload: set values, never increment; spawn under fixed keys (per item and round); write only through `ctx`. Commands and the network are agent work.
- An agent's scratch copy (a clone to try a fix in) goes in a folder of its own run folder (`scratch/`, undeclared, so the engine removes it), never at a fixed path such as `/tmp/<name>` that outlives the run and collides with other runs.
- A file at a computed path (`items/03-<slug>.md`) is written by a handler, since the engine undoes every agent change to a path its state does not declare exactly: the agent returns the contents in a variable (`entries: [{ slug, body }]`), a code state after it writes them and declares a variable listing the paths (`written`), and paths check the files by name.

## Agent states

### Prompt

- A prompt is a **canovaccio**, not a transcript: it fixes the entrance (the inputs to read), the exit (the artifacts that must exist, each fact of the outcome in a file or a variable a trigger checks, never the agent's word that it is done) and the source's own order, and leaves the work between to the agent.
- `prompts/<State>.md` holds only what the chart does not say, ending with what must exist when done: the engine prepends the state's description, outcome, inputs, outputs and how the previous visit ended (the reason a send-back gave). A writer's prompt says to state only what its inputs hold and to mark the rest as assumptions; a reviewer's, to ask only for what the inputs can give.
- A prompt asks only what the source asks; any rule or format added for the stand-in's sake binds the real agent too (a format the stand-in checks, the real reviewer enforces).
- It says what to do when an outside resource is missing or unreadable: write nothing (a `failed` exit) or a named output, so the real agent ends as the stand-in does.
- A real agent returns output variables through the engine's `submit_outputs` tool: the prompt says "Return the variable `x`: …" in its exact form ("a bare 40-character hex string").
- Text a later step copies verbatim gets its exact shape (no headings of its own, one finding per line) in a fenced code block, so Markdown in it (`> `, `*`) reaches the agent as written; a one-sentence output another sentence embeds has no final period.
- Two prompts splitting one subject (standards and spec) each say what belongs to the other.

### Stand-in

Played by default, so runs are reproducible offline, it writes the declared output files and returns every output variable the real agent could fill, so the scripted run meets the same trigger. It decides only from the inputs the real agent also gets (`call.inputs`, the declared input variables; `validate` warns (P9) on any other), read as the real agent would (a request asking for a strict review, a draft missing a part). A test setting stays out of an agent state's inputs: the real agent would read it.

```ts
type Call = { prompt: string; inputs: Record<string, any>; tools: { name: string; run(input: object, o: { signal: AbortSignal }): Promise<unknown> }[]; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); for await (const c of chunks) s += d.decode(c, { stream: true }); return s; };
export async function Review(call: Call) {
  // A reason arrives as "## How the previous visit ended\n\n<reason>\n\n<a fixed sentence>"
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const rejected = reason !== undefined; // a check's reasons and a person's differ: let each start with its own fixed words ("Check: ") to tell them apart
  const strict = /strict/i.test(call.inputs.brief?.notes ?? ""); // what the author asked for
  const verdict = strict && !rejected ? "fix" : "accept";
  await call.files.write("/review.md", [new TextEncoder().encode(`Verdict: ${verdict}\n`)]);
  return { outputs: { verdict }, summary: verdict };
}
```

- It reads its input files as the agent would (`await text(call.files.read("/context.md"))`: an absent optional file reads as empty text, never undefined), its input variables from `call.inputs`.
- Its judgments may sit in a table keyed by what it reads (an issue's id or title, matched exactly, so one path's key matches no other path's input).
- Re-visited, it answers by the reason or the round, reading its previous output (`call.files.read`) when the next round keeps earlier changes; a repeated reason gets text that follows it again ("as asked again: …"), never a counter line in the deliverable.
- An agent that asks a person mid-turn: the stand-in asks through the engine's `ask` tool as the agent would (`await call.tools.find((t) => t.name === "ask").run({ message, schema }, { signal })`, the second argument of the stand-in being `{ signal }`), answered by a path's `answers` like any form; `examples/processes/Triage` does it.
- It throws when the real agent could not do the work (an outside resource missing). A path tests this with a parameter naming no resource (`"repo": "$FIXTURES/missing"`), the one case keyed by a path's spelling: key on the last segment (`/\/missing$/`), since the run's home folder carries the path file's name.
- The state fails (`failed`) on rule 1, when the adapter fails, or when `agent.timeout` (milliseconds) passes.

### Checking an agent's output

- The trigger checks every fact of the outcome that later steps read (a heading, a value from a fixed list: `low`, `medium`, `high`) and the condition of the event it sends (`handedBack` "with green CI" needs `ci: "green"`; a red one is another event). A value outside it sends the work back with `facts: { reason }` naming what is wrong (a loop with no person: bounded, patterns.md) when another try can do better, or sends `failed` when it cannot (a resource missing): the engine's failure, worded as such; an end the source names ("no known mode") is an event of its own. It never fills in a default the source does not give.
- An output a later step copies into a document (a report embedded under a heading) has no heading at or above that level: the producing state's outcome says so, its trigger checks it and its stand-in obeys it.
- A fact only an outside resource shows (a file in the repository the agent read) is checked through evidence the agent returns (the candidate files and which exist), else asked for by the prompt alone and listed untested in `RESULT.md`.
- A check's rule applies to a declared output holding everything the rule covers (every finding, the agent's own additions included).
- A check reads a form the prompt fixes (a tag, a heading, a `possible <Name>` prefix), not a word anywhere in free text, so an honest finding mentioning the word passes; its wrong-once path uses such a finding.
- A trigger that needs a revision keeps the text it accepted (`assign: { lastDiagnosis: text }`) and reads an unchanged file as no revision: it sends the work back again or sends `failed`. So does the writer's trigger after an agent reviewer asked for a fix: it keeps the text the reviewer saw and sends an unchanged file back to the writer, counted in the bound; a revision a person asked for needs no such check: the person sees the new version. A verdict outside the allowed values sends the work back with those values as the reason, counted in the loop's bound (the same `tries` count as a failed check); when the source sets the rounds ("two rounds of fixes"), those rounds count only real fix requests, and invalid verdicts and unchanged files count in a `bounces` variable of their own (`checkFailed` on the third). The writer's trigger that sends new work to an agent reviewer clears the reviewer's output variables (`assign: { verdict: undefined, notes: undefined }`): an undefined variable is absent, so a reviewer that writes nothing on a later visit fails rather than repeating its old verdict.
- Values arrive as the agent typed them (`41` where the prompt says a string, a SHA in JSON quotes): a trigger normalises what it compares (`String(v).replace(/["'\s]/g, "")` for an id), and compares text between outputs without Markdown and spacing.
- A structured value may arrive as an object or as JSON text (an id as `7` or `"7"`): the trigger, or a handler reading it, parses it once (`typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v`) and assigns it under another name (`entries` → `entryList`; reassigning the agent's declared output is A2); every later state's inputs, prompts and triggers then name the new one. A value a trigger computes for later states stays out of its state's outputs; later states' prompts and triggers name it. A value a loop rewrites (a branch's head after a fix) is read by later states from the variable the loop updates, never from an earlier state's copy of it.
- A format check rejects the prompt's own placeholder (`<commit SHA>`), not only a malformed value.

### Reasons between visits

- `ctx.previousReason` comes only from a trigger's `facts.reason`, and only to a state visited before (none on a first visit or after an agent fails). It reaches every such state, the sender included, so a form shows it only where a send-back returns (`Propose` above); a `message` override left `undefined` shows the chart's message.
- It carries one reason at a time, and a step without one clears it. So a form asked again by its own trigger (an unusable answer) shows its message from a variable the trigger sets (`assign: { note: "No rounds left" }`, `""` on its other events), keeping another person's question on the same form readable; a state showing why it was first reached reads a variable the trigger assigns (`assign: { why: reason }`).
- Clear such per-visit variables when the loop moves on (`assign: { question: "" }` on the approving event).
