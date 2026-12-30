# From a process description to a running FSM process

How to turn a written process into a running one with `@statewalker/fsm.process`: analyse it into a chart, validate it, write its code, prompts and forms, build it and launch it. Written 2026-12-14 for statewalker/statewalker-root#650.

## At a glance

A written process becomes a running one in nine steps, and nothing runs until both the chart and the code validate. The chart (states, goals, events) is drawn and validated before any code; code, prompts and forms come next; the build turns the folder into a bundle; the same bundle then runs on the command line, in Node, in a browser tab or on workerd.

![From a written process to a run: written process, chart, validate (errors go back to the chart), write code, ask people, build (invalid code goes back to writing it), launch](pipeline.svg)

The facts here are checked against statewalker-fsm `main` (fsm.process and fsm-validator). Where the engine has no support yet (checking goal alignment automatically, generating skills) the doc says so and gives a method.

Why a chart fixes a leaf's entrance, exits and outcome but leaves the work inside it open, and why concurrency means a second process, is explained in [theater-model.md](theater-model.md), which reads a process as a script, its production and its performances.

## 1. Analyse an existing process into an FSM

The output of this step is one process folder: `process.json` (the manifest) and `process.fsm.json` (the chart), with every state described and every event named after an observable fact. Code comes later.

**Inputs.** Any written description of the work: procedure documents, checklists, tickets, agent skills (`SKILL.md` files and their steps), runbooks, email templates.

**Procedure.**

1. **List the stages.** Read the sources and write one line per stage: what is being done and what exists when it is done. A stage that has its own sub-steps becomes a composite state; a stage that is one action, one question or one agent call becomes a leaf.
2. **Name each state** in PascalCase (`Collect`, `Review`). Siblings never share a key (validator L2, L7).
3. **Write the goal of each state** as two fields: `description` (what the state does) and `outcome` (what is true when it ends). Section 3 gives the rules.
4. **List the ways each leaf can end.** Each way is an event, named in camelCase (`approve`, `reject`, `timedOut`), declared in the leaf's `events` with one sentence saying which fact it stands for (`"approve": "Approved."`). A leaf with no events is invalid (S8).
5. **Draw the transitions** as `[from, event, to]` triples in the parent's `transitions`:
   - `["", "*", "First"]` enters the first child (every composite needs one, S1);
   - `["Review", "approve", ""]` leaves the parent (an exit);
   - `"*"` matches any state or any event; an event a state does not handle bubbles up to its parent.
6. **Declare the data.** For each state, `inputs` and `outputs`: `files` (`{path, required?, description?}`) and `variables` (`{name, required?, description?}`). An agent state gets exactly its declared outputs back, nothing else. When the source names output files by a pattern (`issues/<NN>-<slug>.md`, `docs/adr/NNNN-<slug>.md`), declare an output path with a glob (`{ "path": "issues/*.md" }`, `docs/adr/**`). Every matching file the agent writes is kept, and `required` means at least one. Input paths stay exact.
7. **Mark the people.** Where the source says someone approves, fills in or chooses, add an `asks` entry on that state (section 7).
8. **Mark the sub-processes.** A stage that runs as its own process, once or per item, goes in `spawns` (`["Ballot"]` or `{"process": "Other", "parameters": {…}}`); the child is its own process folder.
9. **Mark the waits.** A stage that ends at a time gets `after` (`{"30m": "late"}`), `at` (`{"order.dueAt": "due"}`) or a leaf `timeout` (sends `timedOut`).
10. **Write the manifest**: `name` (the folder name), `version: 1`, `description`, and `parameters` as a JSON Schema of `type: "object"` when the process takes input at start.

The folder now holds a complete chart:

```json
{ "key": "Expense", "description": "Collect an expense, then review it.", "outcome": "Reviewed.",
  "transitions": [["", "*", "Collect"], ["Collect", "collected", "Review"],
                  ["Review", "approve", ""], ["Review", "reject", ""]],
  "states": [
    { "key": "Collect", "description": "Describe the expense.", "outcome": "Described.",
      "events": { "collected": "Described." } },
    { "key": "Review", "description": "Review the expense.", "outcome": "Decided.",
      "events": { "approve": "Approved.", "reject": "Rejected." } } ] }
```

The full layout of a process folder (owned by `src/definitions/source-layout.ts` in fsm.process):

