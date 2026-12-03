# Plan: the template-generation stage as a hierarchical state machine

## Goal

1. every stage is a call to a pluggable executor (Claude CLI by default; any CLI agent, a TS tool,
   or a scripted stand-in for tests);
2. every stage declares its **inputs** and **outputs** (files, variables) in the state config, and
   produces observable artifacts;
3. a TS **trigger** per state observes those declared outputs (file changes, variables, the agent's
   returned data) and returns the event that moves the process on;
4. extra behaviour plugs in as **layers**: logger, event journal, live statechart, and the
   providers that answer human-input stages — which another agent can replace.

Scope: a small process that is fully working end to end, offline (scripted executors) and live
(Claude CLI). Out of scope: Word/PDF parsing, the real `productreport` renderer and gate; examples are
Markdown reports, the skeleton is Markdown, and the gate is a TS check of the package.

## The process (from SKILL.md "Workflow", steps 1–9)

```
TemplateBuild
├─ CheckExisting      decision  gated package in the home? → reuse, else build        (step 1)
├─ CollectExamples    tool      list examples/                                       (step 1)
├─ RequestExamples    input     ask for examples (human or agent)                    (step 1)
├─ Build (composite)
│  ├─ DescribeExamples   agent  per example: outline, layout, voice → work/examples/*.json
│  ├─ InferStructure     agent  sections + phase, info boxes, questions → work/structure.json (2)
│  ├─ ResolveAmbiguities input  answer the questions → work/answers.json            ([JUDGEMENT])
│  ├─ WriteTemplate      agent  template/template.json                              (step 3)
│  ├─ WriteStyleGuide    agent  template/style_guide.md with per-section checklists (step 4)
│  ├─ WriteContentSchema agent  template/content_schema.md                          (step 5)
│  ├─ RenderSkeleton     tool   template/sample_skeleton.md                         (step 7)
│  └─ Gate (composite)                                                               (step 8)
│     ├─ RunGate         tool   template/anchors.json; three attempts
│     └─ RepairPackage   agent  fix what the gate reported
├─ Review             input     approve or ask for a revision (human or agent)      (step 9)
├─ Handover           tool      .report/handover.md                                 (step 9)
└─ Failed             tool      .report/failure.md
```

## Design decisions

- **The process is data.** `process/template-build.fsm.json` holds keys, transitions, `events`,
  `description`, `outcome` (read by the validator) plus our own fields: `stage`
  (`{kind, executor?, tool?, prompt?}`), `inputs` and `outputs`
  (`{files: [{path, required, description}], variables: [...]}`), `trigger` (name).
- **One trigger per leaf**, registered with the events it may emit; `validate` checks that the
  emitted events are exactly the state's declared `events`, that every leaf has a stage and a
  trigger, and runs the 25 fsm-validator rules.
- **Observation, not trust.** Before a stage the runtime snapshots the declared outputs (hash of
  every file matching each glob, variable values); after it, it diffs them. The trigger receives the
  diff, the workspace, the variables, the executor's returned data and the visit count.
- **Executors by stage kind**: `agent`, `tool`, `input`, `decision`. Layers may replace any of them.
- **Layers** subscribe to a typed event bus (`process:start`, `state:enter`, `stage:start`,
  `stage:end`, `transition`, `process:end`, …) and may register executors, input providers, tools,
  triggers.
- **Every stage leaves a record** in `.process/stages/<seq>-<State>/`: request, prompt, raw output,
  result, diff, event.
- **Bounded loops**: the gate stops after three attempts (as the skill says); a stage whose output
  is invalid retries once, then fails; ambiguity rounds are capped.

## Tasks

- [x] T1 Repository, dependencies, engine experiments (self-loop re-entry, event-specific initial
      child, root exit on final)
- [x] T2 Process config + validator run with zero errors and warnings
- [x] T3 Runtime: workspace, snapshot/diff, stage records, runner on `startProcess`
- [x] T4 Triggers for every state
- [x] T5 Executors: Claude CLI (and generic CLI), tool registry, input providers, scripted agent
- [x] T6 Layers: console logger, JSONL journal, live statechart (fsm-charts), agent-as-human
- [x] T7 CLI: `validate`, `chart`, `run`
- [x] T8 Tests: config, triggers, every path (happy, reuse, missing examples, ambiguity loop, gate
      repair, gate exhausted, revision, failure)
- [ ] T9 Live run with the Claude CLI on the sample docset
- [ ] T10 Follow-ups (below)

## Follow-ups (not done)

- Resume a stopped run from `.process/` (dump/restore + re-entering the current leaf: since triggers
  are observational, a stage whose outputs already satisfy its trigger could be skipped).
- The quantitative sub-process (`product-report-metrics-template-builder`) on the same runtime.
