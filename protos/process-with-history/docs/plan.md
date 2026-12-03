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

## Phase 3 — dumps, restores, alternatives, migrations (done)

**Requirement:**
- commit, at the end of each step, all modified files, the process dump and the logs;
- reference the git hash of the process definition (kept in a separate history, or embedded);
- restore any step and re-run it with alternatives: changed inputs, or a changed process, with a
  migration of the state stack from the old process to the new one, possibly LLM-assisted, like
  DB migrations.

**Decisions** (details in `docs/dumps.md`):
- The workspace is a git repository, one commit per step, with trailers.
- The definition is referenced by content hash plus git commit and tree, and embedded only when
  git cannot bring it back.
- Resume = enter the chart along the dumped stack and re-yield the dumped event, so the current
  chart decides what follows.
- Alternatives are branches.
- Migrations are versioned scripts in the process folder, with an automatic remap for moved
  states and an agent that writes a migration for review.

**Tasks**
- [x] Runtime: `step:end`, `dump()`, resume from a dump (`after` / `enter` points)
- [x] Definition reference (hash, git), the git store, the git-dump layer, `.process/run.log`
- [x] `resumeProcess`: branch at a step, commit edits, migrate, run; CLI `history`, `restore`, `resume`
- [x] Migrations: scripted (`from` version or hash), automatic remap, check, agent-written
- [x] Tests: commits and trailers, self-sufficient embedded definition, continue / redo / edited
      inputs / changed answers / redo from the start, compatible change, rename with a migration,
      agent-written migration, migration rules

## Follow-ups (not done)

- A definitions store for long-lived hosts: check out each definition commit to its own path
  (modules are cached by path), and fetch a dump's definition by its `Definition-Tree`.
- Restore at a step that was interrupted midway: today the partial output is committed as an
  edit; an option could discard it.
- A tool to compare two branches of a run (which steps, artifacts and values differ).
- Fan out FillTab across tabs in parallel (an orthogonal region per tab, or a parallel handler).
- The next stage of the pipeline (report from template and table) as a third process.