| Path | Holds |
| --- | --- |
| `process.json` | manifest: `name`, `version`, `description`, `parameters?`, `limits?` |
| `process.fsm.json` | the chart |
| `triggers/*.ts` | one trigger per leaf, exported under the state's name |
| `handlers/main/*.ts` | handlers, exported under the state's name |
| `exits/*.ts`, `cleanups/*.ts` | exit handlers and cleanup kinds |
| `prompts/<State>.md`, `prompts/_system.md` | prompts of agent states |
| `scripted/*.ts` | scripted stand-ins for agent states (tests); a stand-in reads its state's declared inputs from `call.inputs` |
| `surfaces/<State>.json` | a hand-written A2UI form for a state |
| `lib/` | the process's own code |
| `migrations/<from>-<to>.json` | steps to move runs to a new version |

Worked examples live in `packages/fsm.process/examples/processes/` of statewalker-fsm: Expense, LeaveRequest, TeamPoll, Trip, Summarize, Triage.

## 2. Apply the validation rules

`fsm-process validate [library]` (default `./processes`) runs the 25 chart rules of `@statewalker/fsm-validator` (reported as `fsm/<id>`) plus 26 of the 27 build rules of fsm.process. The last one, B4 (the code bundles into one module), runs only when the library is built: `fsm-process build` or `buildLibrary`. Errors make the process invalid; warnings, info and review findings do not, but each must be read (`--strict` makes warnings fail it too).

From code: `buildLibrary(await readLibrary("processes"), { bundler: nodeBundler() })` returns `{ valid, issues, bundles }`; each issue is `{ rule, severity, message, path }`. The chart alone: `validate(config)` from `@statewalker/fsm-validator`. The validator has no CLI of its own.

**Procedure.**

1. Validate after the chart is drawn (step 1), before writing any code: the chart rules need no code.
2. Fix every **error** first, then every **warning**.
3. Read every **review** finding (M4, M8, M9) yourself or with an agent: they flag possible contradictions a rule cannot decide.
4. Validate again after triggers, handlers and prompts are written: the build rules (P, H, T, B) check them. Then build once (`fsm-process build`) to run B4, which `validate` does not.
5. Keep the library at zero errors: `fsm-process build` refuses an invalid library.

**Chart rules (`@statewalker/fsm-validator`).**

| Rule | Severity | Checks |
| --- | --- | --- |
| L1 | error | every state has a non-empty `key` |
| L2 | warning | state keys are PascalCase |
| L3 | error | each transition has 3 elements |
| L4 | warning | state references have the expected format |
| L5 | warning | transition events are `*` or camelCase |
| L6 | warning | event keys are camelCase |
| L7 | error | no duplicate sibling keys |
| S1 | error | a composite state has an initial transition |
| S2 | error | every transition key resolves |
| S3 | error | sibling transitions sit at the parent level |
| S4 | error | every sub-state is reachable |
| S5 | warning | a composite sub-state has an outgoing transition |
| S6 | error | exit events are handled by every scope that enters the state |
| S7 | warning | no ambiguous `[from, event]` pair |
| S8 | error | a leaf declares `events` |
| S9 | warning | no key shadows one defined at another depth |
| M1 | warning | events are handled, and each scope handles some event |
| M2 | warning | transition events are declared |
| M3 | warning | hierarchical events are declared |
| M4 | review | convergent transitions |
| M5 | warning | every cycle has an exit |
| M6 | warning | decision points have exhaustive events |
| M7 | info | 2 to 7 sub-states per level |
| M8 | review | event descriptions do not contradict the state's goal (`outcome`) |
| M9 | review | child goals align with the parent's |

**Build rules (fsm.process `src/definitions/rules.ts`).**

