# process-fsm

Agent processes as hierarchical state machines on
[`@statewalker/fsm`](https://www.npmjs.com/package/@statewalker/fsm), validated by
[`@statewalker/fsm-validator`](https://www.npmjs.com/package/@statewalker/fsm-validator) and drawn
by [`@statewalker/fsm-charts`](https://www.npmjs.com/package/@statewalker/fsm-charts).
 The repository holds a **generic engine** and **process folders**. The engine knows no process. A
process folder knows no engine: it imports only its own files, `node:` builtins and the contract's
types.

- `processes/template-build` derives the house report template from example reports
  (`product-report-template-builder`).
- `processes/metrics-analysis` fills the house metrics-analysis workbook from the product's
  documents. Every value is tied to the file and quote it came from, audited, and refined once
  (the metrics template builder and the data-extraction stage).

## Run it

Node ≥ 22.18 (TypeScript runs natively, no build step).

```sh
# at the repository root: pnpm install && pnpm --filter "./packages/*" build
pnpm test          # 56 tests: the engine on an inline process, every path of both processes, dumps and migrations
pnpm validate      # both processes: fsm-validator's 25 rules + the engine's P1–P6
pnpm demo:metrics  # offline: scripted stand-ins for the agents, unattended answers

P=processes/metrics-analysis
node engine/cli.ts chart $P --out chart.html

# live: the Claude CLI runs every state that has a prompt; you answer the analyst's questions
node engine/cli.ts run $P --workspace demo --seed $P/examples/docset

# live, unattended: another Claude agent answers in the analyst's place
node engine/cli.ts run $P --workspace demo --seed $P/examples/docset --model <model> --input agent

# mixed: an agent answers questions, a person approves (template-build's review)
node engine/cli.ts run processes/template-build --workspace demo2 \
  --seed processes/template-build/examples/docset --input questions=agent,approval=terminal

# any other agent CLI ({promptFile} is replaced by the prompt's path; else the prompt goes to stdin)
node engine/cli.ts run $P --workspace demo --seed $P/examples/docset --agent "cmd:codex exec --full-auto -"
```

While a run is going, open `<workspace>/.process/chart.html`. It highlights the active state,
marks the visited ones, and has a timeline listing each transition with the trigger's reason.

## Dumps, restores and alternatives

Every step is a git commit in the workspace. A commit holds:
- the data the step changed;
- `.process/state.json`, the run's dump;
- the stage record, the journal and the log;
- the definition's reference (content hash, plus git commit and tree), embedded in full when its
  repository can't bring it back.

Any commit can be restored and run on, on a new branch: with edited inputs, other variables,
another answerer or agent, or a changed process. A changed process migrates the dump with
versioned migration scripts (`migrations/*.ts`), an automatic remap, or a migration an agent
writes. Details and the decisions behind them: [`docs/dumps.md`](docs/dumps.md).

```sh
node engine/cli.ts history <ws>                                  # the steps, by commit
node engine/cli.ts resume $P --workspace <ws> --redo 8 --input questions=agent   # step 8 again, answered by an agent
node engine/cli.ts restore <ws> --step 3 --branch alt/addendum                   # check out, then edit inputs…
node engine/cli.ts resume $P --workspace <ws>                                    # …and run on
node engine/cli.ts resume path/to/v2 --workspace <ws> --after 13 --migrate agent # on a changed process
```

## Layout

```
contract/context.ts    the only thing a process may import (types only): ProcessContext, Trigger,
                       StateHandler, InputRequest, Files, Changes, StageResult …
engine/                generic: loader, runtime, validator, CLI, agent layer, input providers,
                       layers (logger, journal, chart)
processes/<name>/      one folder per process (below)
test/                  engine.test.ts (an inline process), one file per process, units
```

## A process folder

```
processes/<name>/
├─ process.fsm.json        the HFSM chart, with inputs / outputs / events per state (validated)
├─ triggers/*.ts           export async function* <triggerName>(ctx) — yields events
├─ handlers/<layer>/*.ts   export function <StateKey>(ctx) — optional work; may return an exit function
├─ prompts/<StateKey>.md   instructions for an agent state (+ _system.md); run automatically
├─ scripted/*.ts           optional offline stand-ins for the agent states (same shape as a layer)
├─ lib/                    the process's own shared code
└─ examples/               a docset to seed a workspace with, and the output of a live run
```

**The chart** is plain data: `key`, `transitions`, `states`, and per state `description`,
`outcome`, `events` (each event a state may yield, with its meaning) and the engine's fields:

```json
{
  "key": "FillTab",
  "description": "Fill the tab named by currentTab: every input it owns, each with the file and the exact quote…",
  "inputs": {
    "files": [{ "path": "documents/*", "required": true, "description": "The product's documents." }],
    "variables": [{ "name": "currentTab", "required": true, "description": "The tab to fill." }]
  },
  "outputs": { "files": [{ "path": ".qa/tabs/*.json", "required": true, "description": "{tab, scalars?, rows?, questions}" }], "variables": [] },
  "events": {
    "tabWritten": "The part is valid and no question is open.",
    "questionsRaised": "The part asks questions the analyst has not answered.",
    "tabIncomplete": "The part is missing or malformed; the stage runs again (three attempts in all).",
    "tabPassedOver": "Still invalid after three attempts: the tab is merged blank and named."
  }
}
```

A leaf's trigger is named by its `trigger` field, or by its key with a lower-case initial
(`FillTab` → `fillTab`). A state can set `agent: {model, allowedTools}` to call its agent with
other options.

**Triggers** take the context and yield events, as plain strings or `{event, reason}`. They have no
dependency on the framework, and because they are async generators they can wait (poll a file,
await a message) before yielding:

```ts
import type { ProcessContext } from "../../../contract/context.ts";

export async function* fillTab(ctx: ProcessContext) {
  const problems = validatePart(template, tab, readPart(ctx.files, tab));
  if (problems.length) yield retryOr(ctx, "tabIncomplete", "tabPassedOver", problems.join("; "), 3);
  else if (openQuestions([part], readAnswers(ctx.files)).length) yield "questionsRaised";
  else yield "tabWritten";
}
```

The context gives a trigger `state` (its config: inputs, outputs, events), `event` (what entered
it), `attempt` (consecutive re-entries), `visits` and `visitsOf(key)`, `vars` (run variables),
`files` (the workspace), `changes` (what the handlers changed among the declared outputs), `result`
(what the state's handlers or agent returned) and `previousReason`.

**Handlers** take the same context and do the state's work on entry. A handler may return a
function, which runs when the state is left. A layer is a folder under `handlers/`, and layers
run in folder-name order (a numeric prefix like `1-log` sets the order). A file's exports named
after a state key (or `all`, for every state) are its handlers.

**Prompts** turn a state into an agent state. The engine's agent layer builds the prompt from the
state's description, outcome, declared inputs (with whether each exists and each variable's
value), declared outputs, the previous rejection reason on a retry, and `prompts/<State>.md`. It
then calls the agent CLI in the workspace and records the prompt and the reply. Variables the
agent returns are kept only when the state declares them as outputs. The agent's claims decide
nothing: the trigger checks the files.

## How the engine runs a leaf

1. Write the stage record `.process/stages/NNN-<State>/request.json` and emit `state:enter`.
2. Check the required inputs; a missing one fails the state.
3. Snapshot the declared outputs (hash + mtime of each file matching each glob, variable values).
4. Run every layer's handler for the state, in order: the process's layers, then the agent layer
   (or the scripted stand-ins), then the run's extra layers. Collect their exit functions.
5. Diff the outputs into `ctx.changes`; write `result.json` and `changes.json`.
6. Run the trigger. It must yield a declared event: an undeclared event, a throw, or a trigger
   that ends without yielding all become `failed`, with the reason. The event goes in `event.json`.
7. Dispatch the event. When the state is left, its exit functions run in reverse order.

`["*", "failed", ""]` in every composite and `["*", "failed", "Failed"]` at the root carry a
failure to the root's `Failed` state.

## Layers around a run

Everything that is not the process is a layer: `{name, handlers?, setup?(rt)}`. `setup` can
subscribe to the event bus (`process:start`, `state:enter`, `stage:end`, `input:request`,
`input:response`, `transition`, `log`, `process:end`), register input providers, or replace a
trigger. The engine ships a console logger, a JSONL journal and the live statechart.

States that need a person call `ctx.ask({kind: "questions" | "approval" | "files", prompt,
payload, files?, role?})`. Whoever answers is the run's choice: `TerminalInputProvider`,
`AgentInputProvider` (another agent answers in the person's place, briefed with `role` and
`files`), or `ScriptedInputProvider`. A provider can answer by kind, by state, or both; providers
registered later are asked first.

```ts
import { runProcess, ClaudeCli, inputProviderLayer, TerminalInputProvider, agentAsHumanLayer,
         consoleLoggerLayer, ChartLayer, type Layer } from "./engine/index.ts";

const notify: Layer = {
  name: "notify",
  setup(rt) {
    rt.on("input:request", ({ state }) => post(`${state} needs input`));
    rt.on("process:end", ({ status }) => post(`metrics analysis ${status}`));
  },
};

await runProcess({
  process: "processes/metrics-analysis",
  workspace: "demo",
  agent: new ClaudeCli({ model: "<model>" }),       // or "scripted", or "none"
  observers: [consoleLoggerLayer()],
  layers: [
    inputProviderLayer(new TerminalInputProvider()),                              // a person…
    agentAsHumanLayer(new ClaudeCli({ allowedTools: ["Read", "Glob", "Grep"] }), ["questions"]), // …or an agent
    new ChartLayer(), notify,
  ],
});
```

## Validation

`engine/cli.ts validate <dir>` runs the 25 fsm-validator rules on the chart (`--verbose` lists the
items for human review), then the engine's rules for how the folder binds to it:

| Rule | Checks |
|---|---|
| P1 | every leaf has a trigger |
| P2 | a trigger yields only the events its state declares (a static scan of `yield "x"`, `{event: "x"}` and helpers called as `fn(ctx, "a", "b", …)`); a declared event no trigger yields is a warning |
| P3 | every handler export, prompt and scripted export names a state |
| P4 | a state with a handler or a prompt declares an output for its trigger to observe |
| P5 | declared paths stay inside the workspace |
| P6 | process code imports only relative files, `node:` builtins and `import type` from `contract/` |

Both processes pass with 0 errors, 0 warnings, and no engine findings.

## The processes

### metrics-analysis

```
MetricsAnalysis
├─ Intake
│  ├─ CheckTemplate     trigger only: reuse .qa/template/template.json | build it | no stage
│  ├─ BuildTemplate     agent   the house workbook (.qa/examples/*.md) → template.json, no residue
│  ├─ CheckCollection   tool    list documents/                                    → $documents
│  └─ RequestDocuments  input   files (a person, or another layer)                → documents/*
├─ FillTabs
│  ├─ NextTab           tool    the next tab with no valid part                    → $currentTab
│  ├─ FillTab           agent   one tab: values with {file, quote}, or null + searched; questions
│  └─ AskAnalyst        input   questions (a person, or another agent)            → .qa/answers.json
├─ Compute              tool    merge parts, evaluate formulas and summary → data.json, table.md, fill.json
├─ Audit
│  ├─ CheckProvenance   tool    each quote is in its file and prints its value   → provenance.json
│  └─ RuleFindings      agent   the auditor rules on every exception             → audit.results.json
├─ Refine               agent   one pass: correct the parts from the findings (+ bookkeeping: $refined)
├─ Handover             tool    .qa/handover.md: table, audit, unresolved, absent, passed over
└─ Failed               tool    .qa/failure.md
```

The template gives each tab its inputs (scalars, or a table's columns) and formula columns.
Summary metrics are formulas over a table tab: `(shipped + backlog) / planned`,
`sum(shipped + backlog) / sum(planned)`. They are evaluated by a small parser in `lib/expr.ts`
(numbers, keys, `+ - * /`, parentheses, `sum avg min max`; no `eval`).

Loops are bounded:
- BuildTemplate is tried twice.
- A tab gets three attempts, and is then passed over and named in the hand-over.
- The analyst is asked at most three rounds.
- The auditor gets three attempts at a complete set of rulings.
- Refine runs once: findings that remain after it are handed over by name.

The sample docset (`examples/docset`) is fictional. It has a house workbook, a Spec, a
release-history CSV, and a quarterly report whose later Backlog for Product III conflicts with the CSV, so
the run raises a question for the analyst. The Spec states no Team pledge, so the auditor rules
it absent.

### template-build

```
TemplateBuild
├─ CheckExisting · CollectExamples · RequestExamples
├─ Build
│  ├─ Derive        DescribeExamples (agent) · InferStructure (agent) · ResolveAmbiguities (input)
│  ├─ WritePackage  WriteTemplate · WriteStyleGuide · WriteContentSchema (agents) · RenderSkeleton (tool)
│  └─ Gate          RunGate (tool, three attempts) · RepairPackage (agent)
├─ Review (input: approval, ≤ 2 revisions) · Handover · Failed
```

## What a run leaves behind

```
<workspace>/               a git repository: one commit per step (docs/dumps.md)
├─ … the process's own artifacts (.qa/ or .report/)
└─ .process/
   ├─ state.json            the dump: definition, step, resume point, counters, variables
   ├─ chart.json            the chart this run used
   ├─ definition/           a copy of the definition, when it is not clean in git
   ├─ vars.json             run variables
   ├─ journal.jsonl         every bus event
   ├─ run.log               the console log
   ├─ chart.html            the live statechart
   └─ stages/NNN-<State>/   request.json, prompt.md, output.txt, raw.json, input-request.json,
                            input-response.json, result.json, changes.json, event.json
```

## Live runs
 Both runs used `--agent claude --input agent`, so another Claude agent answered in place of the
person.

- **metrics-analysis** took the same 14 transitions as the offline run, in under 2 minutes, for
  $0.55 across the 5 agent-state calls (the analyst agent's answer is not counted). The analyst
  agent took the later Backlog (389.7, from the Q2 report), and every value but one matched its
  quote. The auditor ruled the Team pledge absent from the documents. `stages/` keeps the FillTab prompt, the analyst's question and answer, and the
  auditor's prompt.
- **template-build** ran 6 agent states and 2 answers by an agent, in about 3 minutes, for $0.77.
  The gate passed on the first attempt.
- Version 2 renamed the state and its event. `resume --after 13 --migrate agent` had Claude write
  the migration in one call, and the run went on along v2 on its own branch.

## Writing a new process

1. Draw the chart in `process.fsm.json`. Give every leaf its `events`, `inputs` and `outputs`, and
   add `["*", "failed", ""]` to every composite. Iterate with `engine/cli.ts validate` until it is
   clean.
2. Write a trigger per leaf in `triggers/`. It decides only from `ctx.files`, `ctx.vars`,
   `ctx.changes` and `ctx.result`.
3. Give each agent state a `prompts/<State>.md`. Give each deterministic state a handler in
   `handlers/<layer>/`, and each state that needs a person a handler that calls `ctx.ask`.
4. Optionally, add `scripted/` stand-ins with injectable faults, and test every path offline
   through `runProcess({agent: "scripted"})` (see `test/metrics-analysis.test.ts`).
