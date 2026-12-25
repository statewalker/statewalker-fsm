---
name: fsm-process-from-description-variant-a
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm.process process library, validated, built and run on every path. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into a process.
---

# From a process description to a running FSM process

You turn a **source** (any written process) into a **process library**: a folder per process (chart, triggers, handlers, prompts, scripted stand-ins) that validates, builds and runs to every end the source names. Method: `packages/fsm.process/docs/from-description-to-run/README.md`. Examples in `packages/fsm.process/examples/processes/`: Expense (forms), Summarize (agent, send-back loop), TeamPoll (children per item), Trip (two different children), Triage (agent asking a person mid-turn). `example/` here is a work folder that passes `check.sh`; copy it out to run it (runs write `.home/` and `logs/` into it).

**Work folder** (default `./fsm-work`):

```
<work>/MAPPING.md            source → chart (step 1), kept current
<work>/processes/<Name>/     one folder per process, children are siblings
<work>/paths/<path>.json     one per path: { "process", "expect", "params"?, "answers", checks: "route"?, "visits"?, "children"?, "files"?, "forms"?, "vars"? }
<work>/fixtures/             fakes of outside systems, copied fresh per run
<work>/RESULT.md             what ran (step 6)
```

```sh
FSM="node <repo>/packages/fsm.process/scripts/cli.mjs"
$FSM validate <work>/processes                       # chart and code rules
<skill>/scripts/check.sh <work>                      # validate, build, run every path: PASS / FAIL / AMBIGUOUS
<skill>/scripts/check.sh <work> claude real-<path>   # one path with the real CLI agent
```

A failed path: `$FSM inspect <run> --home <work>/.home/<path> --history` (run id in `logs/check/<path>.txt`).

## Engine rules the validator does not catch

Each passes `validate` and fails the run.

1. **Required outputs are checked when a leaf ends**: on the first visit each must change value (`declared outputs did not change`), later only exist (`declared outputs are absent`), so a later visit accepts the last one's values (to require a revision: code.md). A variable the trigger assigns with its event counts. `"required": false` marks an output some exit does not write (a form's answer: every form can be declined; a decision's `route`; an agent honestly reporting nothing new, where an unchanged required output is a code error, not `failed`) and an input only later visits have. An agent fails when a required output is unwritten or, all optional, it neither changes an output file nor submits a variable (the same text rewritten does not count; a submitted `""` does). Per-item data in a loop that may stop is added to totals only when the item succeeds.
2. **File paths have no leading `/`** in the chart, `ctx.files`, `ctx.shared` and form `display`; watch keys (`file:/draft.md`) and a stand-in's `call.files` do.
3. **An agent works in an empty folder** holding only the instance's files: anything outside (a repository, a URL) is a parameter or input the prompt names. `agent.tools`: `read_data` (reads input variables) plus every tool the prompt names (`Bash`, `Read`, `Write`, `Skill`, `WebFetch`). A prompt rewriting a file says to read it first: Claude Code's `Write` refuses an unread file, the previous visit's included.
4. **A child gives its parent only how it ended.** Results go through shared data (patterns.md, fan-out).
5. **A failed child fails its parent** unless the parent leaf routes `childFailed`, which arrives before any join sees it (a forms-and-code child cannot fail: no route). A child ending on `failed` has failed: to end with a result, route `failed` to a leaf sending the child's own event. One ending on `timedOut` has not: to fail the parent, route it to a leaf returning `failed`. A failed agent (output unwritten, stand-in throws) sends `failed`; a leaf `"timeout": "30m"` sends `timedOut`. Both are failures **of** the run (crash, hang), not **in** the story (changes requested, a decline: events of their own, in the source's words): no domain wording, no states beyond the route. Route both in the leaf's own parent (chart.md); an unmentioned `timedOut` goes where `failed` goes. No agent and no timeout: route neither.
6. **A trigger runs once per visit, after the visit's handlers and agent finish**, then on every change of a watched key, seeing values as they are: a decision on a parameter not given branches at once; `undefined` waits.

## Steps

