---
name: fsm-process-from-description
description: Turn a written process (a procedure, checklist, runbook or agent skill such as a SKILL.md) into a running @statewalker/fsm.process process library, validated, built and run on every path. Use when asked to formalize, model or automate a process as an FSM process, or to convert a skill into one.
---

# From a process description to a running FSM process

You turn a **source** into a **process library**: one folder per process (chart, triggers, handlers, prompts, scripted stand-ins) that validates, builds and runs to every end the source names. `example/` is a work folder passing `check.sh`, with its `MAPPING.md`. Copy it out to run it (runs write `.home/` and `logs/` into it). More in `packages/fsm.process/examples/processes/`.

Work folder (default `./fsm-work`): `MAPPING.md` (source → chart, kept current), `processes/<Name>/` (children are siblings), `paths/<path>.json`, `fixtures/` (fakes of outside systems), `RESULT.md`.

```sh
FSM="node <repo>/packages/fsm.process/scripts/cli.mjs"
$FSM validate <work>/processes
<skill>/scripts/check.sh --static <work>             # the default verification, no run: validate --strict, reachability
                                                     # with witnesses, triggers, data flow (--witness, --smoke: one generated path, --paths: one per end and branch)
<skill>/scripts/check.sh <work>                      # validate, build, the layers (routes, rules), every path
<skill>/scripts/check.sh --routes|--cases|--paths-needed <work>   # one layer alone
<skill>/scripts/check.sh <work> claude real-<path>   # one path with the real agent
$FSM inspect <run> --home <work>/.home/<path> --history   # a failed path (run id in logs/check/<path>.txt)
```

## Branches

Every session reads `reference/chart.md`, `code.md`, `testing.md`. Having read the source, read before writing rows each file whose kind of stage it has:
- a **person** fills in, approves, chooses, is told something, cancels, or is whoever answered earlier → `reference/people.md`;
- **agent work** (write, analyse, classify, review, a skill it calls), or the source **is an agent skill** → `reference/agents.md`;
- an agent, form, decision, fan-out or composing leaf whose events a table of rules can check, its form texts, spawns and writes declared in the chart, instead of trigger and handler code → `reference/tables.md`;
- **work per item**, **several things at once**, or a step reused by several processes → `reference/children.md`;
- an **outside system** (a repository, a tracker, email, a URL, files it refers to) → `reference/outside.md`;
- a **wait, deadline or timer**, or a reply from someone outside the run → `reference/waits.md`;
- **modes** or sub-commands, a rule applied **at any time**, a **cancel at any point**, a step or check **shared** by two branches, or a step skipped on what the caller did → `reference/shapes.md`.

## Engine rules every process needs

Each passes `validate` and fails the run.

1. **Required outputs are checked when a leaf ends**: on a state's first visit each must change value (`declared outputs did not change`), on later visits only exist (`… are absent`), so a later visit accepts the last values. A variable the trigger assigns counts as produced. `"required": false` marks an output some exit does not write (a form's answer: every form can be declined; a decision's `route`) and an input only a later visit has.
2. **Only watch keys (`file:/draft.md`) and a stand-in's `call.files` paths start with `/`**; chart, `ctx.files`, `ctx.shared` and `display` paths never do.
3. **A trigger is evaluated once per visit, after its handlers and agent finish**, then on every change of a watched key, seeing values as they are: a decision on a parameter not given branches at once; `undefined` waits.
4. **`failed`, `childFailed`, `timedOut`** are failures *of* the run (agents.md, children.md, waits.md): no domain wording, no states beyond their route; a process with no agent, child or timeout routes none. A failure *in* the story (a declined request, a review asking for changes, a check's verdict) is its own event in the source's words.

## Steps

1. **Map the source.** Read it whole once. `MAPPING.md` (shape: `example/MAPPING.md`) has one row per stage: the source's words (quoted), the state, its kind (a person's step, a decision, agent work, code, a wait, per-item work, a parallel group); several demands of one stage are one state's checklist. Rows also for:
   - each sentence the chart moves or leaves out, with where and why (a sentence ordering a step's work, "urgent ones first", is its order; what follows the end, or only the source's own runtime needs, is `out of scope` with its reason; a narrowing, one of several systems the source names supported, also in `RESULT.md`);
   - each item of a required-contents list, with what carries it to its writer;
   - each "done when", per kind of item, with its checking trigger; each "otherwise"/"if not", with its route or why none;
   - each end, with what the source requires of it on every route in; each loop (an ask repeated until usable is one); each outside resource;
   - two sentences deciding one case differently: one row naming both and the order chosen (the more specific wins unless the source says otherwise), followed by prompt and stand-in, checked by a path, listed in `RESULT.md`;
   - a `Cast` (columns role, states, sends): each **role** (a job, an agent, a service; alternatives for one act share a row, `clerk / deputy`), the one starting the run marked `starts the run` (its input start parameters, no fake), one the run waits for or an end hands to `out of run` (with that end); each state's participants: the role the source gives the act, else one named by its act, `(assumed)`, in `RESULT.md`. Split a role only where the source names separate actors. The chart names roles, never people.

   Done when every sentence asking for work, a decision or a wait has a row; rows the source does not name (a router, a join, an implied check) are `(engine)`, with the sentence they serve.
