# Code: triggers, handlers, agent states

Per process: `triggers/<process>.ts`, `handlers/main/<process>.ts` (kebab-case), one export per state, named as it. Agent states add `prompts/<State>.md` and a stand-in, exported under the state's name from any file of `scripted/`. Import only `@statewalker/fsm.process/triggers`; type the context locally:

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

// A person's answer, a decline as cancel
export const Propose = observe({ watch: ["form:abstract"] }, (d) => {
  const r = d.get("form:abstract") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered" ? { event: "submitted", assign: { proposal: r.answer?.value } } : undefined;
});
// A decision with text: a send-back carries its reason; one with no question is asked again
export const Chair = observe({ watch: ["form:review"] }, (d) => {
  const v = (d.get("form:review") as Request | undefined)?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack" && !v.question?.trim()) return { event: "unclear", assign: { note: "Say what to change." } };
  if (v.decision === "sendBack") return { event: "sendBack", facts: { reason: v.question }, assign: { question: v.question } };
  return { event: v.decision === "accept" ? "accept" : "decline", assign: { chairDecision: v.decision } };
});
// A join over this round's children, by spawn key (a failed child never reaches it: SKILL.md rule 5)
export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});
// A pass-through leaf, or a code state (a data decision: `Length` in example/processes/Talk/triggers/talk.ts)
export const Accepted = observe({ watch: ["state:visit"] }, () => "accepted");
// An agent's file output
export const Draft = observe({ watch: ["file:/draft.md"] }, (d) => (d.get("file:/draft.md") ? "drafted" : undefined));
// A deadline from a parameter (the source's value its default), cancelled by an answer
export const AwaitReply = observe({ watch: ["clock", "state:enteredAt", "var:replyWindowMs", "form:reply"] }, (d) => {
  if ((d.get("form:reply") as Request | undefined)?.status === "answered") return "replied";
  const window = d.get("var:replyWindowMs") as number;
  return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
});
```

- A trigger reads only its `watch` keys: `form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `shared:/<folder>/*`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit` (1 on the first visit), `state:enteredAt`. `d.get` gives the value. A folder pattern is listed with `d.list("file:/<folder>")` (`[{ name }]`; `d.get` of a pattern reads a file named `*`); a file at a computed path is read by a handler into a watched variable.
- It returns an event name, `{ event, assign, facts }`, or `undefined` while the fact does not hold.
- A form answer is `status: "answered"` (`answer.action` `accept`) or `"declined"` (`answer.reason`).
- Its leaf declares every event it returns, engine events included: P2 reads every string a trigger returns (through `?:`, `&&`, `||`, `??`, an `event` field, a local helper's returns) as an event, so keep other strings in constants and let helpers return problems as an array or object. Files export only states (P3, P8), and a helper's strings count for the export above it, or none.
- Assigned variables count for rule 1 only if their value changes. Declare each as an output (optional when not every event assigns it), except on an agent state, whose outputs are the agent's: its trigger's counters and flags stay undeclared.

## Handlers (code and people's steps)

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

- `ctx.visit` counts the state's visits in its instance, across re-entries of its composite. Handlers rerun on every visit and after a reload: set values, never increment; spawn under fixed keys; write only through `ctx`. Commands and the network are agent work.
- An agent's scratch copy (a clone) goes in an undeclared folder of its own (`scratch/`, removed by the engine), never `/tmp/<name>`.
- The engine undoes agent changes to paths its state does not declare exactly, so a file at a computed path (`items/03-<slug>.md`) is written by a code state after the agent: the agent returns the contents in a variable (`entries: [{ slug, body }]`), the code state writes them and declares a variable listing the paths (`written`).

## Agent states

### Prompt

- A **canovaccio**: it fixes the entrance (the inputs to read), the exit (each fact of the outcome in a file or variable a trigger checks, never the agent's word that it is done) and the source's order, and leaves the work between to the agent.
- `prompts/<State>.md` holds only what the chart does not say, ending with what must exist when done: the engine prepends description, outcome, inputs, outputs and how the previous visit ended. A writer states only what its inputs hold and marks the rest as assumptions; a reviewer asks only for what the inputs can give.
- It asks only what the source asks (a format added for the stand-in binds the real agent too), and says what to do when an outside resource is missing: write nothing (`failed`) or a named output, as the stand-in does.
- Variables come back through the engine's `submit_outputs`: "Return the variable `x`: …" in its exact form ("a bare 40-character hex string").
- Text a later step copies verbatim gets its exact shape (no own headings, one finding per line) in a fenced block; a one-sentence output embedded in another sentence has no final period.
- Two prompts splitting one subject (standards and spec) each say what belongs to the other.

### Stand-in

Played by default, it writes the declared files and returns every variable the real agent could fill, deciding only from what the real agent gets (`call.inputs`, declared inputs: P9), read as it would (a request for a strict review, a draft missing a part). Test settings stay out of agent inputs: the real agent would read them.

```ts
type Call = { prompt: string; inputs: Record<string, any>; tools: { name: string; run(input: object, o: { signal: AbortSignal }): Promise<unknown> }[]; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); for await (const c of chunks) s += d.decode(c, { stream: true }); return s; };
export async function Review(call: Call) {
  // A reason arrives as "## How the previous visit ended\n\n<reason>\n\n<a fixed sentence>"
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const rejected = reason !== undefined; // start a check's reasons with fixed words ("Check: ") to tell them from a person's
  const strict = /strict/i.test(call.inputs.brief?.notes ?? "");
  const verdict = strict && !rejected ? "fix" : "accept";
  await call.files.write("/review.md", [new TextEncoder().encode(`Verdict: ${verdict}\n`)]);
  return { outputs: { verdict }, summary: verdict };
}
```

- Input files: `await text(call.files.read("/context.md"))` (an absent optional file reads as `""`).
- Judgments may sit in a table keyed by what it reads (an id or title, matched exactly, so one path's key matches no other's input).
- Re-visited, it answers by the reason or round, reading its previous output when the next round keeps earlier changes; a repeated reason gets text that follows it again ("as asked again: …"), never a counter line.
- An agent asking a person mid-turn: `await call.tools.find((t) => t.name === "ask").run({ message, schema }, { signal })` (`signal` from the stand-in's second argument), answered by a path's `answers` (`examples/processes/Triage`).
- It throws when the real agent could not do the work (a resource missing). A path tests it with a parameter naming none (`"repo": "$FIXTURES/missing"`), keyed on the last segment (`/\/missing$/`): the home folder carries the path file's name.

### Checking an agent's output

- The trigger checks every outcome fact later steps read (a heading, a value from a fixed list) and its event's condition (`handedBack` "with green CI" needs `ci: "green"`; red is another event). A bad value sends the work back with `facts: { reason }` naming what is wrong when another try can do better (bounded with no person: patterns.md), or `failed` when it cannot (a resource missing); an end the source names ("no known mode") is its own event. Never fill a default the source does not give.
- An output a later step embeds under a heading has no heading at or above that level: outcome, trigger and stand-in all say so.
- A fact only an outside resource shows is checked through evidence the agent returns (the candidate files and which exist), else asked by the prompt alone (untested).
- A rule is checked on a declared output holding all it covers (every finding, the agent's own included).
- A check reads a form the prompt fixes (a tag, a heading, a `possible <Name>` prefix), not a word anywhere, so an honest finding mentioning it passes; its wrong-once path uses one. It rejects the prompt's own placeholder (`<commit SHA>`) too.
- **Revisions.** A trigger needing one keeps the accepted text (`assign: { lastDiagnosis: text }`) and reads an unchanged file as none: back again, or `failed`. So does the writer's trigger after an agent reviewer asked for a fix (counted in the bound); a person's revision needs no such check. A verdict outside the allowed values goes back with those values as reason, counted with failed checks (`tries`); when the source sets the rounds ("two rounds of fixes"), they count only real fix requests, and invalid verdicts and unchanged files count in `bounces` (`checkFailed` on the third). The writer's trigger sending new work to an agent reviewer clears its outputs (`assign: { verdict: undefined, notes: undefined }`), so a reviewer writing nothing fails instead of repeating.
- Values arrive as typed (`41` for a string, a SHA in quotes): normalise what you compare (`String(v).replace(/["'\s]/g, "")`), and compare text without Markdown and spacing.
- A structured value may be an object or JSON text: parse it once (`typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v`) and assign it under a new name (`entries` → `entryList`; reassigning the output is A2), which later inputs, prompts and triggers name. A computed value stays out of its state's outputs. A value a loop rewrites (a branch head after a fix) is read from the variable the loop updates, never an earlier copy.

### Reasons between visits

- `ctx.previousReason` comes only from a trigger's `facts.reason`, only to a state visited before (not first visits, not after an agent failed), the sender included: a form shows it only where a send-back returns (`Propose`); a `message` left `undefined` shows the chart's.
- One reason at a time; a step without one clears it. A form re-asked by its own trigger shows its message from a variable the trigger sets (`assign: { note: "No rounds left" }`, `""` on other events); a state showing why it was first reached reads an assigned variable (`assign: { why: reason }`). Clear per-visit variables when the loop moves on (`assign: { question: "" }`).