1. **Map the source.** Read it whole. `MAPPING.md`: a row per stage (the source's words quoted, the state, its kind: a person's step, decision, agent work, code, wait, per-item work, parallel group; several demands of one stage are one agent's checklist). Rows also for:
   - each sentence moved or left out, where and why. A sentence ordering a step's work ("blockers first") is its order. After-the-end and runtime-only sentences are `out of scope` (patterns.md); a step only the source's runtime takes (`add_repo` in a cloud session) maps to its local equivalent (clone the fake origin);
   - each item of a required-contents list, with the variable or file carrying it to its writer;
   - each "done when", per kind of item, with its checking trigger;
   - each "otherwise"/"if not": its route, or why none;
   - each end and what the source requires of it, checked on every route in, overrides included;
   - each loop (an ask repeated until usable is one; a declined form goes to an end: patterns.md, "Declines");
   - a `Cast`: each **role** the source names (a job, an agent, a service; `out of run` for one the run stops to wait for, with that end); per state its participants, per event the one **initiator** sending it (in a review both take part, only the reviewer sends `approved`). What two roles can send is two events, even to one target; a form's answer and decline may share one. An unnamed sender ("the booking is cancelled") is the role that would report it, `(assumed)`, listed in `RESULT.md`. The chart is the **script**: roles, never people; who plays them is the **binding** (host roles, a path's answers); a person's availability is a wait, never a state;
   - each outside resource the source assumes.

   An agent-skill source: "ask the user" is a form, "tell the user" an output or notice, files written into the user's project are outputs at the same relative paths. A skill it calls is agent work whose prompt names it and how to work without it (`Skill` in tools). Its opening words ("what's ready?") are a parameter `request`; named arguments (a commit, a spec path) parameters of their own. A linked document you lack is a parameter when a step works from it (with a short fake from what the source says), else context; both go in `RESULT.md`. Done when every sentence asking for work, a decision or a wait has a row, and rows only the engine needs (a router, a join, an implied check) are marked `(engine)` with the sentence they serve.
2. **Draw the chart**: `process.json` and `process.fsm.json` per process ([reference/chart.md](reference/chart.md), shapes in [reference/patterns.md](reference/patterns.md)). Every state: an imperative `description`, and an `outcome` that is a fact a trigger can check in a file or variable (`diagnosis.md names a priority, low, medium or high`), holding every fact the source asks of the state's product, those only later steps use included; never "X is known", "the route is X" or how the work went (a decision's: the fact it reads). Each event names one fact; one needing "and" is two events. Outside resources become parameters; outside actions agent work or outputs. Done when `$FSM validate` reports only P1 and, per agent state, A3.
3. **Check the goals.** `MAPPING.md`'s `Goals`: a bullet per fact of the root's and each composite's outcome, naming the child producing it. Reread every description (an instruction), outcome (true on every route in: the root's against every transition into its ends, engine events and late failures included; a fact some routes skip says "when …"; a decision's names value and threshold: "The duration is known to be above or at most 30 minutes.") and event (one fact, its sender from the `Cast`; a reject and a decline folded together take their shared fact: "The manager did not approve."). Every action the source assigns ("findings become new issues") is a bullet naming its state and role: one left to nobody is a gap stand-ins, mirroring your reading, never show. Done when every fact has a child, every child serves a fact, and the reread changes nothing.
4. **Write the code** ([reference/code.md](reference/code.md)). Done when `$FSM validate` says `valid:` with no warnings, and each fact of an agent's outcome is asked by its prompt, produced by its stand-in and checked by its trigger.
5. **Run every path** ([reference/testing.md](reference/testing.md), "Paths to write"; `CHECK_LIMIT=90` stops a hung path sooner). Done when `check.sh <work>` prints PASS for every path and no `AMBIGUOUS`.
5b. **Run the real agent** on one path and read what it wrote (testing.md, "The real agent"); with no agent states write "none: no agent states" in `RESULT.md`. Done when it ends as expected and its files meet the outcomes, or `RESULT.md` says where and why it went another way.
6. **Report** in `RESULT.md`: `logs/check/summary.txt`, the real run's `logs/check/summary-claude[-<path>].txt`, how many validate and check runs it took, every outside resource and its fake, every ambiguity with your decision, and each note and untested item the references name.

When a step fails, fix the earliest wrong artefact (mapping, chart, code) and rerun from there.
