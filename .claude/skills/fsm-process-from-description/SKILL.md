---
name: fsm-process-from-description
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm-process.core process library, validated, built and run on every path. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into a process.
---

# From a process description to a running FSM process

You turn a **source** (any written process) into a **process library**: one folder per process, each with a chart, triggers, handlers, prompts and scripted stand-ins, that validates, builds and runs to every end the source names. The method behind each step, with the engine's full rules, is `packages/fsm-process.core/docs/from-description-to-run/README.md`; reach for it only when a reference file below does not answer.

Work in a **work folder** you are given (default `./fsm-work`), laid out as:

```
<work>/MAPPING.md            source → chart, written in step 1, kept current
<work>/processes/<Name>/     the library (one folder per process; children are siblings)
<work>/paths/<path>.json     one scripted answers file per path through the process
<work>/RESULT.md             what ran, written in step 6
```

The CLI, from the statewalker-fsm checkout (keep `--home` outside `processes/`, or it is read as a process):

```sh
FSM="node <repo>/packages/fsm-process.core/scripts/cli.mjs"
$FSM validate <work>/processes
$FSM run <Name> --library <work>/processes --answers <work>/paths/<path>.json --home <work>/.home/<path>
$FSM inspect <run> --home <work>/.home/<path> --history
```

## Steps

1. **Map the source.** Read it once, whole. Write `MAPPING.md`: a table with one row per stage of the source (its words, quoted), the state that holds it, and its kind (a person's step, a decision, agent work, code, a wait, a sub-process per item, a parallel group). Then list every **end** the source names (approved, rejected, abandoned, timed out…) and every loop (sent back, retried). Done when every sentence of the source that asks for work, a decision or a wait has a row, and nothing in the table is absent from the source.
2. **Draw the chart.** Write `process.json` and `process.fsm.json` per process from the table, using the patterns in [reference/patterns.md](reference/patterns.md) and the format in [reference/chart.md](reference/chart.md). Every state gets a `description` (an imperative) and an `outcome` (a checkable fact); every leaf lists its events, each naming one fact. A stage done once per item, or several stages done at the same time, is a child process spawned by its parent. Done when `$FSM validate` reports no errors and no warnings (code is not written yet, so expect only P1 "no trigger" errors).
3. **Check the goals.** For each composite state, write under it in `MAPPING.md` which child produces each fact of its outcome and which outcome each child serves. Fix the chart where a fact has no producer or a child serves nothing. Done when every fact and every child is matched.
4. **Write the code.** One trigger per leaf, handlers for code and people's steps, a prompt and a scripted stand-in for each agent state: [reference/code.md](reference/code.md). Done when `$FSM validate` reports `valid:` for every process.
5. **Run every path.** Write one answers file per end and per loop of `MAPPING.md` ([reference/testing.md](reference/testing.md)) and run each. Done when each run prints `ended (<the event that path expects>)`, and a run of the parallel paths shows every child completed in `inspect`.
6. **Report.** Write `RESULT.md`: per path, the command, the expected and the actual end; the number of validate and run attempts it took; and every place the source was ambiguous and what you decided.

When a step fails, fix the earliest artefact that is wrong (the mapping, then the chart, then the code), and rerun from that step.
