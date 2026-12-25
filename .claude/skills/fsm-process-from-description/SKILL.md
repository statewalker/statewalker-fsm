---
name: fsm-process-from-description
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm.process process library, validated, built and run on every path. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into a process.
---

# From a process description to a running FSM process

You turn a **source** (any written process) into a **process library**: one folder per process, each with a chart, triggers, handlers, prompts and scripted stand-ins, that validates, builds and runs to every end the source names. The engine's full method is `packages/fsm.process/docs/from-description-to-run/README.md`. Working processes are in `packages/fsm.process/examples/processes/`: Expense (forms), Summarize (an agent, a send-back loop), TeamPoll (children per item), Trip (two different children at once), Triage (an agent asking a person mid-turn). `example/` is a small work folder whose path files pass `check.sh`, to read for the format; to run it, copy it out first (a run writes `.home/` and `logs/` into the folder it checks).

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

For a path that fails, `$FSM inspect <run> --home <work>/.home/<path> --history` shows every step and the failed check with its message (the run id is in `logs/check/<path>.txt`).

## The engine rules the validator does not catch

Each passes `validate` and fails the run. Read them before writing any chart.

1. **Required outputs are checked when a leaf ends**: on the state's first visit each must change value (`declared outputs did not change`), on later visits only exist (`declared outputs are absent`). So a later visit accepts the last visit's files and variables as they are (to require a revision: code.md). A variable the trigger assigns with its event counts as produced. `"required": false` marks an output some exit does not write (an agent honestly reporting nothing new: an unchanged required output is a code error, not `failed`) (a form's answer: every form can be declined; a decision's `route`, which a later visit need not change) and an input that exists only from a later visit on. An agent fails when it leaves a required output unwritten or, all outputs optional, neither changes an output file nor submits an output variable (a file rewritten with the same text does not count; a submitted variable does, `""` included). Data gathered per item across a loop that may stop is kept per item and added to the totals only when the item succeeds.
2. **File paths have no leading `/`** in the chart, `ctx.files`, `ctx.shared` and form `display`. Trigger watch keys (`file:/draft.md`, `shared:/sections/1.md`) and a stand-in's `call.files` (the agent's folder) carry one.
3. **An agent works in an empty folder** holding only the instance's files. Anything outside the run (a repository, a URL) is a start parameter or input variable the prompt names. `agent.tools` lists `read_data` (the engine's tool for reading input variables) plus every tool the prompt names (`Bash`, `Read`, `Write`, `Skill`; `WebFetch` for a URL it reads). An agent that writes files has `Read` and `Write`, and its prompt says to read a file before rewriting it: Claude Code's `Write` refuses to replace a file it has not read, the previous visit's output included.
4. **A child gives its parent only how it ended.** Results come back through the run's shared data (patterns.md, fan-out).
5. **A failed child fails its parent** (a child of forms and code only cannot fail, and needs no such route) unless the parent leaf routes `childFailed`, which arrives before any join sees the child. A child ending on `failed` (unrouted or routed to its end) has failed: to end with a result the parent reads, route `failed` to a leaf that sends the child's own event. A child ending on `timedOut` has not failed: to fail its parent, route `timedOut` to a leaf whose trigger returns `failed` at once. A failed agent (a required output unwritten, a stand-in that throws) sends `failed`; a leaf `"timeout": "30m"` sends `timedOut`. These are failures **of** the run (the agent crashed or hung), not failures **in** the story the source tells (a review asking for changes, a declined request), which are events of their own with the source's words: give `failed`/`timedOut` no domain wording and no states beyond the route. Route both in the leaf's own parent (chart.md) where the source, or common sense, says; an unmentioned `timedOut` gets its own transition to where `failed` goes. A process with no agent state and no timeout routes neither.
6. **A trigger is evaluated once per visit, when the visit's handlers and agent have finished**, then on every change of a key it watches, seeing values as they are, unchanged ones included: a decision on a parameter not given branches at once, and a trigger returning `undefined` waits for a watched key to change.

## Steps