2. **Draw the chart.** Every state has an imperative `description` and an `outcome`: a fact a trigger can check in a file or variable, holding every fact the source asks of what the state makes (those only later steps use too), never "X is known" or how the work went; a decision's names the value and threshold it reads. Outside resources are parameters; outside actions are agent work or outputs. Done when `$FSM validate` reports only P1 and A3.
3. **Check the goals.** `Goals` in `MAPPING.md`: a bullet per fact of the root's and each composite's outcome, naming the child producing it and, for the root, each end it holds at, backticked (`` `expired` ``, engine ends too), and per action the source assigns ("findings become new issues"), naming state and role. Re-read every outcome and event: each outcome true on every route in (a fact some routes skip says "when …"); each event's one sender in the `Cast`: its **initiator** (in a review only the reviewer sends `approved`), or `(check)`, `(decision)`, `(handler)`, `(join)`, `(clock)` (`` `done` (`Close`) ``: in that state only). Rows name a path's check as ``path `<name>` `<check>` `` (``paths `a`, `b` ``; a `files` check then its file names), checked once `paths/` holds path files. Done when every fact has a child, every child serves a fact, `check.sh --mapping <work>` prints `MAPPING.md: ok`, each row saying a prompt carries a sentence holds against that prompt, and the re-read changes nothing.
4. **Write the code.** Done when `$FSM validate` prints `valid:` with no warnings, and each fact of an agent state's outcome is asked by its prompt, produced by its stand-in and checked by its trigger.
5. **Verify statically** (testing.md). Done when `check.sh --static <work>` prints `static: ok` and every warning it prints is fixed or explained in `RESULT.md`. End-to-end paths are optional: code generates them, no agent writes them: `check.sh --static --paths <work>` writes `paths/gen-<end>[-<n>].json`, one per reachable end, uncovered decision branch and loop through a person taken once, writes their stand-in rows (gated to them) to `scripted/standins.gen.json`, and runs each once; report its `not generated` lines in `RESULT.md` (`--smoke`: the one main-end path); write a path only for what the static check cannot prove (testing.md, "Paths to write"), then `check.sh <work>` prints PASS for each, no `AMBIGUOUS` and no lint line.
   - **5b. Real agent** (agents.md, end; none: "none: no agent states" in `RESULT.md`). Done when its dry run is done, then that path ends as expected and its files meet the outcomes, or `RESULT.md` says where and why it went another way.
6. **Report** in `RESULT.md`: `logs/check/summary.txt`, `logs/check/summary-claude-<path>.txt`, the number of validate runs (step 2's counts as one) and of check runs, each outside resource and its fake, each ambiguity and your decision.

When a step fails, fix the earliest wrong artefact (mapping, chart, code) and rerun from there.
