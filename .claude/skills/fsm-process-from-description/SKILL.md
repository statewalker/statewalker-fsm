---
name: fsm-process-from-description
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm-process.core process library, validated, built and run on every path. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into a process.
---

# From a process description to a running FSM process

You turn a **source** (any written process) into a **process library**: one folder per process, each with a chart, triggers, handlers, prompts and scripted stand-ins, that validates, builds and runs to every end the source names. The engine's full method is `packages/fsm-process.core/docs/from-description-to-run/README.md`; complete working processes are in `packages/fsm-process.core/examples/processes/` (Expense: forms; Summarize: an agent and a send-back loop; TeamPoll: children per item; Trip: two different children at once).

Work in a **work folder** you are given (default `./fsm-work`):

```
<work>/MAPPING.md            source → chart (step 1), kept current
<work>/processes/<Name>/     the library: one folder per process, children are siblings
<work>/paths/<path>.json     one answers file per path: { "process", "expect", "params"?, "answers" }
<work>/RESULT.md             what ran (step 6)
```

Two commands do all the checking (`<skill>` is this skill's folder):

```sh
FSM="node <repo>/packages/fsm-process.core/scripts/cli.mjs"
$FSM validate <work>/processes        # the chart and code rules
<skill>/scripts/check.sh <work>       # validate, build, then run every path one at a time: PASS / FAIL per path
```

Run one CLI command at a time: each one bundles the CLI into one shared file. For a path that fails, `$FSM inspect <run> --home <work>/.home/<path> --history` shows every step and the check that failed (the run id is in `logs/check/<path>.txt`).

## The engine rules the validator does not catch

Each of these passes `validate` and fails the run. Read them before writing any chart.

1. **Required outputs change on every visit.** When a leaf ends, each declared output not marked `"required": false` must hold a different value than when the visit started; assigning the same value again counts as unchanged (`declared outputs did not change`). Mark `"required": false` every output that some exit does not write, and every output of a state that can be visited again (a loop, a retry). An agent must still return every required output (`the agent left outputs missing`).
2. **File paths have no leading `/`**, in the chart, in `ctx.files`, in form `display`. Only trigger watch keys carry one: `file:/draft.md`.
3. **An agent works in an empty folder** holding only the instance's files. Anything outside the run (a repository, a directory, a URL) is a start parameter or an input variable that the prompt names, and the tools it needs (`Bash`, `Read`, `Write`) are in `agent.tools`.
4. **A child gives its parent only how it ended.** Results come back through the run's shared data; see the fan-out pattern.
5. **A failed child fails its parent** unless the parent leaf routes `childFailed`, which arrives before any join sees the failed child; a failed agent (or a stand-in that throws) sends `failed`. Route both wherever the source, or common sense, says what happens next.
6. **Parameter defaults are not applied.** A parameter not given is `undefined`: the code that reads it holds the source's value as its fallback.

## Steps

1. **Map the source.** Read it once, whole. Write `MAPPING.md`: one row per stage (the source's words, quoted; the state; its kind: a person's step, a decision, agent work, code, a wait, per-item work, a parallel group). Then list every end and every loop (an ask repeated until the answer is usable is a loop; a declined form is an end), and every outside resource the source assumes (a repository, an issue tracker, files it refers to). Done when every sentence that asks for work, a decision or a wait has a row; rows the engine needs that the source does not name (a router, a join, a publish step) are marked `(engine)` with the sentence they serve.
2. **Draw the chart.** Write `process.json` and `process.fsm.json` per process: format in [reference/chart.md](reference/chart.md), shapes in [reference/patterns.md](reference/patterns.md). Every state gets a `description` (an imperative) and an `outcome` (a checkable fact); every leaf lists its events, each naming one fact. Outside resources become parameters; outside actions (posting a comment, calling an API) become agent work or outputs, never silently dropped. Done when `$FSM validate` reports only P1 errors (no trigger yet).
3. **Check the goals.** In a `Goals` section of `MAPPING.md`, one bullet per fact of each composite's outcome, naming the child that produces it. Done when every fact has a child and every child serves a fact.
4. **Write the code.** One trigger per leaf, handlers for code and people's steps, a prompt and a scripted stand-in for each agent state: [reference/code.md](reference/code.md). Done when `$FSM validate` reports `valid:` with no warnings.
5. **Run every path.** One answers file per end and per loop of `MAPPING.md`, plus one that repeats each loop with unchanged data, each with the `route` it must take: [reference/testing.md](reference/testing.md). Done when `check.sh <work>` prints PASS for every path.
6. **Report.** Write `RESULT.md`: the `check.sh` output, the number of validate and check runs it took, every outside resource and how a run gets it, and every place the source was ambiguous with what you decided.

When a step fails, fix the earliest artefact that is wrong (the mapping, then the chart, then the code) and rerun from that step.
