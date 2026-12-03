# Plan: agent processes as hierarchical state machines

## Goal
- Every stage is a call to a pluggable agent CLI (Claude CLI by default) or to code.
- Every stage produces observable artifacts.
- A trigger per state turns what changed into the event that moves the process on.
- Extra behaviour plugs in as layers: logger, journal, chart, UI. Any stage that needs a person can
  be answered by another agent instead.

## Phase 1 — template generation (done)

`product-report-template-builder` as one process, with its runner, triggers and layers in `src/`.
Live run: 6 agent stages and 2 answers by an agent, $0.77.

## Phase 2 — separate the engine; add metrics analysis (done)

**Requirement:** the execution code is completely separate from any specific process. Each
process defines:
- its HFSM chart (validated);
- its triggers: functions in their own folder that read the context and yield events through async
  generators, with no framework dependency;
- optional handlers in layers: called on state entry with the same context, optionally returning an
  exit function;
- prompts for its agent states, run automatically through the agent CLI.

**Decisions**
- `contract/context.ts` is the only shared surface, and it is types only. A process imports it with
  `import type`, so process code runs with no engine in scope. P6 enforces this, and a test checks it.
- The engine loads a folder by convention. Triggers and handlers are matched by name: the
  `trigger` field or the key with a lower-case initial; handler exports named after state keys,
  or `all`. Layer order follows the folder names.
- Agent states are the states that have a prompt. With `--agent scripted`, the process's
  `scripted/` folder replaces the agent layer, so every path can be tested offline with injected
  faults.
- The engine runs each composite as a long-lived generator and puts its exit in a cleanup, so the
  exit and `process:end` fire only when the state is really left. A trigger that yields nothing
  fails its state with a reason.
- Input requests use generic kinds (`questions`, `approval`, `files`) with a `role` and `files` to
  brief an agent that stands in for the person.

**metrics-analysis**
- Intake builds the template from the house workbook. The trigger rejects any template that
  carries the example's values.
- FillTabs loops one worker per tab. Each value carries `{file, quote}`, or `null` with what was
  searched. Questions go to the analyst.
- Compute evaluates the formulas with a safe parser.
- Audit runs a deterministic quote check, then an auditor agent rules on the exceptions.
- Refine runs once.
- Handover names every finding left, every value absent from the documents, and every tab passed
  over.

**Tasks**
- [x] Contract, engine (loader, runtime, validator P1–P6, agent layer, providers, layers, CLI)
- [x] template-build migrated into `processes/template-build`
- [x] metrics-analysis: chart, triggers, handlers (tools, inputs, bookkeeping), prompts, scripted
      stand-ins, sample docset
- [x] Tests: the engine on an inline process (layer order, exit functions, a waiting trigger,
      P1–P6), every path of both processes, units (expressions, provenance, template derivation)

## Follow-ups (not done)

- Resume a stopped run from `.process/`. Triggers only observe, so the current leaf can be
  re-entered; a rerun already reuses a valid template and valid tab parts.
- Fan out FillTab across tabs in parallel (an orthogonal region per tab, or a parallel handler).
- The next stage of the pipeline (report from template and table) as a third process.
