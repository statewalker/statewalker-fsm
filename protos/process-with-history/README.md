# template-fsm

- Every stage is **one call to a pluggable executor**: the Claude CLI by default, any CLI agent
  through a command line, a TS tool, or a scripted stand-in.
- Every state **declares its inputs and outputs** (files, variables). The runtime checks the
  inputs, snapshots the outputs before the stage and diffs them after.
- A **trigger** per state reads the outputs and the diff (and what the agent returned) and returns
  the event that moves the process on. Agents' claims are never trusted; artifacts are.
- Everything else is a **layer**: logger, JSONL journal, live statechart, and who answers the
  human-input stages — a person at the terminal, or another agent in their place.

## Run it

Node ≥ 22.18 (TypeScript runs natively, no build step).

```sh
pnpm install
pnpm test                                   # 24 tests: every path through the machine
node src/cli.ts validate                    # fsm-validator's 25 rules + the runtime's rules
node src/cli.ts chart --out chart.html      # the statechart

# offline: scripted agents, unattended answers
node src/cli.ts run --workspace demo --seed examples/docset --agent scripted --input scripted

# live: Claude CLI runs each agent stage; you answer questions and review at the terminal
node src/cli.ts run --workspace demo --seed examples/docset

# live, unattended: another Claude agent answers the questions and reviews the package
node src/cli.ts run --workspace demo --seed examples/docset --model claude-sonnet-5-5 --input agent

# mixed: an agent settles format questions, a person approves
node src/cli.ts run --workspace demo --seed examples/docset --input questions=agent,review=terminal

# any other agent CLI ({promptFile} is replaced by the prompt's path; else the prompt goes to stdin)
node src/cli.ts run --workspace demo --seed examples/docset --agent "cmd:codex exec --full-auto -"
```

While it runs, open `demo/.process/chart.html`: the active state is highlighted, visited states
are marked, and the timeline lists every transition with the trigger's reason.

## The process

`process/template-build.fsm.json` is the whole process as data:

```
TemplateBuild
├─ CheckExisting        decision  a gated package in the home? → reuse : build
├─ CollectExamples      tool      list examples/*.md                       → $examples
├─ RequestExamples      input     ask for examples (person or agent)      → examples/*.md
├─ Build
│  ├─ Derive
│  │  ├─ DescribeExamples   agent  → .report/work/examples/*.json  (outline, kinds, phase signals)
│  │  ├─ InferStructure     agent  → .report/work/structure.json + derivation_notes.md (+ questions)
│  │  └─ ResolveAmbiguities input  → .report/work/answers.json
│  ├─ WritePackage
│  │  ├─ WriteTemplate      agent  → .report/template/template.json (+ desk_rules.md carried over)
│  │  ├─ WriteStyleGuide    agent  → style_guide.md (a checklist per section)
│  │  ├─ WriteContentSchema agent  → content_schema.md (keyed by the template's ids)
│  │  └─ RenderSkeleton     tool   → sample_skeleton.md
│  └─ Gate
│     ├─ RunGate            tool   → anchors.json (three attempts)
│     └─ RepairPackage      agent  → fixes what the gate reported
├─ Review               input     → .report/work/review.json (approve | revise, ≤ 2 revisions)
├─ Handover             tool      → .report/handover.md
└─ Failed               tool      → .report/failure.md
```

A state looks like this (abridged):

```json
{
  "key": "WriteStyleGuide",
  "description": "Write the style guide: …one must-include checklist per section…",
  "stage": { "kind": "agent", "prompt": "write-style-guide.md" },
  "trigger": "writeStyleGuide",
  "inputs":  { "files": [{ "path": ".report/template/template.json", "required": true }], "variables": [] },
  "outputs": { "files": [{ "path": ".report/template/style_guide.md", "required": true }], "variables": [] },
  "events": {
    "styleGuideWritten": "Every section of template.json has its checklist heading.",
    "styleGuideIncomplete": "A checklist is missing; the stage runs once more.",
    "failed": "Checklists are still missing after the retry."
  }
}
```

`stage.kind` selects the executor: `agent` (an agent CLI, prompt built from the state's
description, inputs, outputs and `prompts/<file>`), `tool` (a registered TS function), `input`
(an input kind turns the stage into a request, a provider answers it, the kind writes the answer
as the declared outputs), `decision` (no work: the trigger decides from what exists).

`validate` runs fsm-validator (0 errors, 0 warnings, 58 items for human review) and the runtime's
rules: every leaf has a stage and a trigger (P2, P5), the tool / input kind / prompt exists (P3),
every working stage declares an output (P4), the trigger emits exactly the declared events (P6),
no path leaves the workspace (P7).

## What a run leaves behind

```
<workspace>/
├─ examples/*.md, desk_rules.md            the docset (inputs)
├─ .report/work/                           intermediate artifacts (descriptions, structure, answers, review)
├─ .report/template/                       the package: template.json, style_guide.md, content_schema.md,
│                                          derivation_notes.md, desk_rules.md, sample_skeleton.md, anchors.json
├─ .report/handover.md | failure.md
└─ .process/
   ├─ vars.json                            process variables (run state)
   ├─ journal.jsonl                        every bus event
   ├─ chart.html                           live statechart
   └─ stages/NNN-<State>/                  request.json, prompt.md, output.txt, raw.json,
                                           input-request.json, input-response.json,
                                           result.json, changes.json, event.json
```

## Extending it

```ts
import { runTemplateBuild, agentCliLayer, ClaudeCli, agentAsHumanLayer, consoleLoggerLayer,
         ChartLayer, inputProviderLayer, TerminalInputProvider, type Layer } from "./src/index.ts";

const slackApproval: Layer = {           // a layer: subscribe to the bus, register things
  name: "notify",
  setup(rt) {
    rt.on("input:request", ({ request }) => notify(`${request.state} needs input`));
    rt.on("process:end", ({ status }) => notify(`template build ${status}`));
  },
};

await runTemplateBuild({
  workspace: "demo",
  layers: [
    agentCliLayer(new ClaudeCli({ model: "claude-sonnet-5-5" })),       // agent stages
    inputProviderLayer(new TerminalInputProvider()),                    // a person by default…
    agentAsHumanLayer(new ClaudeCli({ allowedTools: ["Read"] }), ["questions"]), // …an agent for questions
    consoleLoggerLayer(), new ChartLayer(), slackApproval,
  ],
});
```

A layer can also `registerExecutor(kindOrName, …)` (a stage may name its executor in
`stage.executor`), `registerTool`, `registerTrigger` (override a trigger), `registerInputKind`,
`registerInputProvider` (later layers are asked first; `accepts(request)` picks by kind or state).

## Source map

## A live run
The agent answering for the analyst left out A11y (only one example prints it); the reviewing agent
approved; the gate passed on the first attempt. See `console.log`, `chart.html` and `.report/`.
