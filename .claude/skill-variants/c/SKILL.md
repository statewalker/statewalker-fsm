---
name: fsm-process-from-description-variant-c
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm.process process library, validated, built and run on every path. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into a process.
---

# From a process description to a running FSM process

You turn a **source** (any written process) into a **process library** (one folder per process: chart, triggers, handlers, prompts, scripted stand-ins) that validates, builds and runs to every end the source names.

**`example/` is the model to copy**: a work folder whose every path passes `check.sh`, its comments naming the rule each line obeys: `processes/Talk` (forms, re-asks, send-backs, a data decision, declines, an agent's bounded check, a deadline), `Programme` + `Notes` (children per item, a join through shared data, a fake outside system in `fixtures/`), `paths/` (a path per end and loop). Read it before writing; copy it out to run it (a run writes `.home/` and `logs/` into the folder). Also `packages/fsm.process/examples/processes/` (Trip: two different children; Triage: an agent asking a person mid-turn).

Work folder (given, default `./fsm-work`): `MAPPING.md` (step 1, kept current), `processes/<Name>/` (children are sibling folders), `paths/<path>.json`, `fixtures/` (fakes, copied fresh per run), `RESULT.md` (step 6).

```sh
FSM="node <repo>/packages/fsm.process/scripts/cli.mjs"
$FSM validate <work>/processes                       # chart and code rules
<skill>/scripts/check.sh <work>                      # validate, build, run every path: PASS / FAIL / AMBIGUOUS
<skill>/scripts/check.sh <work> claude real-<path>   # one path with the real CLI agent
$FSM inspect <run> --home <work>/.home/<path> --history   # a failed path step by step (run id in logs/check/<path>.txt)
```

## Engine rules the validator does not catch

Each passes `validate` and fails the run.

1. **Required outputs are checked when a leaf ends**: on its first visit each must change value (`declared outputs did not change`), on later visits only exist (`declared outputs are absent`), so a later visit accepts the last one's values (to require a revision: code.md). A variable its trigger assigns counts. `"required": false` marks an output some exit does not write (a form's answer, since every form can be declined; a re-asked form's; a decision's `route`; an agent's honest "nothing new") and an input only later visits have. An agent fails when it leaves a required output unwritten or, all optional, neither changes a file nor submits a variable (`""` counts; the same text rewritten does not). Data gathered per item in a loop that may stop is kept per item, added to totals only when the item succeeds.
2. **No leading `/`** in the chart, `ctx.files`, `ctx.shared` and form `display`; watch keys (`file:/x.md`) and a stand-in's `call.files` carry one.
3. **An agent works in an empty folder** holding only the instance's files: anything outside the run (a repository, a URL) is a parameter or input variable the prompt names. `agent.tools`: `read_data` plus every tool the prompt names (`Bash`, `Read`, `Write`, `Skill`, `WebFetch`). An agent writing files has `Read` and `Write`, and its prompt says to read a file before rewriting it (`Write` refuses to replace an unread file, the previous visit's included).
4. **A child gives its parent only how it ended**; results come back through the shared data.
5. **A failed child fails its parent** (a forms-and-code child cannot fail) unless the parent leaf routes `childFailed`, which comes before any join sees it. A child ending on `failed` has failed: to end with a result, route `failed` to a leaf sending the child's own event. One ending on `timedOut` has not: to fail the parent, route it to a leaf returning `failed` (`Notes/TimedOut`). A failed agent (an output unwritten, a stand-in throwing) sends `failed`; a leaf `"timeout"` sends `timedOut`. These are failures **of** the run, not **in** the story (a review asking for changes, a declined request: events in the source's words): no domain wording, no states beyond the route. Route both in the leaf's own parent; an unmentioned `timedOut` goes where `failed` goes; with no agent and no timeout, route neither.
6. **A trigger is evaluated once per visit, after its handlers and agent finish**, then on every change of a watched key, seeing values as they are: a decision on a parameter not given branches at once; `undefined` waits.

## Steps