1. **Map the source.** Read it once, whole. Write `MAPPING.md`, one row per stage: the source's words (quoted), the state, its kind (a person's step, a decision, agent work, code, a wait, per-item work, a parallel group); several demands of one stage are one agent state's checklist. Rows also go to:
   - each sentence the chart moves or leaves out, with where and why. A sentence ordering a step's work ("blockers first") is that step's order. What happens after the process ends, and what only the source's own runtime needs, is `out of scope` (patterns.md). A step only the source's runtime can take (`add_repo` in a cloud session) maps to its local equivalent (clone the fake origin), noted in its row;
   - each item of a list of required contents ("the handoff names the PRs and the issues filed"), with the variable or file carrying it to the step that writes it;
   - each "done when", once per kind of item it applies to, with the trigger that checks it;
   - each "otherwise" and "if not": its route, or why it has none;
   - each end, with what the source requires of it (a closed item carries a comment), checked on every route into it, overrides included;
   - each loop (an ask repeated until usable is one; a declined form goes to an end: patterns.md, "Declines");
   - each person named: an asking state, or `out of run` with the end the run stops at to wait for them;
   - a `Cast` section: each **role** the source names (a person's job, an agent, a service), and per state its participants and, per event, the role that sends it (the **initiator**: in a review the author and the reviewer take part, only the reviewer sends `approved`). The chart is the **script**: it names roles, never people; who plays them is the **binding** (the host's roles, a path's answers), and a person's availability ("the reviewer is away") is a wait, never a state of its own;
   - each outside resource the source assumes (a repository, an issue tracker, files it refers to).

   An agent-skill source: "ask the user" is a form, "tell the user" an output or a notice (patterns.md), files it writes into the user's project are output files at the same relative paths. A skill it calls is agent work whose prompt names that skill and says how to work without it (`Skill` in `agent.tools`). Words it starts with ("what's ready?") are a start parameter `request`; arguments it names (a commit, a spec path) are parameters of their own. A document it links that you lack is a start parameter when a step works from it (with a short fake written from what the source says of it), else context; `RESULT.md` lists both. Done when every sentence asking for work, a decision or a wait has a row; rows the engine needs that the source does not name (a router, a join, an implied check such as an order with no cycle for "numbered blockers first") are marked `(engine)` with the sentence they serve.
2. **Draw the chart.** Write `process.json` and `process.fsm.json` per process: format in [reference/chart.md](reference/chart.md), shapes in [reference/patterns.md](reference/patterns.md). Every state gets a `description` (an imperative) and an `outcome`: a fact a trigger can check in a file or a variable (`diagnosis.md names a priority, low, medium or high`), holding every fact the source asks of what the state makes, those only a later step relies on included. An outcome states a checkable fact, not "X is known", "the route is X" or how the work went; a decision's outcome is the fact it reads (`the issue carries a type label`). Each leaf event names one fact: a description needing "and" is two events (with one target when both lead the same way). Outside resources become parameters; outside actions (posting a comment, calling an API) become agent work or outputs. Done when `$FSM validate` reports only P1 errors (no trigger yet).
3. **Check the goals.** In a `Goals` section of `MAPPING.md` (drafted with the mapping, checked here against the chart), one bullet per fact of the root's outcome and of each composite's outcome, naming the child that produces it. Then read every `description`, `outcome` and event once more: each description an instruction ("Ask…", "Record…"), each outcome true on every route into its state, the root's checked against every transition into its ends, engine events and late failures included (a fact some routes skip says "when …"; a decision's names the value and the threshold it read: "The duration is known to be above or at most 30 minutes."), each event one fact (a reject and a decline folded together: the fact they share, "The manager did not approve."). Then every action the source assigns ("findings become new issues") is a `Goals` bullet naming the state and the role doing it; one left to nobody is a gap the stand-ins will not show, since they mirror your reading. Done when every fact has a child, every child serves a fact and that read changes nothing.
4. **Write the code**: one trigger per leaf, handlers for code and people's steps, a prompt and a scripted stand-in per agent state ([reference/code.md](reference/code.md)). Done when `$FSM validate` reports `valid:` with no warnings, and for every agent state `prompts/<State>.md` exists (validate does not check it; `check.sh` stops on `MISSING PROMPT`) and each fact of its outcome is asked for by its prompt, produced by its stand-in and checked by its trigger (code.md, "Checking an agent's output").
5. **Run every path**: the path files of [reference/testing.md](reference/testing.md), "Paths to write". While iterating, `CHECK_LIMIT=90 check.sh <work>` stops a hung path sooner. Done when `check.sh <work>` prints PASS for every path and no `AMBIGUOUS` line.
5b. **Run the real agent** on one path (a process with no agent states: write "none: no agent states" in `RESULT.md` and go on), and read what it wrote: testing.md, "The real agent". Done when that path ends as expected and its files meet the outcomes, or `RESULT.md` says where and why the real agent went another way.
6. **Report.** Write `RESULT.md`: the `check.sh` output (`logs/check/summary.txt`), the real-agent run (`logs/check/summary-claude[-<path>].txt`), the number of validate and check runs it took, every outside resource and its fake, and every place the source was ambiguous with what you decided.

When a step fails, fix the earliest artefact that is wrong (the mapping, then the chart, then the code) and rerun from that step.
