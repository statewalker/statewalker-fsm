---
name: fsm-process-from-description
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm.process process library, validated, built and run on every path. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into a process.
---

# From a process description to a running FSM process

You turn a **source** (any written process) into a **process library**: one folder per process, each with a chart, triggers, handlers, prompts and scripted stand-ins, that validates, builds and runs to every end the source names. The engine's full method is `packages/fsm.process/docs/from-description-to-run/README.md`; complete working processes are in `packages/fsm.process/examples/processes/` (Expense: forms; Summarize: an agent and a send-back loop; TeamPoll: children per item; Trip: two different children at once); `example/` is a small work folder with path files that `check.sh example` passes.

Work in a **work folder** you are given (default `./fsm-work`):

```
<work>/MAPPING.md            source → chart (step 1), kept current
<work>/processes/<Name>/     the library: one folder per process, children are siblings
<work>/paths/<path>.json     one file per path: { "process", "expect", "params"?, "answers", checks: "route"?, "visits"?, "children"?, "files"?, "forms"?, "vars"? }
<work>/fixtures/             local fakes of outside systems (a repository, a tracker), copied fresh for every run
<work>/RESULT.md             what ran (step 6)
```

Two commands do all the checking (`<skill>` is this skill's folder):

```sh
FSM="node <repo>/packages/fsm.process/scripts/cli.mjs"
$FSM validate <work>/processes        # the chart and code rules
<skill>/scripts/check.sh <work>       # validate, build, then run every path one at a time: PASS / FAIL / AMBIGUOUS
<skill>/scripts/check.sh <work> claude real-<path>   # one path (paths/real-<path>.json) with the real CLI agent
```

For a path that fails, `$FSM inspect <run> --home <work>/.home/<path> --history` shows every step and the check that failed (the run id is in `logs/check/<path>.txt`).

## The engine rules the validator does not catch

Each of these passes `validate` and fails the run. Read them before writing any chart.

1. **Required outputs change on every visit.** When a leaf ends, each declared output not marked `"required": false` must hold a different value than when the visit started; assigning the same value again counts as unchanged (`declared outputs did not change`). Mark `"required": false` every output that some exit does not write (a form's answer, since every form can be declined), and every output of a state that can be visited again (a loop, a retry). An agent fails when it leaves a required output unwritten, or writes none of its outputs.
2. **File paths have no leading `/`**, in the chart, in `ctx.files`, in form `display`. Trigger watch keys (`file:/draft.md`) and a stand-in's `call.files` (`/draft.md`, the agent's folder) carry one.
3. **An agent works in an empty folder** holding only the instance's files. Anything outside the run (a repository, a directory, a URL) is a start parameter or an input variable that the prompt names, and every tool its prompt names (`Bash`, `Read`, `Write`, `Skill`) is in `agent.tools`.
4. **A child gives its parent only how it ended.** Results come back through the run's shared data; see the fan-out pattern.
5. **A failed child fails its parent** unless the parent leaf routes `childFailed`, which arrives before any join sees the failed child; a child that ends on `failed`, unrouted or routed to its end, is a failed child; to end with a result the parent reads, route `failed` to a leaf that sends the child's own event. A failed agent (a required output unwritten, or a stand-in that throws) sends `failed`; a leaf `"timeout": "30m"` sends `timedOut` when the work runs too long. Route these in the leaf's own parent (an event leaving a composite reaches the grandparent too: chart.md), wherever the source, or common sense, says what happens next; a `timedOut` the source says nothing about gets its own transition to where `failed` goes.
6. **A trigger is evaluated once per visit, when the visit's handlers and agent have finished**, then again on every change of a key it watches. It sees the values as they are then, unchanged ones included: a decision on a parameter not given takes its branch at once, and a trigger that returns `undefined` waits for a watched key to change.

## Steps

1. **Map the source.** Read it once, whole. Write `MAPPING.md`: one row per stage, several demands of one stage being one agent state's checklist (the source's words, quoted; the state; its kind: a person's step, a decision, agent work, code, a wait, per-item work, a parallel group). A list of required contents ("the handoff names the PRs, the findings fixed, the issues filed") gives one row per item, naming the variable or file that carries it to the step that writes it. Then list every end with what the source requires of it (a closed item carries a comment), checked on every route into it, overrides included, and every loop (an ask repeated until the answer is usable is a loop; a declined form goes to an end: patterns.md, "A person fills something in"), every person the source names (each one has an asking state, or a row marked `out of run` with the end the run stops at to wait for them: patterns.md), and every outside resource the source assumes (a repository, an issue tracker, files it refers to). A sentence that orders a step's work ("blockers first", "work the frontier") is that step's order, not a step of its own; only what happens after the process ends is a row marked `out of scope`, and so is a sentence that exists only for the source's own runtime (batches to fit a context window, a tool's limits). When the source is an agent skill: "ask the user" is a form, "tell the user" is an output or a notice (patterns.md), and files it writes into the user's project are output files under the same relative paths; another skill it calls is agent work whose prompt names that skill and whose `agent.tools` lists `Skill`, and a document it links but you do not have is a start parameter when a step works from it, else context listed in `RESULT.md` (both listed there). Done when every sentence that asks for work, a decision or a wait has a row; rows the engine needs that the source does not name (a router, a join, a publish step) are marked `(engine)` with the sentence they serve, and so is a check the source implies without naming it ("numbered blockers first" needs an order with no cycle).
2. **Draw the chart.** Write `process.json` and `process.fsm.json` per process: format in [reference/chart.md](reference/chart.md), shapes in [reference/patterns.md](reference/patterns.md). Every state gets a `description` (an imperative) and an `outcome`: a fact a trigger can check in a file or a variable (`diagnosis.md names a severity, SEV1 to SEV3`), never "X is known" or how the work went; every leaf lists its events, each naming one fact (two facts that lead the same way are two events with the same target). Outside resources become parameters; outside actions (posting a comment, calling an API) become agent work or outputs, never silently dropped. Done when `$FSM validate` reports only P1 errors (no trigger yet).
3. **Check the goals.** In a `Goals` section of `MAPPING.md`, one bullet per fact of each composite's outcome (the root's, when there is no composite), naming the child that produces it. Done when every fact has a child and every child serves a fact.
4. **Write the code.** One trigger per leaf, handlers for code and people's steps, a prompt and a scripted stand-in for each agent state: [reference/code.md](reference/code.md). Done when `$FSM validate` reports `valid:` with no warnings, and for every agent state: `prompts/<State>.md` exists (validate does not check it yet), each fact of its outcome is asked for by its prompt, produced by its stand-in and checked by its trigger (a value outside the outcome is sent back or fails, never read as a default).
5. **Run every path.** One path file per end, loop and declined form of `MAPPING.md`, plus one that repeats each loop a person drives with exactly the same answer, and one per agent check that the stand-in gets wrong once (a judgment keyed by its input: code.md); each path carries the checks that show which way it went (a path ending like a looping path pins its `visits`): [reference/testing.md](reference/testing.md). While iterating, `CHECK_LIMIT=90 check.sh <work>` stops a hung path sooner. Done when `check.sh <work>` prints PASS for every path and no `AMBIGUOUS` line.
5b. **Run the real agent** on one path (a process with no agent states: write "none: no agent states" in `RESULT.md` and go on), and read what it wrote: testing.md, "The real agent". Done when that path ends as expected and its files meet the outcomes, or `RESULT.md` says where and why the real agent went another way.
6. **Report.** Write `RESULT.md`: the `check.sh` output (`logs/check/summary.txt`), the real-agent run (`logs/check/summary-claude.txt`), the number of validate and check runs it took, every outside resource and its fake, and every place the source was ambiguous with what you decided.

When a step fails, fix the earliest artefact that is wrong (the mapping, then the chart, then the code) and rerun from that step.