1. **Map the source.** Read it once, whole. Write `MAPPING.md`, a row per stage: the source's words (quoted), the state, its kind (a person's step, a decision, agent work, code, a wait, per-item work, a parallel group); several demands of one stage are one agent's checklist. Rows also for:
   - each sentence the chart moves or leaves out, and why; a sentence ordering a step's work ("blockers first") is its order; what comes after the end, or only the source's runtime needs, is `out of scope` (patterns.md); a step only that runtime takes (`add_repo`) maps to its local equivalent (clone the fake origin);
   - each item of a required-contents list, with the variable or file carrying it to the writing step;
   - each "done when", per kind of item, with the trigger checking it; each "otherwise"/"if not" with its route or why none;
   - each end with what the source requires of it, checked on every route in, overrides included;
   - each loop (an ask repeated until usable is one; declines: patterns.md);
   - a `Cast`: each **role** (a job, an agent, a service; `out of run` for one the run stops to wait for, with that end); per state its participants, per event its one sender (the **initiator**). What two roles can send is two events, even to one target; a form's answer and decline may share one. A sender the source does not name is the role that would report it, `(assumed)`, listed in `RESULT.md`. The chart names roles, never people (who plays them is the binding); a person's availability is a wait, never a state;
   - each outside resource the source assumes (a repository, a tracker, files).

   An agent-skill source: "ask the user" is a form, "tell the user" an output or a notice, files written into the user's project are outputs at the same paths; a skill it calls is agent work naming that skill and how to work without it (`Skill` in tools); its opening words ("what's ready?") are a parameter `request`, named arguments (a commit, a spec path) parameters of their own; a linked document you lack is a parameter when a step works from it (with a short fake from what the source says), else context; both in `RESULT.md`. Done when every sentence asking for work, a decision or a wait has a row, and rows the source does not name (a router, a join, an implied check such as no cycle) are `(engine)` with the sentence they serve.
2. **Draw the chart**: `process.json` and `process.fsm.json` per process ([reference/chart.md](reference/chart.md), shapes in [reference/patterns.md](reference/patterns.md)). Every state has a `description`, an imperative ("Ask the chair to…", "Route by length…"), and an `outcome`: a fact a trigger can check in a file or variable, holding every fact the source asks of what the state makes, those only later steps use included; never "X is known", "the route is X" or how the work went; a decision's names the value and threshold it reads ("…known to be above or at most 30 minutes"). Each event names one fact and its sender ("and" makes two events). Outside resources are parameters; outside actions agent work or outputs. Done when `$FSM validate` reports only P1 (no trigger) and A3 (no prompt).
3. **Check the goals.** In `MAPPING.md` `Goals`: a bullet per fact of the root's and each composite's outcome, naming the child producing it, and per action the source assigns ("findings become new issues"), naming state and role: one left to nobody is a gap the stand-ins will not show, since they mirror your reading. Reread every description, outcome and event: each outcome true on every route in (a fact some routes skip says "when …"), the root's against every transition into its ends, engine events included; each event one fact with its `Cast` sender (a reject and a decline folded together take the fact they share: "The manager did not approve."). Done when every fact has a child, every child serves a fact, and the reread changes nothing.
4. **Write the code** ([reference/code.md](reference/code.md)): a trigger per leaf, handlers for code and people's steps, a prompt and stand-in per agent state. Done when validate reports `valid:` with no warnings, and each outcome fact of an agent state is asked by its prompt, produced by its stand-in and checked by its trigger.
5. **Run every path** ([reference/testing.md](reference/testing.md); `CHECK_LIMIT=90` stops a hung path sooner). Done when `check.sh <work>` prints PASS for every path and no `AMBIGUOUS`.
5b. **Run the real agent** on one path (no agent states: "none: no agent states" in `RESULT.md`) and read what it wrote (testing.md). Done when it ends as expected with files meeting the outcomes, or `RESULT.md` says where and why it went another way.
6. **Report** in `RESULT.md`: `logs/check/summary.txt`, the real run (`summary-claude[-<path>].txt`), the number of validate and check runs, each outside resource and its fake, each ambiguity of the source and what you decided.

When a step fails, fix the earliest wrong artefact (mapping, chart, code) and rerun from there.
