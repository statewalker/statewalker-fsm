# Code: triggers, handlers, agent states

Per process: `triggers/<process>.ts`, `handlers/main/<process>.ts` (kebab-case), one export per state named as the state; agent states add `prompts/<State>.md` and a stand-in in any file of `scripted/`. Import nothing from the engine but `@statewalker/fsm.process/triggers`; type the context locally. Every shape is in `example/processes/*`, commented with its rule.

```ts
type Ctx = {
  variables: Record<string, any>; visit: number; previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<{ content: string; version: string } | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;   // shown while the visit lasts
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
// form request: { status: "answered" | "declined", answer?: { action, value?, reason? }, answeredBy?: { kind, id, name? } | "deadline" }
//   (a CLI run answers as id "user"); job: { status: "pending" | "done" | "failed", outcome?: { status, event? } }
```

## Triggers (every leaf has one)

Shapes: a form (`Talk/Propose`), a choice with text (`Chair`), a data decision (`Length`), a pass-through (`Accepted`), an agent check (`Blurb`), a deadline (`Confirm`), a join (`Programme/Summaries`).

- `observe({ watch }, (d) => …)` reads only its watch keys: `form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `shared:/<folder>/*`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit` (1 on the first visit), `state:enteredAt`. `d.get(key)` gives the value; a folder pattern is listed with `d.list("file:/<folder>")` (`[{ name }]`; `d.get` of a pattern reads a file named `*`). A file at a computed path is read by a handler into a variable the trigger watches. `d.reached(ms)`: the clock passed `ms`.
- It returns an event name, `{ event, assign, facts }`, or `undefined` while the fact does not hold; one event per evaluation.
- Every event it returns, engine events included, is declared by its leaf: P2 reads every returned string, through `?:`, `&&`, `||`, `??`, `event` fields and local helpers. Keep other strings in constants; helpers return problems as arrays. Files export only states (P3, P8): a helper's strings count for the export above it, or not at all.
- Variables assigned with the event count for rule 1 only if their value changes. Declare each as an output (`"required": false` unless every event assigns it), except on an agent state, whose outputs are the agent's: its trigger's counters stay undeclared.

## Handlers

- Handlers run on every visit and after a reload: set values, never increment; spawn under fixed keys per item and round; write only through `ctx`. `ctx.visit` counts the state's visits in its instance, across re-entries of its composite. Commands and the network are agent work.
- A file at a computed path (`items/03-<slug>.md`) is written by a handler: the engine undoes an agent's change to any path its state does not declare exactly. The agent returns the contents (`entries: [{ slug, body }]`); a code state writes them and lists the paths in a variable.
- An agent's scratch copy (a clone) goes in its run folder (`scratch/`, undeclared, removed by the engine), never a fixed `/tmp/<name>`.

## Prompts (`Talk/prompts/Blurb.md`)

- A **canovaccio**: it fixes the entrance (inputs to read), the exit (every fact of the outcome in a file or variable a trigger checks, never the agent's word that it is done) and the source's order, and leaves the work between to the agent. The engine prepends description, outcome, inputs, outputs and how the previous visit ended: write only what the chart does not say.
- A writer states only what its inputs hold, marking the rest as assumptions; a reviewer asks only for what the inputs can give. A prompt asks only what the source asks: a format added for the stand-in binds the real agent too.
- It says what to do when an outside resource is missing (write nothing: `failed`; or a named output), so the real agent ends as the stand-in does.
- Variables come back through the engine's `submit_outputs`: "Return the variable `x`: …" in its exact form ("a bare 40-character hex string").
- Text a later step copies verbatim gets its exact shape in a fenced block; a sentence another sentence embeds has no final period. Two prompts splitting one subject each say what belongs to the other.

## Stand-ins (`Talk/scripted/talk.ts`, `Notes/scripted/notes.ts`: their comments are the rules)

`(call: { prompt, inputs, tools, files }, { signal }) => { outputs, summary }`, played by default so runs are reproducible offline. It writes the declared files and returns every variable the real agent could fill, deciding only from what that agent gets (declared inputs: P9 warns on others; its folder; the prompt), so a test setting is never an agent's input. It throws where the real agent could not work (a resource missing: `failed`); a path naming a missing resource (`"repo": "$FIXTURES/missing"`) is keyed on its last segment, since the run's home carries the path's name. An absent optional input file reads as empty text. Asking a person mid-turn: `call.tools.find((t) => t.name === "ask").run({ message, schema }, { signal })` (`examples/processes/Triage`). The state also fails on rule 1, an adapter failure, or `agent.timeout`.

## Checking an agent's output (`Talk/Blurb`)

- Check every outcome fact later steps read and the condition of the event sent (`handedBack` "with green CI" needs `ci: "green"`; red is another event). A wrong value sends the work back with `facts: { reason }` naming the fault (bounded: patterns.md) when another try can do better, else `failed`. An end the source names ("no known mode") is its own event. Never fill in a default the source does not give.
- An output embedded under a heading has no heading at or above that level (outcome, trigger, stand-in). A fact only an outside resource shows is checked through evidence the agent returns (the candidate files and which exist), else listed untested. A rule applies to a declared output holding all it covers (the agent's own findings included).
- Check a form the prompt fixes (a tag, a heading, a `possible <Name>` prefix), never a word anywhere in free text; reject the prompt's own placeholder (`<commit SHA>`).
- To need a revision, keep the accepted text (`assign: { lastDraft: text }`) and read an unchanged file as no revision (back again, or `failed`); so does a writer's trigger after an agent reviewer asked for a fix, counted in the bound (a person sees the new version: no check). A verdict outside the allowed values goes back with them, counted with failed checks; when the source sets the rounds ("two rounds of fixes"), those count only real fix requests, invalid verdicts and unchanged files in `bounces` (`checkFailed` on the third). Sending new work to an agent reviewer clears its outputs (`assign: { verdict: undefined }`), so silence fails instead of repeating.
- Values arrive as typed (`41`, a SHA in quotes): normalise (`String(v).replace(/["'\s]/g, "")`), compare text without Markdown and spacing. A structured value may be JSON text: parse once (`typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v`) into a new name (`entries` → `entryList`; reassigning is A2) that later states use. A value computed for later states stays out of its state's outputs; a value a loop rewrites is read from the loop's variable, never an earlier copy.

## Reasons between visits (`Talk/Propose`)

`ctx.previousReason` comes only from `facts.reason`, only to a state visited before (not after an agent failed), the sender included, and holds one reason (a step without one clears it): a form shows it only where a send-back returns; an `undefined` message shows the chart's. A form re-asked by its own trigger, or a state showing why it was first reached, reads a variable the trigger sets (`note`, `why`), cleared when the loop moves on.