| Rule | Checks |
| --- | --- |
| F1 | the manifest is valid |
| F2 | the chart parses; events, spawns, states and transitions (`[from, event, to]`) are well formed; inputs and outputs list files by `path` and variables by `name` |
| P1 | every leaf has a trigger |
| P2 | a trigger proposes only declared events: literals it returns (through ternaries, `&&`, `\|\|`, `??`, and local helpers it returns the call of) or gives as `event:`; strings elsewhere (nested callbacks, arguments, comments) are not events |
| P3 | code and prompts are named after states; one trigger per state |
| P4 | a leaf with a handler or prompt declares at least one output |
| P5 | paths stay in the instance's files: declared paths, and literal `ctx.files` and file `display` paths in code, are relative (`draft.md`, never `/draft.md`; trigger keys alone are `file:/draft.md`) |
| P6 | no engine imports except the trigger helpers and `import type` |
| P7 | no `node:` imports |
| P8 | triggers are declarations, not functions |
| P9 | a scripted stand-in reads only its state's declared inputs (`call.inputs.<name>`); a warning |
| P10 | a leaf declares only events its trigger can return, besides its timers' (`after`, `at`) and the engine's; a warning, since the event's route is dead. Checked only when every value the trigger returns is known: a literal or no event (`undefined`, `null`, `false`, an object without `event`), through the forms P2 reads. A value read from the view, a parameter, a local assigned again, an imported helper, the left side of `??` or `\|\|`, a spread or a computed key, or `watchFolder` events not written out as `added: "x"` make the check say nothing |
| P11 | a handler reads only variables its state declares as inputs or outputs (`ctx.variables.x`, `ctx.variables["x"]`, `const { x } = ctx.variables`, also through a name bound to them); a warning, since the chart's inputs then no longer tell what the step depends on (a handler is given every variable). Not seen: computed names, the variables passed whole or spread, a name bound to them that is also used otherwise, and helpers the handler calls |
| A1 | an agent state with file outputs lists `Write` (`Bash`, `Edit` or `MultiEdit` alone are not enough); a warning |
| A2 | an agent state does not declare as an output a variable its own trigger assigns (a loop counter, a flag): the agent could write it and a guard on it never pass; a warning |
| A3 | a leaf with its own `agent` block has its prompt (`prompts/<State>.md`): without it the state runs as a plain leaf and waits for outputs no agent writes (a composite's `agent` block only gives defaults) |
| A4 | an agent state that can be visited again (on a cycle of its parent's transitions, a send-back or a loop, or inside a state that is) with file outputs lists `Read`: Claude Code's `Write` refuses to overwrite a file the agent has not read in its session; a warning. Not seen: a person moving the run back |
| A5 | an agent block's `timeout` is a duration (`30s`, `10m`, `1h30m`), as a leaf's `timeout` takes it, or a whole number of milliseconds, up to about 24 days |
| H1 | asks are well formed (kind, message, answer schema, default, addressee) |
| H2 | `surfaces/<State>.json` is valid |
| T1 | timers are well formed and their events declared |
| M1 | migration steps go forward in one chain to the current version |
| B1 | spawned processes exist |
| B2 | spawn parameters match the child's schema |
| B3 | no spawn cycles |
| B4 | the code bundles into one module (checked by `fsm-process build` only, not by `validate`) |
| C1 | the root's `continue` events are valid |
| O1 | each output a composite (or the root) declares is produced inside it: declared as an output by a state inside, `set` by a table there (or a `spawn`'s `into`), assigned by a trigger there, or written by a table `write` there; a composite with a handler is not checked ([State hierarchies](../authoring.md#state-hierarchies)) |

The engine events `failed`, `childFailed`, `timedOut` and `cancel` are declared on the root by the build, so routing them needs no declaration of your own.

### Rules only a run checks

These pass `validate` and fail at run time. Each was found by running converted processes (`evals/iterations.md`); the engine issues filed for them are listed there.

1. **Required outputs change on every visit.** When a leaf ends, each declared output not marked `"required": false` must hold a different value than at entry; assigning an equal value counts as unchanged. Mark `"required": false` the outputs of states visited again (loops, retries) and the outputs some exit does not write; an agent must still return every required output.
2. **Paths are relative.** The chart, `ctx.files`, `ctx.shared` and form `display` take `draft.md`, never `/draft.md`; only trigger watch keys carry the slash (`file:/draft.md`).
3. **An agent works in an empty folder** holding only the instance's files. A repository or any other outside resource is a start parameter the prompt names, and the tools the work needs (`Write` for file outputs, `Read`, `Bash`) are listed in `agent.tools`.
4. **A child gives its parent only how it ended** (`child:<instance>`, `job:<key>`: status and end event). Its results come back through the run's shared data: `ctx.shared.write(path, text, { version })` in the child, `ctx.shared.read(path)` in the parent.
5. **A failed child sends `childFailed` to its parent leaf before any join sees it**, and fails the parent when unrouted. A failed agent, or a scripted stand-in that throws, sends `failed`; an agent that writes nothing when every output is optional sends nothing (statewalker/statewalker-fsm#317), so an agent state in a loop gets a `timeout` and routes `timedOut`.
6. **Parameter defaults are not applied.** A parameter not given is `undefined`; the code reading it holds the source's value as its fallback.
7. **Every form can be declined.** Route the decline even when the source says nothing about it; an unrouted decline leaves the run waiting.

The skill `.claude/skills/fsm-process-from-description` (statewalker-fsm) carries this whole method for an agent, with a script that runs every path of a converted process and checks its end and route; `evals/` holds the scenarios and evaluations it was tested with. How the skill compared with the formalizer HFSMs and the alternatives, and why: [ANALYSIS.md](ANALYSIS.md); the redesign it leads to: [REDESIGN.md](REDESIGN.md). A proposal to play what it makes with acted people and mend what that shows: [PLAY.md](PLAY.md). The whole story so far, with what works, what does not and why: [FINDINGS.md](FINDINGS.md); the system it proposed instead of generated programs: [SMALL-GUIDE.md](SMALL-GUIDE.md); built and tried, it did worse than a plain agent with the same plan: [evals/small-guide](evals/small-guide/README.md). **What to use for a case now:** [plain-agent](plain-agent/README.md).

## 3. Define and check the goal of each state

A state's goal is its `description` (what the state does) plus its `outcome` (what is true when it ends). There is no separate `goal` key. Both fields sit on the root and on every state; the engine shows them in handlers (`ctx.state.description`, `ctx.state.outcome`) and puts them first in every agent prompt.

**Writing rules.**

- `description`: one sentence, an imperative, naming the object (`Collect the expense from the employee.`).
- `outcome`: one sentence in the past or present perfect, naming a fact someone can check (`The expense has a title and an amount.`), never an activity (`Expense collected somehow.`).
- Each event's description names one fact that makes the state end in that way (`"approve": "The reviewer approved the expense."`).
- A composite's outcome is reached only through its children: the facts its children's outcomes produce must add up to it.

**Alignment rules for a parent and its children.**

1. **Coverage.** Every fact in the parent's outcome is produced by at least one child's outcome, or by the event that leaves the parent.
2. **No stray work.** Every child's outcome serves the parent's outcome; a child whose outcome is used by nobody is out of scope or belongs elsewhere.
3. **Exits agree.** Each event that leaves the parent (`[child, event, ""]`) has a description consistent with the parent's outcome, or names a declared failure (`reject`, `timedOut`).
4. **Data agrees.** A child's declared `outputs` are among its parent's outputs or another child's `inputs`; a parent's declared output comes from some child.

**How to check.**

- Rules 3 and 4 are mechanical in part: the validator's M8 (event descriptions against the outcome) and M9 (child goals against the parent's) flag candidates as **review** findings; P4 requires an output on every working leaf.
- Rules 1 and 2 need judgement. Run them as a review per composite state: give a reviewer (a person or an agent) the parent's description and outcome, each child's description, outcome, events and outputs, and ask for each parent fact which child produces it, and for each child which parent fact it serves. Record unmatched items as findings and fix the chart.
- Rerun `fsm-process validate` after each change.

The engine does not yet run rules 1 and 2 itself; a check that does is a candidate for a new validator rule, prototyped as an agent review first.

## 4. Define event rules as observable facts

Every event comes from a **trigger**: a declaration that watches named data and proposes an event when a fact holds. Handlers never send events. A trigger reads only what it declares in `watch`, so the engine knows exactly when to evaluate it and can re-evaluate it after a reload.

**What can be observed** (watch keys, owned by `definitions/data-keys.ts`):

| Key | Fact it gives |
| --- | --- |
| `file:/<path>` | a file in the run folder: exists or not, its content |
| `file:/<folder>/*` | the files in a folder |
| `shared:/<path>`, `shared:/<folder>/*` | a file shared across runs (versioned) |
| `var:<name>[.<path>]`, `var:*` | a run variable or a field of it |
| `form:<id>`, `form:*`, `form:actions` | a request to a person: open, answered, declined, expired, withdrawn |
| `job:<key>`, `job:*` | an external job started by `ctx.job`: its status and result |
| `child:<instance>`, `child:*` | a sub-process: running, ended, failed, its outputs |
| `clock` | the time, for deadlines |
| `state:enteredAt`, `state:visit`, `state:key` | always readable |

**Two kinds of rule.**

- **A fact holds** (a document exists, a form is answered, every child ended): `observe` returns the event while the fact is true. It is evaluated after the handlers finish, after any write to a watched key, on `run.notify(keys)` for writes from outside the engine, at its wake-up times and on every load.
- **A change happened** (a signature was added, a file appeared or went): `subscribe` keeps a cursor (`seen`) stored with the visit, so a change made while the run was unloaded is still seen after the reload. `watchFolder` is the ready-made one for files added to or removed from a folder.

**How to write each rule.**

1. Take the event's description from the chart (section 1, step 4). It must name one fact.
2. Name the data that shows the fact: a file path, a variable, a form, a child, a job, the clock. If no declared data shows it, declare it first: an `output` of the state, a file a job writes, or a form.
3. Write the condition over that data only, with no side effects and no other reads.
4. Return the event name, or `{ event, assign }` to write variables in the same commit as the transition, or `undefined` when the fact does not hold yet.
5. Order the checks so that at most one event holds at a time; the first returned wins.

**Examples.**

```ts
import { observe, subscribe, watchFolder } from "@statewalker/fsm.process/triggers";

// A document exists (and a title was set): Summarize
export const Draft = observe({ watch: ["var:title", "file:/summary.md"] },
  (d) => d.get("var:title") && d.get("file:/summary.md") ? "drafted" : undefined);

// A deadline passed: a clock observation becomes a wake-up time until it is reached
export const Wait = observe({ watch: ["clock"] },
  (d) => d.reached((d.get("state:enteredAt") as number) + 86_400_000) ? "expired" : undefined);

// A file appeared in a folder: a change, seen even across reloads
export const Inbox = watchFolder("/inbox", { added: "received" });

// A signature was added: compare with what was seen before
export const Sign = subscribe({ watch: ["file:/contract.json"] }, {
  init: (d) => (d.get("file:/contract.json") as Contract | undefined)?.signatures.length ?? 0,
  on: (d, seen) => {
    const now = (d.get("file:/contract.json") as Contract | undefined)?.signatures.length ?? 0;
    return { event: now > seen ? "signed" : undefined, seen: now };
  },
});
```

The first three come from the examples and the core README; the signature rule shows the same pattern applied to a change. Chart timers (`after`, `at`, `timeout`) are shorthand for clock rules and need no trigger code.

## 5. Turn the rules into code or agent instructions

A working state either runs **code** (a handler) or an **agent** (a prompt). Either way the work only writes data; the state's trigger (section 4) reads that data and proposes the event. An agent never sends an event, so the same trigger checks an agent's result and a person's answer alike.

**Language.** Process code is TypeScript or JavaScript, bundled by esbuild into one ES module per process. Python is not supported for process code. A program in any language can still run as an agent's CLI (a `cmd:` template, below) or as an external job behind `ctx.job`.

**A code state.**

1. Export a handler named after the state from `handlers/main/<file>.ts`: `export function Collect(ctx: StateContext) { … }`. It returns nothing.
2. Make it **idempotent**: it runs on every visit and again after every reload. Set values, never increment; use fixed keys; keep no memory in the module.
3. Write only through the context: `ctx.files.write`, `ctx.variables.x = …`, `ctx.shared.write`, `ctx.spawn`, `ctx.form`, `ctx.show`, `ctx.action`.
4. Reach the outside world only through `ctx.job(key, { kind, input, idempotent?, dedupe?, recovery? })`; its result arrives as `job:<key>`, which the trigger watches.
5. Put anything that must be undone on leaving in `ctx.onExit(key, kind, params)` (`removeFolder`, `removeFile`, or a `cleanups/<kind>` export); an `exits/<State>` export runs once on leaving.
6. Write the trigger that turns the written data into the event.

```ts
// handlers/main/expense.ts
export function Collect(ctx: StateContext) { ctx.form("details"); }

// triggers/expense.ts
export const Collect = observe({ watch: ["form:details"] }, (d) => {
  const r = d.get("form:details") as Request | undefined;
  if (r?.status === "answered" && r.answer?.action === "accept")
    return { event: "collected", assign: { expense: r.answer.value } };
  return r?.status === "declined" ? "collected" : undefined;
});
```

**An agent (LLM) state.**

1. Write `prompts/<State>.md` and no handler: a state with a prompt is an agent state.
2. Declare its `outputs` precisely: they become the JSON Schema the agent must fill, and only declared outputs (variables and files) are kept.
3. Give the prompt only what the state's goal and outputs do not already say. The engine builds the full prompt from the state's `description` and `outcome`, its declared inputs with their values, its outputs, how its previous visit ended (the reason it was sent back) or, on a first visit, why the process came here (the reason of the step that entered it; no variable workaround is needed) and the `.md` file; `prompts/_system.md` is the system prompt.
4. List its tools in the chart: `"agent": { "tools": ["read_data"], "model": "…", "timeout": … }` (section 6).
5. Write the trigger that checks the outputs and proposes the event (`drafted` once `summary.md` exists and `title` is set). A check that fails leaves the state open and the agent can be asked again, with the reason.

A precise prompt for an agent state ends with what must exist when it is done:

```markdown
Read the source documents in /sources.
Write /summary.md: at most 300 words, one section per source, each with its citation.
Set `title` to a headline of at most 80 characters.
If a source cannot be read, say so in summary.md; do not skip it silently.
```

**Running agents.** `createAgents({ adapters: { claude: cliAdapter("claude"), scripted: scriptedAdapter({ loader }) } })` passed to the engine; a run picks one per state (`agents: { default: "claude", states: { Review: "scripted" } }`). `cliAdapter` has `claude` and `codex` presets or takes `cmd: ["my-agent", ["--model", "{model}"], "{promptFile}"]`; it serves the tools over MCP (server `fsm`, with `submit_outputs`) and syncs back the files the agent changed. For tests, `scripts/fake-agent.mjs` plays `examples/agent.json` in place of the real CLI.

## 6. Generate the skills and tools for each stage

The engine gives each agent state its own **tool set** but generates no skills. Each state lists its tools by name in the chart's `agent.tools`; skills are a method to apply on top, derived from the chart, as described below.

**Tools available to a state.**

| Source | How it reaches the state |
| --- | --- |
| Engine tools `ask` (a question to a person mid-call) and `read_data` (read declared inputs) | named in `agent.tools` |
| Host tools registered with `createAgents({ tools })` | named in `agent.tools` |
| The CLI's own tools (any other name, e.g. `Read`, `Write`, `WebFetch`) | for Claude Code, the whole built-in set (`--tools`, also allowed by `--allowedTools`): a tool the chart does not list is not available; engine and host tools appear as `mcp__fsm__<tool>` |
| Models | `agent.model`, with aliases from `createAgents({ models })` |

An `agent` block applies to the state and everything below it; the nearest one wins, so a composite can set the tools of all its agent children.

**Deriving each stage's tool set from the chart.**

1. Start from the state's declared `inputs` and `outputs`: `read_data` covers the inputs; `submit_outputs` (always served) covers the output variables. File outputs need `Write` (the build warns without it, also when `Bash` or `Edit` is listed, A1); a variable the state's trigger assigns is not an output (A2); reading file inputs from the working directory needs `Read`.
2. Add `ask` only where the source process lets the worker ask a person in the middle of the step.
3. Add a host tool for each outside system the step reads or changes (a CRM lookup, a search), and only those. A tool that changes the world must be idempotent, as handlers are.
4. Grant no CLI tool the step does not need; file tools work on a temporary copy of the run's files and only declared outputs come back.
5. Validate: P4 and P5 hold the outputs and paths; review that every tool named maps to an input, an output or a named outside system.

**Generating skills (a method; not built into the engine).** When the same stage is also run by people or by agents outside the engine, generate one skill per leaf from the chart:

1. Name the skill after the state; its description is the state's `description`.
2. The body: the `outcome` as the definition of done; the inputs to read and the outputs to produce, with their descriptions; each event's description as the list of ways the step can end; the state's prompt file as the working instructions.
3. The tools the skill may use are the state's `agent.tools`.
4. Regenerate the skills whenever the chart changes, from the chart alone, so the two never drift. A generator that does this is a small build step over `process.fsm.json` and `prompts/`; it does not exist yet and would be a new ticket.

## 7. Define the UI with A2UI

A question to a person is data: the state declares an **ask** in the chart, its handler opens it as a **form**, and the engine serves it as an A2UI surface. The form stays open, and is shown again after any reload, until it is answered, declined, expired or withdrawn; the trigger then reads the answer like any other fact.

**1. Declare the ask** on the state, in `process.fsm.json`:

```json
"asks": {
  "details": { "kind": "questions", "message": "Describe the expense",
    "schema": { "type": "object", "properties": {
      "title":  { "type": "string", "title": "Title", "minLength": 1 },
      "amount": { "type": "number", "title": "Amount", "minimum": 0 } },
      "required": ["title", "amount"] } },
  "ok": { "kind": "approval", "message": "Approve it?", "addressee": { "kinds": ["person"] } }
}
```

| Kind | Answer |
| --- | --- |
| `questions` | an object matching `schema` (string, number, integer and boolean properties) |
| `approval` | `{ decision: "approve" \| "reject", comment? }` |
| `choice` | one of `options`; free text too with `other: true` |
| `files` | `{ files: [ref…] }`, limited by `maxFiles`, `maxSize`, `accept` |
| `edit-document` | `{ text }`, the new content of `document.path` |

Optional on every ask: `default`, `addressee` (`kinds`: person, agent, autopilot; `roles`), `deadline` with `onExpiry` (`expire` or `default`). Validator rule H1 checks them all.

**2. Open it and show context** from the handler:

```ts
export function Publish(ctx: StateContext) {
  ctx.form("ok", { message: `Publish "${ctx.variables.title}"?`,
                   display: { kind: "file", path: "summary.md", label: "The summary" } });
}
```

- `ctx.form(id, { message?, default?, display?, to? })` opens the declared ask (or returns the one this visit already opened). `to` hands the form to one person, such as "the engineer who acknowledged". Bind the earlier form's `answeredBy` to a declared variable in its trigger (`assign: { engineer: ack.answeredBy }`), then call `ctx.form("fix", { to: ctx.variables.engineer })`. Only that person may answer, and only while they hold the ask's role. If they have left it, nobody can answer, so give the ask a `deadline`. `answeredBy` is `"deadline"` when a deadline answered, and passing that as `to` fails the visit.
- `ctx.show(key, content)` shows read-only content; display blocks are `markdown`, `progress`, `file` and `citation`.
- `ctx.action(name, { label?, on? })` offers a button; triggers see it as `form:actions`.

**3. Read the answer** in the trigger from `form:<id>`: `status` (`open`, `answered`, `declined`, `expired`, `withdrawn`), `answer` (`{ action: "accept", value }` or `{ action: "decline", reason }`), `answeredBy`, `answeredAt`.

**4. How it reaches the screen.** `createStateViews({ surfaces: requestSurfaces })` serves one A2UI surface per request, with id `<instance>/<state>/<visit>/<key>`. The surface binds `/request`, `/draft/<prop>`, `/decline/reason` and `/answer`, with `submit` and `decline` actions. The explorer and debugger draw them with `@statewalker/fsm.process.view-shadcn` (React and shadcn-ui); a request is answered in the run's Requests panel.

**5. A custom layout** goes in `surfaces/<State>.json`, a hand-written A2UI surface that replaces the generated form (rule H2). Use it only when the generated form from the schema is not enough.

**Answering without a screen.** `fsm-process answer <run> <request> --set title=Taxi --set amount=12` (or `--decline "reason"`), or a scripted answer file `{ "answers": [ { "request": "details", "value": { … } } ] }` for tests and demos.

## 8. Turn the process into a configuration the core can launch

The core runs **bundles**, not source folders. `fsm-process build [library]` (or `buildLibrary` from code) validates the library and turns each process folder into one bundle; an invalid library produces none.

**What a bundle holds.**

| File | Content |
| --- | --- |
| `process.json` | the manifest, plus `hash`, `bundleFormat` and `spawns` as `{ ChildName: childHash }` |
| `process.fsm.json` | the chart |
| `prompts/*.md` | the agent prompts |
| `process.js` | all triggers, handlers, exits, cleanups and `lib/` code, bundled by esbuild into one ES module |

The `hash` names the definition and the whole closure of its children, so a run is pinned to exactly the code it started with.

**Procedure.**

1. `fsm-process validate processes` until it reports no errors (section 2).
2. `fsm-process build processes`. From code:

   ```ts
   import { buildLibrary } from "@statewalker/fsm.process";
   import { readLibrary, nodeBundler } from "@statewalker/fsm.process/node";
   const { valid, issues, bundles } = await buildLibrary(await readLibrary("processes"), { bundler: nodeBundler() });
   ```
3. **Publish** the bundles to a host: `host.publish(bundles)` stores each under `bundles/<hash>/` and points `index/processes/<name>.json` at the newest version. On the command line, `fsm-process build` publishes the bundles into the home and `fsm-process run --library <dir>` builds and publishes first; `fsm-process start` runs only a process that is already published.
4. **Change a process** by raising `version` in `process.json` and building again. Running runs stay on their old hash. To move one, add `migrations/<from>-<to>.json` (`{ "from": 1, "to": 2, "states": { "Fill": "Enter" } }`, with an optional `.ts` exporting `migrate`), then `api.dryRunMigration` and `api.migrate(actor, run, { to })`.

**Limits** in `process.json` bound a run: `limits: { spawnsPerState, instancesPerRun, concurrency, exitTimeout }` (each a positive integer; `exitTimeout` in ms). Set them for processes that spawn many children.

## 9. Launch the process

The same bundle runs unchanged on four hosts: the command line, a Node server, a browser tab and workerd (Cloudflare Durable Objects). Every run is persisted after each step, so it can be stopped, reloaded and continued on any of them.

**Command line (`fsm-process`, from `@statewalker/fsm.process`; from source `pnpm cli <cmd>`).**

```sh
fsm-process run Expense --library processes --forms              # run to the end, forms in the terminal
fsm-process run Expense --library processes --answers answers.json
fsm-process build processes                                      # validate, build and publish into the home
fsm-process start LeaveRequest --run r1 --param employee=ann    # start a published process and leave it running
fsm-process answer r1 <request> --set <field>=<value>          # or --decline "reason"
fsm-process inspect r1 --history                                 # state, open requests, history
```

Common options: `--home` (where runs are stored, default `./.fsm-process`), `--agent claude|codex|scripted|"<cmd template>"`, `--idle`, `--lease`.

The examples in fsm.process run the same way: `pnpm example Expense`, `pnpm example Expense --answers`, `pnpm example Summarize --agent claude`, `pnpm example Summarize --answers --fake claude` (a fake CLI, for tests).

**Node (`@statewalker/fsm.process/node`).**

```ts
const host = await createNodeHost({ home, actor: me, policy: singleUserPolicy(me),
  agents: (loader) => createAgents({ adapters: { claude: cliAdapter("claude") } }) });
await host.publish(bundles);
const run = await host.start("Expense", { parameters: {}, runId: "r1" });
// serve the explorer and debugger to browsers
await serveEngine({ host, app, port: 8080, webSockets: new WebSocketServer({ noServer: true }) });
```

A hosted run offers `settle()`, `openRequests()` and `answer(request, value)`. Lower down, `createEngine({ runStore, clock, loader, policy, agents })` with `engine.start({ process: hash, actor, parameters })`.

**Browser.** In a page Worker, `createBrowserEngineHost({ actor, bundles, extensions: [views.extension] })` runs the engine on OPFS with Web Locks; `serveViews(self, views, me, { files })` in the Worker and `connectViews(worker, runId)` in the page show its forms.

**workerd** (`@statewalker/fsm.process/durable-object`). `EngineObject` hosts a whole engine in one Durable Object (`new EngineObject(ctx, { actor, policy, loader: env.LOADER, actorOf, bundles })`); `RunObject` with `RunDirectory` gives one object per run. Run objects scale and isolate each run; the engine object is the second shape, for a single-tenant deployment and CellB.

**The explorer and debugger.** They run on statewalker-platform, as its processes application ([apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes), statewalker/statewalker-fsm#470). A page of your own finds its engine with `locateEngine(location.href)` in this order: `?engine=<ws URL>`, an `engine.json` served beside the page (`{ "format": 1, "connect": "connect" }`, which `serveEngine` serves), else its own Worker in the tab.

## 10. Checklist

Work through it once per process; each line points at the section that explains it.

- [ ] Every stage of the source is a state; composites have `["", "*", First]` (1)
- [ ] Every state has a `description` and a checkable `outcome` (1, 3)
- [ ] Every leaf declares its events, each naming one fact (1, 4)
- [ ] Inputs and outputs are declared; every working leaf has an output (1, 2)
- [ ] People's steps are `asks`; sub-processes are `spawns`; waits are timers (1, 7)
- [ ] `fsm-process validate` reports no errors and no warnings; review findings are read (2)
- [ ] Each parent's outcome is covered by its children; no child is out of scope (3)
- [ ] Every leaf has one trigger that reads only its `watch` keys (4)
- [ ] Handlers are idempotent and reach the world only through `ctx.job` (5)
- [ ] Agent states have a prompt, exact outputs and the least tool set (5, 6)
- [ ] Forms open from handlers; triggers read `form:<id>` (7)
- [ ] `fsm-process build` succeeds; bundles are published (8)
- [ ] The rules only a run checks hold: outputs change, relative paths, agent tools and parameters, results through shared data, `failed`/`childFailed`/declines routed, parameter fallbacks in code (2)
- [ ] A scripted run reaches every end, by a route no other path's run also matches: one answers file per end, loop and declined form (9)
- [ ] One path runs with a real agent, and what it wrote meets the outcomes (9)
- [ ] A real run is started, stopped and continued in the explorer or debugger (9)

**Worked example: Expense** (`packages/fsm.process/examples/processes/Expense/` in statewalker-fsm).

| Step | Expense |
| --- | --- |
| Stages | `Collect` (describe the expense), `Review` (approve or reject) |
| Goals | `Collect`: "Describe the expense." / "Described."; `Review`: "Review the expense." / "Decided." |
| Events | `collected`; `approve`, `reject`, `declined` |
| People | ask `details` (`questions`: title, amount) on Collect; ask `ok` (`approval`) on Review |
| Handlers | `Collect` opens `details`; `Review` opens `ok` |
| Triggers | `Collect` watches `form:details` and proposes `collected`, assigning `expense` |
| Run | `pnpm example Expense --answers` plays `examples/answers.json` to the end |
