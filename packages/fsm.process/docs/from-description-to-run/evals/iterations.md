# Iterations

Scores are the evaluators' (criteria.md, C1–C8 out of 24; C9 the real-agent rerun). Effort is from each session's LOG.md.

## Iteration 1 (skill v1, 2026-12-14)

| Scenario | Total | C9 | Validate / run attempts | Wall time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 22 | n/a | 3 / 8 | 5 min |
| s2-incident-runbook | 21 | pass | 8 / 24 | 12 min |
| s3-triage-skill | 20 | fail | 5 / 50 | 10 min |
| s4-code-review-skill | 21 | fail | 4 / 11 | 13 min |
| s5-report-generation | 21 | pass | 6 / 14 | 12 min |

Every session reached every expected end with scripted agents; the points were lost on effort (dead ends) and on runs that fail at run time while `validate` passes. Findings, by how many sessions hit them:

1. **Required outputs must change on every visit** (4 of 5; 1 to 3 failed runs each): undocumented, invisible to the validator; a loop with unchanged data, an output only some branches write, or a re-assigned equal value fails the run.
2. **Leading `/` in paths** (5 of 5): chart and handler paths relative, watch keys `file:/x`; a wrong handler or display path fails only at run time.
3. **Running paths** (5 of 5): `(sleep 600; echo quit)` blocked each run for its whole sleep; sessions wrote their own runners; parallel CLI calls lost runs (the CLI bundles into one shared file).
4. **A real agent works in an empty folder** (s4, C9 fail): the repository to review was never an input, so the real run ended `badRef`.
5. **Fan-out rounds** (s5): `child:*` lists instance ids, not spawn keys, and keeps earlier rounds; shared writes need the current version to overwrite.
6. **Missing patterns**: a choice with free text, lists in forms, cancel, composites, waits the tests can shorten, outside systems (git, an issue tracker), multi-entry sources, referenced files that are absent.
7. **Scripted stand-ins** had no documented way to vary per path; sessions used markers in user-facing text.

Changes in skill v2:

- SKILL.md gets "The engine rules the validator does not catch" (outputs change, relative paths, the agent's empty folder, child results through shared data, `childFailed`/`failed` routing), outside resources in step 1, and a loop-with-unchanged-data path in step 5.
- `scripts/check.sh` validates, builds and runs every path one at a time; answers files carry `process`, `expect` and `params`, so a path reruns from its file alone.
- patterns.md: choice with text, decisions marked non-required, bounded loops, outside systems, fan-out by `job:*` keys with rounds and versioned shared writes, parallel different children and optional branches, waits shortened through parameters.
- chart.md: root parameters, a composite example (pass-through leaf), `enum`, lists, cancel, P2 and P5.
- code.md: the context type with `visit` and versioned `shared`, trigger examples for each pattern, a round-aware join, a publishing child, stand-ins steered by inputs.
- Evaluation: `check.sh` on copies; expectations of s1 (unchanged resubmission) and s4 (repository as input, more ends) sharpened.

Engine findings filed after iteration 1: statewalker/statewalker-fsm#300 (examples' agents cannot write files), #301 (CLI quits on closed stdin while an agent works), #302 (dot folders read as processes), #303 (parallel CLI calls race), #304 (the required-outputs check), #305 (leading slash in paths), #306 (P2 false positives), #307 (agents use undeclared tools).

## Iteration 2 (skill v2, 2026-12-14)

| Scenario | Total | C9 | Validate / check.sh runs | Wall time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 23 | n/a | 2 / 1 | 2 min |
| s2-incident-runbook | 21 | pass | 3 / 2 | 6 min |
| s3-triage-skill | 21 | pass | 2 / 2 | 9 min |
| s4-code-review-skill | 21 | pass | 2 / 2 | 6 min |
| s5-report-generation | 23 | pass | 2 / 2 | 6.5 min |

Total 109/120 (iteration 1: 105). Every path passed on both evaluator copies, with identical outputs. The real-agent run (C9) went from 2 of 4 to 4 of 4 passing. Validate runs went from 3 to 8 per session down to 2 or 3. Runs went from 8 to 50 per session down to 1 or 2 `check.sh` runs, and wall time roughly halved. Points were lost on these findings:

1. **Declined forms** (s1): every form can be declined, and an unrouted decline leaves the run waiting.
2. **Parameter defaults are not applied** (s2, s3, filed as #309): a deadline read from a parameter never fires when the run is started without it.
3. **The join's failure branch is dead** (s4): `childFailed` reaches the parent leaf first.
4. **Failing a stand-in was undocumented** (s2, s3, s4, s5): a stand-in that throws sends `failed`.
5. **Ask until given** (s4): a person's step repeated until the answer is usable was not seen as a loop.
6. **Endless loops on an agent's output** (s3): only loops a person drives may stay unbounded.
7. **`check.sh` compared only the end event** (s2): a wrong route to the right end passed.
8. **Test settings in agent inputs** (s5): the real agent read "test knob, ignore it", and the real run never reached the review loop.
9. **Weak goals and descriptions** (s2, s3, s5, C5): some descriptions are statements rather than imperatives, and some outcomes are about counters rather than the work.

Changes in skill v3 (and v3.1):

- SKILL.md gets rule 5 (`childFailed` comes first; a stand-in throws), rule 6 (parameter fallbacks in code), and asks-until-given and declines counted as loops and ends. It also gets a Goals section format, a `route` on every path, and outside resources in `RESULT.md`.
- `check.sh` checks an optional `route` through `scripts/route.mjs`, prints the route taken, and writes `logs/check/summary.txt`.
- patterns.md: decline routing, ask until given, a request routed to one of several kinds of work, the join without a failure branch, stamps for agent loops, and bounded loops with no person in them. Parallel children now use neutral names.
- code.md: the pass-through leaf, parameter fallbacks, what `d.get` returns, the form answer shape, triggers assigning only declared outputs, and stand-ins that fail by throwing and are steered only by real inputs.
- testing.md: `route`, engine events as `expect`, one failure path per destination, decline paths, local fakes for outside systems, and a real-agent path that goes through the agent loop.
- criteria.md C6: only loops with no person in them must be bounded.
- The description doc (`../README.md`) gets "Rules only a run checks" and two checklist lines.

Process note: v3 was committed while three evaluators were rerunning `check.sh`. Bash read the half-rewritten script, and two of those runs died with syntax errors. The evaluators reran with a frozen copy. From now on the skill is changed only between iterations.

Engine findings filed after iteration 2: statewalker/statewalker-fsm#309 (parameter defaults are not applied), #311 (a form cannot be pre-filled), #312 (a stand-in reading an undeclared input gets `undefined` silently); a validator warning proposed on #304.

## Iteration 3 (skill v3.1, 2026-12-14)

| Scenario | Total | C9 | Validate / check.sh runs | Wall time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 24 | n/a | 2 / 1 | 2 min |
| s2-incident-runbook | 23 | pass | 3 / 2 | 6 min |
| s3-triage-skill | 22 | pass | 3 / 2 | 14 min |
| s4-code-review-skill | 22 | pass | 4 / 5 | 9 min |
| s5-report-generation | 23 | pass | 2 / 5 | 15 min |
| s6-to-tickets-skill (new) | 22 | pass | 3 / 3 | 7 min |

- **Scores:** the five known scenarios total 114 of 120 (iteration 2: 109, iteration 1: 105). The unseen scenario s6 scored 22 on its first run.
- **Real agents:** every real-agent check passed, the evaluators' own included. Real agents now reach the loops:
  - in s3, a real comment missed the disclaimer and the bounded check sent it back;
  - in s5, real reviewers sent sections back twice;
  - in s6, a real second draft used the quiz feedback.
- **Effort:** every session ran its own real-agent path (step 5b in v4), so `check.sh` runs rose slightly. Validate runs stayed at 2 to 4.
- **Paths:** every path passed on both evaluator copies, with identical outputs.

Points were lost on these findings:

1. **Routes proved less than they seemed** (all six). `route.mjs` dropped a state's re-entry into itself, so an asked-until-given loop never showed. A route could not say a state was skipped or failed, or look inside a child. Many routes also passed on other paths with the same end: in s3, 11 `applied` paths shared one route.
2. **Fakes of outside systems** (s3, s4, s6):
   - Path files held absolute paths.
   - A real agent wrote into the fake tracker.
   - Stand-ins cannot read files, so s3 bundled a JSON mirror of its tracker.
   - `check.sh` could not run a single path, so sessions built sub-folders for the real-agent run.
3. **An agent that writes nothing hangs its state** when every output is optional (s5, engine issue #317).
4. **Source sentences without a step** (s4, s6): ordering sentences ("work the frontier") were mapped out of scope. Notices that do not stop the work, and sources that are agent skills ("ask the user", files for the user's project), had no pattern.
5. **Smaller gaps:**
   - a form can be pre-filled through `ctx.form(id, { default })`, which the skill had not said;
   - a trigger returning `failed` must declare it (P2);
   - a stand-in can read the run's files;
   - two prompts that split one subject must each exclude the other's material;
   - real agents' text that a later step copies verbatim needs a stated shape.
6. **Weak goals** (C5 in s5, s6): some event descriptions name two facts, and some outcomes are not checkable.

Changes in skill v4:

- `scripts/trace.mjs` replaces `route.mjs`.
  - It counts every entry, self-loops included.
  - Route items can be `"!State"`, `"State:event"` or `"root.1/State:event"` (a child).
  - It also checks `visits`, `children`, `files` and `vars`.
  - After all paths, `check.sh` prints `AMBIGUOUS` for a path whose checks also pass on a path that went another way.
- `check.sh <work> [agent] [path…]`:
  - `fixtures/` is copied fresh for every run, `fixtures/setup.sh` runs in the copy, and `$FIXTURES` is replaced in path files.
  - `CHECK_LIMIT` sets the time limit (300 s scripted, 1200 s with a real agent), and `FSM_CLI` sets the CLI.
  - A `NOT ENDED` line comes with the run's current state.
- SKILL.md:
  - step 5 requires no AMBIGUOUS line, and step 5b runs the real agent and reads what it wrote;
  - rule 5 covers an unrouted `failed` in a child, and a `timeout` on agent states in loops (#317);
  - step 1 maps ordering sentences to their step and says how to read an agent skill as a source.
- testing.md is rewritten around the checks, the fakes and the real-agent step.
- code.md:
  - `ctx.form` defaults and `ctx.show`;
  - files export only states;
  - the stand-in's `files.read` with a `text()` helper;
  - how prompts are shaped when a later step copies their text, and when two prompts split one subject;
  - no failure reason after a failed agent.
- patterns.md: a pre-filled form sent back for editing, a form for a person known only at run time (named in the message), notices, and reasons surviving composite exits.
- chart.md: a trigger returning an engine event declares it.
- The evaluator prompt runs a frozen copy of the scripts (`FSM_CLI`) and the real agent on one path. The session prompt pushes to a full ref name.

Engine findings after iteration 3:
- statewalker/statewalker-fsm#317: an agent call that writes no outputs hangs its state when every output is optional.
- A comment on #306: P2 skips code above the first export, so a misspelled event validated; P3 reads `export` inside string literals.
- #311 is closed: `ctx.form(id, { default })` already pre-fills a form.

## Iteration 4 (skill v4, 2026-12-14)

Seven sessions; s7-followup-skill is new (the root `followup` skill: parallel lanes, sequential issues, a bounded merge gate).

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 23 | n/a | 2 / 3 | 4 min |
| s2-incident-runbook | 23 | pass | 2 / 5 | 7.5 min |
| s3-triage-skill | 21 | fail (loop path) | 5 / 5 | 16 min |
| s4-code-review-skill | 23 | pass | 4 / 4 | 11 min |
| s5-report-generation | 23 | fail | 2 / 3 | 9 min |
| s6-to-tickets-skill | 22 | pass | 2 / 3 | 9 min |
| s7-followup-skill (new) | 19 | fail | 2 / 2 | — |

Every scripted path passed in every session and on both evaluator copies (C1, C2, C7 at 3 everywhere). The scores moved to what the scripted runs cannot see. Findings:

1. **Checks that cannot fail.** `!State:event` was compared with state names, so it always passed (s1, s5, s7). Data checks held on every path with the same end (s4, s6). The ambiguity check ignored children (s5). `visits` counted only root states (s5, s7). No check could say a file is absent or look at the fakes after the run (s3, s4, s6).
2. **The real agent writes what the stand-in never does.** A trigger's counter declared as an agent output was written by the real agent, so the trigger's guard never passed and the state hung (s5, s7: both C9 failures). A loop path written for the stand-in's "done" rule had no answer for the real agent's extra round (s3).
3. **The real-agent run broke the record:** it overwrote `summary.txt` (s2, s4, s5, s6), and its `vars` checks pinned stand-in values (s6).
4. **Overfitting:** chart.md's worked example was s1's own domain, and s1 copied it.
5. **Engine facts the skill did not state:** a leaf `timeout` is a duration and unrouted becomes `failed`; `agent.timeout` is milliseconds and fails the agent; a trigger is first evaluated after the handlers and the agent; a child ending on `failed` is a failed child even when routed to its end; a trigger's `failed` is routed in its leaf's own parent; the engine tool `ask`.
6. **Source shapes:** a source that names every end leaves no room for a `cancelled` end on a decline (s2); a form cannot drop an option past a loop's limit (s2); a machine loop bounded by `state:visit` counts visits a person caused (s6); a list of required contents lost items on the way to the step that writes them (s7); sentences that exist for the source's runtime (batches for a context window) (s7).

Changes in skill v5:

- `scripts/trace.mjs`:
  - `!State:event` means no step with that event left that state;
  - `visits` takes `root.N/State`;
  - `files` takes `"!path"` (never written) and `fixtures/<path>` (the run's copy of the fakes, after the run);
  - `forms` checks what a form showed (message or pre-filled value, by ask id and `#n`);
  - a route or visits item naming no state of the library fails;
  - the ambiguity check compares child routes too, and `VACUOUS` reports a `files`, `forms` or `vars` check that every other path with the same end also passes.
- `check.sh`: a run with an agent writes `summary-<agent>.txt`; a full scripted run skips `paths/real-*.json`, the real-agent paths.
- A runnable `example/` (a talk proposal: forms, a send-back loop through a composite, a decision from data) replaces the purchase example in chart.md, code.md and testing.md.
- SKILL.md: required contents mapped item by item; sentences for the source's runtime out of scope; another skill the source calls is agent work, a missing linked document a parameter; a form's answer is never required; a child ending on `failed` is a failed child; `call.files` paths start with `/`; step 4 checks every outcome fact is asked for by the prompt and produced by the stand-in; step 5b names a `real-*` path or "none: no agent states".
- code.md: an agent state declares only what the agent writes (a trigger's counters stay undeclared); the stand-in returns every output a real agent could fill; how an agent fails; trigger order.
- chart.md: both timeouts, untyped outputs, `ask`, where a trigger's `failed` is routed.
- patterns.md: decline routing when the source names every end; the loop limit past a fixed form schema; machine loops count their own tries, reset on entry; reasons worded as facts about the input.
- testing.md: real-agent paths (`real-*`, checks a real agent meets, loops ended by the person); drop checks the end implies; pin looping visits on every path; check outcome-named files.

Engine findings after iteration 4:
- statewalker/statewalker-fsm#323: a send-back reason about a person's answer reaches the next agent visit as "your previous attempt was rejected".
- statewalker/statewalker-fsm#324: validate could warn when an agent state declares as output a variable its trigger assigns.

## Iteration 5 (skill v5, 2026-12-15)

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 22 | n/a | 2 / 1 | 2.5 min |
| s2-incident-runbook | 22 | pass | 3 / 3 | 8 min |
| s3-triage-skill | 22 | pass | 2 / 4 | 15 min |
| s4-code-review-skill | 22 | pass | 4 / 6 | 10 min |
| s5-report-generation | 23 | pass | 2 / 3 | 8 min |
| s6-to-tickets-skill | 22 | pass | 2 / 5 | 10 min |
| s7-followup-skill | 21 | pass | — / — | 15 min |

The total is the same as iteration 4 (154), but every real-agent run passed (6 of 6, against 3 of 6), and the evaluators found no vacuous `!State:event` check, no hung agent loop and no lost record. The scores now turn on fidelity and wording (C3, C5) and on rules the skill stated in two places that disagreed. Findings:

1. **Contradictions inside the skill** (s2, s4, s7): "a trigger never waits on a variable the agent can write" against the stamp an agent returns; "fail by writing nothing" against rule 5's optional outputs; "check the required parts on every path" against `VACUOUS`.
2. **Engine facts still missing:** a reason reaches only states visited before (a first visit gets none: s2, s4); the exact rejection block in an agent's prompt (s2, s5, s6); `ctx.visit` across composite re-entries; JSON outputs; a folder watch with `/*` covers no file read, and a read under a folder watch without it is silently `undefined` (s7, #335).
3. **Checks that still passed a broken run:** a trigger that throws inside a child looked like a routed `childFailed` (s7); a full run deleted the real-agent trace (s4).
4. **Source shapes:** declines when the source names its ends (s1: ends were invented); a person acting in an outside system (s1); a precondition the source assumes ("if not, tell the user to run /setup") that a later step needs (s3, s4, s6); a person outside the run whose reply comes later (s3); an implied check ("blockers first" needs no cycle) (s6); several demands of one stage (s3).
5. **Prompts bent to the stand-in** (s5): a format added so the stand-in could check it was enforced by the real reviewer too.

Changes in skill v6:

- `scripts/trace.mjs`: a path fails when any instance failed on a code error (a trigger or handler that threw, outputs or events the chart refuses); `VACUOUS` covers `forms` and `vars` only (a file's required parts may hold on every path); `real-*` traces are left out of the ambiguity check. `check.sh`: a full run keeps the `real-*` logs.
- SKILL.md: every person the source names is asked or marked out of run; several demands of one stage are one agent's checklist; implied checks are `(engine)` rows; declines go to a named end; Goals for a flat process; `timedOut` goes where `failed` goes; step 4 checks `Write` in the tools of agents that write files and `timedOut` on looping agents.
- code.md: the rejection block and a stand-in regex for it; an agent that can fail has a required output or a status output; a trigger compares the agent's stamp with a counter the agent cannot write; `ctx.visit`; folder watches; P2 inside `assign`; a prompt asks only what the source asks; a stand-in's judgments as a table keyed by its input.
- chart.md: JSON outputs; flat forms; one-fact events for folded declines; imperative descriptions.
- patterns.md: declines; an outside system worked by a person; a reply from outside the run; a precondition a later step needs; who gets a reason; passing a parent's file to a child; a handler, not a trigger, reads shared results.
- testing.md: real-agent loops quote the agent's reasons; `visits` pinning and `0`; one JSON per fake variant chosen by a parameter; failure paths only where honest input fails.
- The harness: `criteria.md` C3 says how declines and runtime-only sentences are judged; s7's batch expectation accepts an out-of-scope row with its reason.

Engine findings after iteration 5:
- statewalker/statewalker-fsm#333: validate could warn when an agent state declares output files but its tools lack `Write`.
- statewalker/statewalker-fsm#335: a trigger reading a file under a folder watch gets `undefined` silently.
- A comment on #323: a state entered for the first time gets no reason.

## Iteration 6 (skill v6, 2026-12-15)

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 23 | n/a | 2 / 2 | 3 min |
| s2-incident-runbook | 23 | pass | 3 / 2 | 7 min |
| s3-triage-skill | 21 | pass | 7 / 5 | 19 min |
| s4-code-review-skill | 23 | pass | 5 / 3 | 8 min |
| s5-report-generation | 24 | pass | 3 / 5 | 11 min |
| s6-to-tickets-skill | 23 | pass | 2 / 2 | 8 min |
| s7-followup-skill | 21 | fail (evaluator's rerun; the session's run passed) | 3 / 3 | 21 min |

Total 158 (iteration 5: 154). Every scripted path passed on both evaluator copies with identical traces (C7 3 everywhere). Five of six real-agent reruns passed; s7's failed because its fake CI fails on its own `main` under Node 22, so the real agent went a different way each run. Findings:

1. **Outcomes and events the trigger does not check** (s2, s4, s6, s3, s7: the C5 point lost in five scenarios): outcomes worded as "X is known" or as how the work went; a trigger checking only that the agent's file exists, then reading an unexpected severity as SEV1; an event promising "green CI" sent with `ci: "red"`.
2. **Rule 1 against the stamp** (s5, s6, s7): rule 1 made every output of a re-visited state optional, code.md asked for one required output, and an agent's other required outputs repeating (`[]` twice) failed the state.
3. **A reason reaches the state that sent it** (s1, s2, s5): a form showed its own send-back reason on its next visit.
4. **Untestable failure routes** (s4): a stand-in could not fail honestly on a missing repository.
5. **Smaller gaps:** a decline that fits no named end (s1); a data decision on an absent parameter never fires (s6); the stand-in `input()` cut JSON at " — " and a session bent a real prompt to it (s6); Markdown in a prompt read as formatting (s3); every route into an end producing that end's artefacts (s3: an override closed an item without its comment); a prompt naming a tool the agent lacks (s3); `VACUOUS` flagging checks that record an end's result (s3); `check.sh <work> <path>` read the path as the agent, and a run of some paths overwrote `summary.txt` (s5).

Changes in skill v7:

- SKILL.md: rule 1 keeps one required stamp on a re-visited agent state; rule 5 names the leaf `timeout` and routing in the leaf's own parent; outcomes are facts a trigger checks in a file or variable; step 1 lists what each end requires, checked on every route into it; a skill the source calls means `Skill` in the agent's tools; step 4: each outcome fact is checked by the trigger; step 5: one path per agent check failing once, unchanged-data repeats only for loops a person drives, `CHECK_LIMIT=90` while iterating, `NOTE` lines do not block.
- code.md: a robust stand-in `input()`; a failing agent writes nothing and its stand-in throws, tested with `$FIXTURES/missing`; the trigger checks the outcome and its event's condition, sending back or failing, never defaulting; verbatim text in a fenced block, no final period, no prompt rule for the stand-in's sake; where `previousReason` is shown.
- patterns.md: declines fitting no end; run-time addressees; "asked until given" counted as a loop; absent parameters watched with `state:visit`; who reads a reason; counters for a person's loop; a child's JSON results; an "Out of scope" section for runtime-only splits.
- chart.md: engine events routed in the leaf's parent and again above (verified: at run time they bubble, but validate warns); the leaf `timeout` for agents.
- testing.md: `NOTE` replaces `VACUOUS`; a reject and a decline told apart by a variable; every route into an end checks its artefacts; run the fakes' own checks before a real run, rerun the real path after changing its code; where the agent's whole result is kept.
- `check.sh`: `check.sh <work> <path>` runs that path scripted; a run of some paths writes `summary-some.txt`.

Engine note: s7's evaluator saw a real agent's progress show `Bash` on a state allowed only `read_data` and `Read`; the adapter passes `--allowedTools` with `dontAsk`, so the call was likely refused, not run (not filed).

## Iteration 7 (skill v7, 2026-12-15 to 2026-12-16)

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Active time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 23 | n/a | 2 / 2 | 4 min |
| s2-incident-runbook | 23 | pass | 2 / 2 | 8 min |
| s3-triage-skill | 22 | pass | 4 / 4 | 48 min |
| s4-code-review-skill | 23 | pass | 4 / 4 | 16 min |
| s5-report-generation | 24 | pass | 3 / 5 | 15 min |
| s6-to-tickets-skill | 22 | pass | 4 / 6 | 13 min |
| s7-followup-skill | 21 | pass (ended as expected; its route check failed: the fake leaked the answer) | 7 / 5 | 38 min |

Total 158 (iteration 6: 158). s3–s7 were stopped by a usage limit for about eight hours. They resumed after `main` was merged in. That merge renamed the engine package to `@statewalker/fsm.process` and changed the heading of the reason an agent gets to "How the previous visit ended". s2 ran before the merge. Its evaluator changed that heading in a copy of its stand-in and found nothing else that differs. The rename cost s3, s4 and s6 one extra validate run each. Every scripted path passed on both evaluator copies with identical traces (C7 3 everywhere), and every real-agent rerun ended on the expected end.

Findings:

1. **Engine fixes made skill rules obsolete.** The fixes are #317 (an agent that writes none of its outputs fails), #309 (parameter defaults are applied), #301/#303 (concurrent CLI calls), #306 (P2 reads only literals in event position) and #312 (stand-ins get `call.inputs`). The skill's rules that no longer apply: the required stamp, parameter fallbacks in code, one CLI command at a time, constants for strings, and the `input()` parser. The stamp also failed agent loops with no person in them and nested loops (s2, s5, s6).
2. **A stale engine fact:** v7 said an absent parameter needs a `state:visit` watch. In fact a trigger is evaluated once per visit, after the visit's handlers and agent, then on every change it watches (`instance.ts`).
3. **Step 5 against testing.md** (s2, s5): "one path per agent check failing once" against "no honest input, no failure path".
4. **An outside effect before its check** (s3): an agent posted to the tracker before its trigger checked the comment, so a retry posts twice. The stand-in never wrote to the fake, so no path could see it.
5. **Fakes that leak the answer** (s7): a flag in a file the agent reads let the real agent predict the failure and go another way. A document the prompt names sat at another path.
6. **Smaller gaps:**
   - A decline was sent to an end a pattern added (s6).
   - Outputs at computed paths (s6).
   - An ordered search over the source's alternatives was not tested past the first (s4).
   - A `files` check took one text per file, and the `vars:` line was cut at 400 characters (s4).
   - A real agent stopped by a usage limit looked like an ordinary failure (s5).
   - The real agent took no loop (s4, s5).
   - 31 paths from "one decline per form" (s3).
   - A step two composites share (s3).
   - Inputs that exist only from the second visit on (s3).
   - Events naming two facts (C5 lost in s2, s4, s7).

Changes in skill v8:

- **SKILL.md:**
  - Rule 1 drops the stamp. An agent fails when it leaves a required output unwritten or writes none of its outputs.
  - Rule 6 is now trigger timing: once per visit, after handlers and agent.
  - `timedOut` gets its own transition.
  - Linked documents are start parameters only when a step works from them.
  - Two facts leading one way are two events.
  - Step 4 checks the prompt files exist.
  - Step 5 asks for the same answer repeated exactly, and one wrong-once stand-in per agent check.
  - "One CLI command at a time" is gone.
- **code.md:**
  - Stand-ins read `call.inputs`, and `input()` is gone.
  - The reason heading is "How the previous visit ended".
  - P2 is described as the validator now reads it.
  - A send-back without a question is asked again.
  - Parameter defaults live in `process.json`.
  - Files at computed paths are covered.
- **patterns.md:**
  - The stamp and `state:visit` advice is gone.
  - A role named after the act for an unnamed actor.
  - A reject and a decline are told apart where forms are drawn.
  - A decline goes only to an end the source names.
  - A parameter asked for only when missing.
  - Check before an outside effect.
  - A step two composites share.
- **chart.md:** inputs that exist only from a later visit are optional.
- **testing.md:**
  - The NOTE text is gone.
  - Exact repeats.
  - One decline per place declines lead to.
  - One path per alternative of an ordered search.
  - `files` takes several texts.
  - Stand-ins make the fake's changes the real agent makes.
  - Fakes hide what decides a case and offer the operations a rule forbids.
  - Where the real agent's reason is.
  - Usage-limit failures and a real agent that takes no loop.
- **Scripts:**
  - `trace.mjs` no longer prints NOTE, accepts several texts per file, and prints `vars` whole.
  - `check.sh` prints a real agent's job errors when its path does not pass.

Engine issues filed after iteration 7:
- statewalker/statewalker-fsm#417: give agent calls the previous visit's reason as a field, so stand-ins stop parsing the prompt heading.
- statewalker/statewalker-fsm#418: `validate` passes a state with an `agent` block but no `prompts/<State>.md`.

## Iteration 8 (skill v8, 2026-12-16)

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Active time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 24 | n/a | 2 / 3 | 5 min |
| s2-incident-runbook | 22 | pass | 4 / 5 | 9 min |
| s3-triage-skill | 23 | pass | 2 / 3 | 17 min |
| s4-code-review-skill | 22 | pass | 2 / 3 | 12 min |
| s5-report-generation | 22 | pass | 4 / 3 | 15 min |
| s6-to-tickets-skill | 22 | pass | 2 / 2 | 12 min |
| s7-followup-skill | 21 | pass | 6 / 8 | 31 min |

Total 156 (iteration 7: 158). The total moved within the evaluators' spread, and the points lost moved from mechanics to fidelity and wording (C3, C5). Every scripted path passed on two evaluator copies with identical traces (C7 3 everywhere). Every real-agent rerun ended as expected, s7's on its first try. Sessions needed fewer validate runs than in iteration 7 (22 against 26). The whole iteration took 31 minutes of wall time.

Findings:

1. **Rule 1 lagged the engine** (s4, s2, s5). Since #304 a required output must change only on a state's first visit; later visits need it present. v8 still made outputs of re-visited states optional. A later visit can therefore pass on the previous visit's file (s2). A file rewritten with the same text counts as nothing written: 3 failed paths in s5.
2. **Impossible stand-in advice** (s3, s6). Stand-ins cannot reach the run's fixtures copy, yet v8 told them to change fakes there.
3. **Agent values come typed by the agent** (s3, s7): a number for a digit string, a SHA in JSON quotes. Real runs failed on correct work twice in s7.
4. **Wrong engine facts:** schema defaults are applied (s6), and form answers are checked against the schema (an evaluator probe).
5. **Missing patterns:**
   - a report for a person who has already decided (s3);
   - items worked strictly one after another, and one chain of steps shared by two kinds of item (s7);
   - a bounded agent review, "after two fix rounds, accept as is" (s5);
   - a person's question inside a spawned child (s7).
6. **Testing gaps:**
   - A loop with no person in it needed no path to its bound (s3).
   - No check that a file lacks a text, so "never touch the parent issue" was untested (s6).
   - Wrong-once paths do not scale to 13 agent states (s7).
   - A real run's log was overwritten by the next run (s7).
   - A schema-breaking answer hung the path until the limit.
7. **Engine:** a declared event that no trigger returns passes validation: #427.

Changes in skill v9:

- **SKILL.md:**
  - Rule 1 now matches #304, plus the same-text rule and a `summary` variable for revisited agents with only file outputs.
  - Agents that write files have `Read`.
  - Called skills: the prompt says how to work without the skill; starting words become `request`.
  - Short fakes are written from the source's description of a linked document.
  - A step only the source's runtime takes maps to a local equivalent.
  - Step 5: fail-only checks; which wrong-once paths come first.
- **chart.md:** defaults are applied; a form's schema is enforced; every declared event is one a trigger can return.
- **code.md:**
  - Agent values are normalised and parsed once.
  - `submit_outputs`.
  - The revision check keeps the last text.
  - Stand-in keys are matched exactly.
- **patterns.md:**
  - Report to the person who decides (the form's `display`).
  - Items one after another.
  - A shared chain of steps.
  - A bounded agent review.
  - Questions inside children.
  - Machine loops bounded at three, and checks before outside effects fail at once.
  - Decline ends when the source has none.
- **testing.md:**
  - A stand-in describes a fake's change in an output file.
  - A bound path for every machine loop.
  - An ordered-search recipe.
  - A failure switch outside the agent's folder.
  - Sizing for the real-agent run.
- **Scripts:**
  - `check.sh` prints `REFUSED` at once for a schema-breaking answer and keeps the previous real-run log.
  - `trace.mjs` checks a form by several texts and a file for absent texts (`"!text"`).

## Iteration 9 (skill v9, 2026-12-16)

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Active time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 24 | n/a | 2 / 2 | 5 min |
| s2-incident-runbook | 23 | pass | 3 / 2 | 12 min |
| s3-triage-skill | 22 | pass | 3 / 3 | 22 min |
| s4-code-review-skill | 24 | pass | 3 / 2 | 13 min |
| s5-report-generation | 23 | pass | 2 / 3 | 11 min |
| s6-to-tickets-skill | 22 | pass | 3 / 5 | 18 min |
| s7-followup-skill | 21 | pass | 5 / 6 | 34 min |

Total 159 (iteration 8: 156), the highest so far.
- **Reruns:** every scripted path passed on two evaluator copies with identical traces, and every real-agent rerun ended as expected.
- **Effort:** sessions used 21 validate runs (22 in iteration 8). Wall time was 34 minutes for the whole iteration.
- **Scenarios grew:** sessions wrote more paths than before (s3 27 against 21, s7 19 against 13), because v9 asks for bound paths and wrong-once paths.
- **Where points went:** almost every lost point is in fidelity (C3: a step the source puts elsewhere) or wording (C5: events naming two facts). Mechanics (C1, C2, C4, C6, C7) were full marks everywhere.

Findings:

1. **v9 overstated rule 1** (s5, confirmed in `agents.ts`). Writing the same text or value again counts as nothing written only when every output of the state is optional.
2. **Agent files at computed paths are undone** (s3, s6). The engine keeps only exact declared paths, so v9's code.md advice failed. Filed as #428 (folder or glob outputs).
3. **code.md contradicted validator rule A2** (s3, s7): v9 said to assign a parsed agent value back to the same variable. A2 was also missing from chart.md's list.
4. **Loops and send-backs:**
   - A person's feedback travelled only as the send-back reason, so a check's send-back overwrote it (s6).
   - A redone child gets no reason (s5).
   - One `previousReason` carried two different reasons on one form (s1).
   - A per-visit variable stayed stale after the loop moved on (s1).
5. **`failed` meant two things** (s2): the trigger's bound and the engine's agent failure, so the next state could not say why.
6. **A soft rule became a hard failure** (s4): "under 400 words" failed the child at the bound.
7. **Testing gaps:**
   - `files` checks match substrings, so `"!# Why"` matched `## Why` (s5).
   - No path could check a child's file (s7).
   - Scripted paths never touch the fakes, so outside effects rest on the real paths (s3).
   - A `fixtures/` check named a value the fake already held (s7).
   - A branch the real agent decides had no recipe (s2).
   - Step 5 and testing.md disagreed on decline paths (s1, s3).
   - No "done when" was checked per kind of item (s7).
8. **Example wording leaked s6's answer** into patterns.md (the notice example).

Changes in skill v10:

- **SKILL.md:**
  - Rule 1 is narrowed to all-optional outputs.
  - Step 1 lists every "done when" per kind of item.
  - Step 5 asks for one decline path per place declines lead to.
  - Copy `example/` out before checking it.
- **chart.md:** A2 joins the validator findings.
- **code.md:**
  - Computed paths are written by a code state from an agent's variable.
  - Parse into another variable (A2).
  - Text compared between two outputs ignores Markdown.
  - `previousReason` carries only another person's words; a re-ask goes in a variable.
  - Per-visit variables are cleared.
- **patterns.md:**
  - The trigger's bound is `checkFailed`.
  - A failure after the source's goal is met ends at success with a note.
  - Soft rules stay in the prompt.
  - Feedback is a declared input.
  - A redone child gets the reason as parameters.
  - Decline ends among several non-success ends, and a pass-through end leaf.
  - The notice example is neutral.
- **testing.md:**
  - Substring matching is explained; anchor headings with `\n`.
  - Real paths cover every outside-effect agent state and check the fake's record.
  - `fixtures/` checks name what the run adds.
  - A recipe for branches the real agent decides.
  - Fakes of linked documents state their choices.
  - A fake variant may be a case folder.
- **Scripts:**
  - `trace.mjs` collects child files as `<instance>/<path>`.
  - `check.sh` prints its usage and restarts under bash when run with `sh`.

## Iteration 10 (skill v10, 2026-12-16)

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Active time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 24 | n/a | 2 / 1 | 4 min |
| s2-incident-runbook | 23 | pass | 2 / 2 | 10 min |
| s3-triage-skill | 22 | pass | 5 / 3 | 19 min |
| s4-code-review-skill | 24 | pass | 2 / 7 | 19 min |
| s5-report-generation | 23 | pass | 3 / 3 | 14 min |
| s6-to-tickets-skill | 23 | pass | 3 / 2 | 12 min |
| s7-followup-skill | 22 | pass | 2 / 3 | 15 min |

Total 161 (iteration 9: 159), the highest so far.
- **Reruns:** every scripted path passed on two evaluator copies, and every real-agent rerun ended as expected.
- **Effort:** sessions used 19 validate runs (21 in iteration 9). s7 took 15 minutes (34 in iteration 9).
- **Leakage:** examples in v10 quoted s2, s3, s4, s6 and s7 sources (Incident, ackWindowMs, "because lanes have no Agent tool"), so some scores are inflated. `overlap.py` now lists five-word phrases the skill shares with each scenario. v11 shares none. s8-onboarding is held out to measure fairly.

Findings:

1. **Rule 1 was still wrong** (s3, confirmed in `agents.ts`): an all-optional agent fails only when it neither changes an output file nor submits an output variable. A submitted variable counts whatever its value, `""` included.
2. **A child that ends on `timedOut` has ended, not failed** (s4, confirmed in `instance.ts`): only `failed` makes a failed child. To fail the parent, route `timedOut` to a leaf that returns `failed`.
3. **Where the skill had no answer:**
   - a fact only an outside resource can show (s4);
   - a decline of a value that feeds one option of several (s4: the review stopped);
   - an approval gate for something unusual (s3);
   - a field only one answer needs (s3);
   - when to send back and when to fail at once (s3);
   - routing in the classifying agent's own trigger, as the example does (s3).
4. **Testing gaps:**
   - Real paths covered 2 of 11 agent states (s7), and nothing said so.
   - A "done when" with alternatives was checked by text another step always writes (s7).
   - No path had parallel children ending differently (s7, as in iteration 9).
   - No path checked a variant (the pull-request case, s3).
   - Wrong-once paths: "many checks" was undefined (s4).
   - A heading on a file's first line did not match `"\n# Title"` (s5).
5. **A leftover agent process** from a stopped run wrote into the next run's home (s3).
6. **Bounded review:** a self-contradicting rule (`accept` at the bound and `limit`), and whether `state:visit` counts per instance (s5).
7. **Wording:** a decision's outcome named the route ("the route is given or missing"), and events joined two facts with "and" (s3, s7).

Changes in skill v11:

- **SKILL.md:**
  - Rule 1 is corrected.
  - Rule 3 lists `read_data`.
  - Rule 5 covers a child's `timedOut`.
  - Step 1 adds a row per moved or left-out sentence.
  - Step 2 says outcomes name facts, and an "and" in an event means two events.
  - Step 4 covers facts only outside resources show.
  - Step 5: wrong-once paths first when there are more than three checks.
- **patterns.md:**
  - One rule at a review's bound; `state:visit` counts per instance.
  - Re-ask notes go in a variable.
  - The bound goes to the source's end, else `failed`.
  - A decline of a one-option value goes on.
  - The approval gate and the field only one answer needs.
  - Send back or fail at once.
  - The router may route in the agent's own trigger.
  - Leaked examples are rewritten.
- **code.md:**
  - Helpers return problems as arrays, never bare strings (P2).
  - Safer JSON parsing.
  - Neutral examples.
- **testing.md:**
  - Branch-per-alternative and parallel-differing paths.
  - Variant checks; a `childFailed` path.
  - A revise round asks for something new.
  - Outside refusals are fake cases.
  - Linked-doc fakes go in `fixtures/docs/`.
  - A git-host fake recipe.
  - One real path through a child's chain.
- **Scripts:**
  - `check.sh` stops processes left in a path's home.
  - In agent mode, `check.sh` prints each agent job's adapter and error, and the agent states no real path ran.
  - `trace.mjs` matches a heading on a file's first line.

## Iteration 11 (skill v11, 2026-12-16)

| Scenario | Total /24 | C9 (real agent) | Validate / check runs | Active time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 24 | n/a | 2 / 1 | 4 min |
| s2-incident-runbook | 23 | pass | 3 / 5 | 11 min |
| s3-triage-skill | 21 | pass | 3 / 3 | 20 min |
| s4-code-review-skill | 23 | pass | 2 / 3 | 15 min |
| s5-report-generation | 24 | pass | 2 / 3 | 11 min |
| s6-to-tickets-skill | 22 | pass | 3 / 3 | 12 min |
| s7-followup-skill | 22 | pass (after a check.sh fix) | 2 / 5 | 25 min |
| s8-onboarding (held out, new) | 21 | pass | 3 / 5 | 18 min |

Total for s1–s7: 159 (iteration 10: 161).
- **Leakage removed:** v11 shared no five-word phrase with any scenario. The two-point drop is within run-to-run noise (s3 21 against 22), and the iteration 10 scores were inflated by leaked text.
- **Held-out s8 scored 21 on its first run.** That compares with s3 and s7 when they were new (20 and 19). Its sessions hit gaps no earlier scenario had: absolute deadlines, a cancel allowed at any point of a phase, an end the source limits in time, and children cancelled when their spawning state exits.
- **Reruns:** every scripted path passed on two evaluator copies with identical traces.

Findings:

1. **`check.sh` read an agent's text as the CLI's** (s7). A reviewer's sentence "Stale merge refused: …" matched the refusal grep and stopped a working real run. All end and refusal greps are now anchored to the CLI's own lines.
2. **Engine bugs filed:**
   - validate crashes without naming a state on a `null` agent input (#434, s3).
   - A form cannot be addressed to the person who answered an earlier one (#433, s2).
3. **Engine facts confirmed in source and now documented:**
   - A step without a reason clears `previousReason` for every state it leaves (s1).
   - A form's `message: undefined` keeps the chart's message (s5).
   - `enum` takes strings only (s8).
   - A spawning state's children are cancelled when it exits (s8).
4. **Patterns the skill lacked:**
   - **Time:** absolute deadlines (s8); cancel at any point of a phase (s8).
   - **Ends:**
     - an end the source limits in time (s8);
     - an end named for an act nobody did (s1);
     - an end after a partial outside effect (s6);
     - a check failing inside a child (s4).
   - **Answers and asks:**
     - an optional step that depends on the caller's history (s6);
     - a value set (s6);
     - an answer feeding an earlier step (s4);
     - a setup check (s4);
     - items picked from a list (s5);
     - a direct choice that is also flagged (s3);
     - an outside reply the work returns from (s3);
     - who asks a person is never a runtime split (s7).
5. **Rules that contradicted each other or misled:**
   - `checkFailed` "to the root's `failed`" (s2, s4, s5, s6);
   - step 5 against testing.md on which loop paths (s3, s4);
   - the unchanged-revision check against a person's repeated feedback (s6);
   - "visits at any depth" for children (s7);
   - two spellings for a child's form (s7);
   - a free-text word search as a check (s4);
   - a blank-text check that added loops (s1).
6. **Testing gaps:**
   - `forms` checks could not assert absence and passed on the base message (s1, s2);
   - `vars` checks that every path passes (s1);
   - how a path answers an agent's `ask` (s3);
   - files a later visit overwrites (s7);
   - the fakes' folder name leaked to the real agent (s6);
   - a missing prompt passed validate (s2, s6);
   - real summaries overwrote each other (s8).

Changes in skill v12:

- **SKILL.md:**
  - Every "otherwise" gets a route.
  - Outcomes carry facts later steps rely on.
  - Prompts say to read before rewriting.
  - The `failed` and wrong-once path counts agree with testing.md.
- **chart.md:**
  - Blank-text checks only where a choice needs the field.
  - `enum` takes strings only.
  - Spawning states cancel their children on exit.
- **code.md:**
  - When `previousReason` clears, and what `message: undefined` shows.
  - A person's revision needs no change check.
  - Verdicts outside the allowed values.
  - Values a trigger computes stay out of outputs.
  - Checks read fixed forms, on declared outputs.
  - Missing-resource stand-ins key on the last path segment.
- **patterns.md:** every pattern in finding 4, and one `checkFailed` route (the root ends on `checkFailed`; a child may fail instead).
- **testing.md:**
  - `!text` in form checks and base-message pitfalls.
  - `vars` checks that tell paths apart.
  - `agent-ask-<n>`.
  - Child visits.
  - Files overwritten by later visits.
  - Outside effects pinned through variables.
  - A real path into a child's loop.
  - Variant checks.
- **Scripts:**
  - `check.sh` anchors its end and refusal greps.
  - It stops on `MISSING PROMPT`.
  - It copies the fakes to a neutral `world/` folder.
  - It replaces `"$NOW+<ms>"` in path files.
  - It keeps one real summary per path.
  - `trace.mjs` takes `!text` in `forms` and either spelling of a child's form.

## Iteration 12 (skill v13, 2026-12-16)

v13 is v12 shortened by 16% (11,589 to 9,726 words) with the same rules: a sub-agent cut it, a second agent compared it with v12 rule by rule, and the 8 rules it found dropped or narrowed were put back. This iteration checks that the shorter text holds the scores.

| Scenario | Paths | Real agent | validate + check runs | Minutes | Score | i11 (v11) |
|---|---|---|---|---|---|---|
| s1 purchase request | 12/12 | none (no agent states) | 2 + 3 | 5 | 23 | 24 |
| s2 incident runbook | 12/12 | pass | 2 + 3 | 10 | 23 | 23 |
| s3 triage skill | 21/21 | pass | 3 + 2 | 18 | 23 | 21 |
| s4 code review skill | 16/16 | pass | 2 + 3 | 15 | 24 | 23 |
| s5 report generation | 8/8 | pass | 2 + 4 | 12 | 23 | 24 |
| s6 to-tickets skill | 14/14 | pass | 2 (+3 inside check.sh) + 3 | 13 | 22 | 22 |
| s7 follow-up skill | 18/18 | pass | 4 + 9 | 41 | 23 | 22 |
| s8 onboarding (held out) | 15/15 | pass | 2 + 6 | 27 | 21 | 21 |

s1–s7: 161 (i11: 159); s8 unchanged at 21. Every session passed every path at its end, and every real-agent check passed. The shorter skill holds.

Findings:

1. **Wording (C5) is the most frequent deduction** (s1, s2, s5, and s8): descriptions written as statements, an outcome false on some routes (an appendix written only when notes remain), events joining two facts with "or".
2. **Path volume.** The failure-path rules (a wrong-once path per check, a failing path per check, a bound path per loop, a `childFailed` path per route) piled up near-duplicate paths in s3, s4 and s6.
3. **Facts the skill left out or had wrong**, each verified in the engine source:
   - the form schema also takes `maximum`, `maxLength` and `format` (shown, not checked) (s8);
   - the watch key `shared:/<folder>/*` (s7);
   - the shape of `answeredBy` (s2);
   - a child started again with other parameters under the same key replaces the running one (s8).
4. **Patterns missing:**
   - an order between parallel children (s7);
   - a review that accepts the work at its bound (s5);
   - "at any time" rules (s3, the one C3 deduction);
   - cancel on every long-lived leaf, agents and other people's forms included (s8);
   - a failure after the goal is met (s2);
   - the decline of an optional ask, or of a form whose only ends are outside effects (s3, s4);
   - outputs of per-item loops naming their item, and an honest "nothing new" needing an optional output (s7).
5. **Real agents invent facts** a reviewer asks for (s5: gateway endpoints and metric names) when the prompt does not limit them to their inputs.
6. **Tooling:**
   - no way to put a fake command on the agent's `PATH` (s6);
   - a real path's checks met the fake's spelling only after a 7-minute real run (s7);
   - the `!` of a form check went on the key (s2, s5).

Engine issue filed: #436 (validate is silent when a handler reads a variable its state does not declare).

Changes in skill v14:

- **SKILL.md:**
  - Step 3 ends with a re-read of every description, outcome and event.
  - Named arguments become their own parameters.
  - `WebFetch` for a URL.
  - Optional outputs for an honest "nothing new".
  - The real summary's file name.
- **chart.md:**
  - Imperative examples for a person's step and a pass-through.
  - The full schema keywords.
  - Re-spawning with other parameters.
- **code.md:**
  - `answeredBy`.
  - A stand-in reads its input files and tells a check's reason from a person's by a fixed prefix.
  - A reviewer's fix request needs the unchanged-file check.
  - Writer and reviewer prompts stay within their inputs.
  - Renamed values are named downstream.
  - `shared:/<folder>/*`.
- **patterns.md:** every pattern in finding 4, accept-at-bound, a setup check stays where the source puts it, and cancel forms with an id each.
- **testing.md:**
  - Failure paths capped: checks failing at once share one path per end; at most three wrong-once paths; one path may serve two rules; checks of different states share a wrong-once path.
  - "Same way" for declines defined.
  - A whole round repeated in person loops.
  - A path inside a loop path told apart by `visits` and a refused step.
  - Accumulated rows pinned.
  - A real path dry-run with stand-ins.
  - `!` on the text.
  - Form-only children list `childFailed` untested.
- **check.sh:** `fixtures/bin/` is first on the run's `PATH`.

Criteria: C8 now counts only validate runs made directly (check.sh's own do not count), as most sessions already did.

v14 is 10,374 words; `overlap.py` finds no scenario text in it.

## Iteration 13 (skill v14, 2026-12-16)

v14 added the iteration 12 findings to v13: the step-3 re-read, capped failure paths, the patterns that were missing, and `fixtures/bin/` on the run's `PATH`.

| Scenario | Paths | Real agent | Score | i12 (v13) |
|---|---|---|---|---|
| s1 purchase request | 13/13 | none (no agent states) | 23 | 23 |
| s2 incident runbook | 13/13 | pass | 23 | 23 |
| s3 triage skill | 17/17 | pass | 24 | 23 |
| s4 code review skill | 14/14 | pass | 24 | 24 |
| s5 report generation | 12/12 | pass | 23 | 23 |
| s6 to-tickets skill | 9/9 | pass | 21 | 22 |
| s7 follow-up skill | 15/15 | pass | 22 | 23 |
| s8 onboarding (held out) | 15/15 | pass | 22 | 21 |

s1–s7 total 160 (i12: 161); s8 is up 1, to 22, its first gain since i11. Every path passed, and every real-agent check passed. The capped failure-path rules cut the path counts: s3 went from 21 to 17 paths, s6 from 14 to 9, and s7 from 18 to 15.

Findings:

1. **The skill had an engine fact wrong.** It said `d.get` on a folder pattern gives the listing. The engine reads a file named `*`, so a wait never fired (s7). The listing comes from `d.list(folder)`.
2. **The skill contradicted itself:**
   - agent steps with no code against a withdraw form opened beside the agent (s8);
   - where withdraw paths are required (s8);
   - `childFailed` routes for form-only children (s8);
   - a test may not name pre-filled text (s3).
3. **Gaps the stand-ins could not show.** The stand-ins mirror the author's reading. An action the source gives to nobody (s7: "findings become new issues") passed all 15 scripted paths, and only the real agent showed that no state did it. A child order that only checks a file exists lets a later child go on after an earlier one failed (s7).
4. **Facts left out:**
   - a re-asked form's outputs must be optional (s7);
   - a reject's reason is in `comment`, a decline's in `answer.reason` (s3);
   - `agent.timeout` must be a number, or it is silently ignored (s8; engine issue #438);
   - a fake prints what the real tool prints when piped (s7);
   - the real-agent time limit grows with the number of agent states (s7).
5. **Leaks.** `overlap.py` only checks multi-word phrases, and the evaluators found single scenario words in the skill's examples. s2's and s6's vocabulary was in code.md and patterns.md, and s7's release-order case was almost word for word in patterns.md. All of them are neutralised in v15. Two of the three scenarios, s2 and s6, scored the same as or lower than in i12, so the leaks did not raise those scores.
6. **Wording (C5)** is still the most frequent deduction: events that join two facts, and outcomes that are false on some routes.

Changes in skill v15:

- **SKILL.md:**
  - Rule 5 does not route `failed` or `timedOut` where nothing can fail.
  - Step 3 checks the root's outcome against every end, names value and threshold in a decision's outcome, folds a reject and a decline into the fact they share, and lists each action the source assigns as a `Goals` bullet naming who does it.
- **chart.md:**
  - The approval answer's shape.
  - `minLength` passes text made of spaces.
  - `agent.timeout` as a number, and only when slow means failed.
  - A restart spawns every child under the same keys.
  - The two declarations of an engine event do not clash.
- **code.md:**
  - `d.list` for folder listings.
  - A CLI run answers as `user`.
  - An absent optional file reads as empty text.
  - Source-set loops count only real fix requests, with a `bounces` cap on invalid or unchanged rounds.
  - The writer clears the reviewer's variables.
  - Ids parsed whether they come as numbers or as strings.
  - Scratch clones go in the run folder.
- **patterns.md:**
  - One decline value per form.
  - A confirm-reject with no choice form goes to the non-success end.
  - Capability branches are routed both ways.
  - "At any time" is judged after the last setter.
  - Agent leaves may open forms.
  - Withdraw paths by kind.
  - A child order reads the earlier child's status.
  - Re-asked forms have optional outputs.
- **testing.md:**
  - Declines that reach one end share a path.
  - A real path's dry run may fail on checks of the fake.
  - The real path takes the main chain when nothing honest forces a loop.
  - Bound paths per loop with no person.
  - A failing path after an agent that changed an outside system.
  - `route` pins for parallel children.
  - Fixed fake ids.
  - Child ids count restarts.
  - Fakes print what the real tool pipes.
- **check.sh:** the real-agent limit is 600 s plus 300 s per agent state.

Criteria: C8 no longer counts the step-2 validate run that is expected to report only P1.

v15 is 11,220 words, 8% longer than v14. `overlap.py` finds no scenario text in it.

## Iteration 14 (skill v16, 2026-12-25)

v16 folded in the conclusions of the theater model (`../theater-model.md`):
- **A `Cast` in the mapping:** every role, each state's participants and each event's initiator.
- **Script versus binding:** the chart names roles, never people.
- **Initiators:** carried by each form's `addressee.roles` and each event's description, since the engine has no initiator field on a transition.
- **Canovaccio prompts:** a prompt fixes the entrance and the artifacts of the exit, and leaves the work between to the agent.
- **Failures of the run versus failures in the story:** `failed` and `timedOut` carry no domain wording.
- **The example:** it declares its roles.

The evaluators were also asked to check the cast rules, under C3 (fidelity) and C5 (goals and events).

| Scenario | Paths | Real agent | Score | i13 (v14) |
|---|---|---|---|---|
| s1 purchase request | 8/8 | none (no agent states) | 22 | 23 |
| s2 incident runbook | 10/10 | pass | 23 | 23 |
| s3 triage skill | 19/19 | pass | 22 | 24 |
| s4 code review skill | 20/20 | pass | 23 | 24 |
| s5 report generation | 10/10 | pass | 23 | 23 |
| s6 to-tickets skill | 10/10 | pass | 22 | 21 |
| s7 follow-up skill | 10/10 | **fail** | 20 | 22 |
| s8 onboarding (held out) | 13/13 | pass | 22 | 22 |

s1–s7 total 155 (i13: 160); s8 is unchanged at 22. Every scripted path passed. The sessions were much faster than before: 4 to 29 minutes, 2 to 4 validate runs, and `check.sh` passed on the first full run in every scenario.

**The drop is mostly in the measurement.** Every scenario lost its C5 point to the new sender rule. The evaluators checked each event description for its sender, and the skill gave wording only for people and the engine. So the events sent by agents, checks, data decisions and handlers came out as file facts with no sender. Under the old reading C5 would have scored as in i13.

The cast itself worked. Every session wrote a complete `Cast` section, the charts named roles only, and every form was addressed to its initiator. No `FRICTION:` line was about the cast, and no validate run was spent on it.

Findings:

1. **The skill was wrong about the validator:**
   - Step 2's done-when said "only P1 errors", and step 4 said validate does not check prompts. Validate reports A3 for every agent state without a prompt. Seven of eight sessions logged this.
   - P11 (a handler reads a variable it does not declare) was missing from the list of findings (s1, s3, s5).
2. **The sender rule had no wording for half the senders** (all eight scenarios, C5). Three more gaps:
   - events sent by two roles (s2 `noAck`, s8);
   - senders the source does not name (s8, a passive sentence);
   - Cast rows that drifted from the chart (s6).
3. **A real-agent failure the stand-ins could not show** (s7, C9 fail):
   - A gate shared by two callers had a "merge after the fixes" exit with no fix step on one caller's side.
   - A later state read an earlier copy of a value the fix loop had rewritten.
   - No loop went round twice on any path.
   - The judge's check accepted the prompt's own placeholder.
4. **Rules only the prompt carries are broken by the real agent** (s6: a horizontal ticket, in both real runs; s4: headings inside a report copied verbatim).
5. **`failed` had two meanings** (s3). code.md let a trigger send `failed` for a checked failure, while rule 5 says `failed` is the engine's.
6. **Forms that do not show what they ask about** (s1): reviewers approved a request they were never shown, and the scripted answers never notice.
7. **Smaller gaps:**
   - a repeated round with the same reason makes a deterministic stand-in write the same text, which the unchanged-file rule reads as no revision (s2);
   - the stand-in's `ask` tool was undocumented (s3);
   - a parallel child failing while its siblings succeed had no default end, and a sibling cancelled at a timing-dependent moment could not be pinned (s4, s5).
8. **Engine:** a regular expression after an `if`/`while`/`for` header is read as a division by the code scans, so the exports after it go missing (statewalker-fsm #526, from s7). The skill's own parse snippet tokenizes correctly in isolation, but it no longer uses a regular expression.

Held out (s8), recorded and not put into the skill:
- dates a person types into a form;
- "at most two rounds";
- a decline inside a parallel child;
- withdrawing while an agent works.

Changes in skill v17:

- **SKILL.md:**
  - The step-2 done-when allows A3, and step 4 says A3 disappears once the prompts exist.
  - The `Cast` absorbs the list of people (`out of run` included).
  - What two roles can send is two events; a person's answer and decline of one form may share one.
  - An unnamed sender is the role that would report it, marked `(assumed)`.
  - Step 3 checks each event's sender against the Cast.
- **chart.md:**
  - Sender wording for people, agents, checks, data decisions and handlers.
  - The engine's `failed`/`timedOut` say only that the work failed or ran out of time.
  - A3 and P11 in the validator findings.
- **code.md:**
  - `failed` only when another try cannot do better (a sendback otherwise); a failure the source names is its own event.
  - An output pasted under a heading has none at or above that level, checked by its trigger.
  - Later states read a looped value from the variable the loop rewrites.
  - Format checks reject the prompt's placeholder.
  - Stand-ins: the `tools` in `Call` and the `ask` example; a repeated reason gets text that follows it, never a counter.
  - The parse snippet without a regular expression.
- **patterns.md:**
  - A form shows the work it asks about.
  - A rule no trigger can judge is carried by a returned per-item fact or a reviewer's checklist.
  - A child ending without its result ends the parent on the non-success end naming the missing part; a cancelled sibling is never pinned.
- **testing.md:**
  - Every loop goes round twice on some path.
  - Each caller of a shared composite gets a path through each exit that carries work to do afterwards.
- **example:** event descriptions name their senders.

v17 is 12,099 words, 5% longer than v16. `overlap.py` finds no scenario text in it.

## Iteration 15 (three shortened variants of v17, 2026-12-25)

Three sub-agents each shortened v17 (12,100 words, all read by every session) with one strategy. Each variant is in `.claude/skill-variants/<a|b|c>/`.
- **A** compressed in place: 8,320 words, all read.
- **B** disclosed by branch: SKILL.md plus an always-read core, then one file per kind of stage (people, agents, children, outside, waits, shapes). It is 8,270 words in all; a simple source reads about 4,100 and a complex one about 7,700.
- **C** was example-led: 6,900 words of prose, plus an example library of 4,000 words that every session read.

Each variant ran on s3, s5 and s7, nine sessions in all. The sessions were evaluated as in iteration 14, against the variant they followed, and each `skill` finding names the full-skill rule a variant dropped.

| version | s3 | s5 | s7 | total |
|---|---|---|---|---|
| v16 (iteration 14) | 22 | 23 | 20 (real agent failed) | 65 |
| A | 22 | 22 | 22 | 66 |
| B | 22 | 23 | 22 | 67 |
| C | 22 | 23 | 21 | 66 |

All nine real-agent runs passed. Every variant scored at least as well as the full skill with 30 to 60% less reading, so most of v17's length did not carry its score.

**Rules lost in the shortening**, found by the evaluators and restored in the hybrid:
- A: the reviewer-loop phrases of the real-agent section, "one place covering only some routes is a gap", and the rule that bound paths are always required.
- B: whose trigger clears a reviewer's outputs, A2's remedy beside A2, and the example of a decline earlier than the cancel window.
- C: "`failed` only when another try cannot do better", "an empty note every same-end path holds tells nothing apart", and how a leaf returning `failed` declares and words it.

**Errors found in v17 too:**
- a failed child's job is `{ status: "done", outcome: { status: "failed" } }`;
- the heading anchor `"!\n# Why"` checks absence;
- a round limit forcing an acceptance was folded into the reviewer's `accepted`;
- the approval answer is `approve`, not `accept`;
- the `agent.timeout` claim was stale (#438 is fixed; A5 checks the value);
- check.sh flagged composites with an `agent` block.

**Test setup:** a real agent's `gh` call without `-R` resolved to the enclosing checkout's repository (s7 B). check.sh now sets `GIT_CEILING_DIRECTORIES`.

## Iteration 16 (skill v18, the hybrid, 2026-12-26)

v18 merged the variants:
- B's structure;
- for each rule, the shortest wording among A, B and C;
- C's example library behind branch pointers, so only the branches that need it read it;
- every iteration-15 finding.

A simple source reads 2,941 words, a complex one 8,221; the example adds 4,617, read in parts.

check.sh gained three changes:
- a warning for chart keys `MAPPING.md` lacks;
- `GIT_CEILING_DIRECTORIES` for agent runs;
- no prompt demanded of a composite.

| scenario | v16 (iteration 14) | v18 | C9 |
|---|---|---|---|
| s1 purchase request | 22 | 23 | none |
| s2 incident runbook | 23 | 24 | pass |
| s3 triage skill | 22 | 21 | pass |
| s4 code review skill | 23 | 23 | pass |
| s5 report generation | 23 | 23 | pass |
| s6 to-tickets skill | 22 | 22 | pass |
| s7 follow-up skill | 20 | 24 | fail |
| s8 onboarding (held out) | 22 | 20 | pass |

s1 to s7 total 160 (iteration 14: 155) with about a quarter of the reading for a simple source. Sessions took 5 to 46 minutes.

s7's C9 failure was the fake's. The release workflow ran on Node 22, whose npm never attempts trusted publishing, and `npm ci` ran with no lockfile. The real reviewer was right to block the release, and the process carried the refusal correctly (Park, the report, the `ready-for-human` label).

s8 lost two fidelity points to three cancel ends where the source names one: the "two senders, two events" rule multiplied declines. It also lost a path, because a form's typed date cannot drive a test deadline (held out, s8 only, as in iteration 13).

**Findings that drove v19:**
- **Events (C5, s1, s3, s4, s5, s8):** the commonest loss was events joining two facts with "or".
- **Ends:** distinct results the caller acts on collapsed into one end and a variable (s3, high).
- **Invented steps:** a form for "tell the user to run X" (s3), and an agent-skill source's one agent split into three roles (s6).
- **Conflicting test rules:** the bound path per loop (s3), the `childFailed` pinning (s4), and three tries against the one re-read of an effect state (s3).
- **MAPPING.md:** it drifted from the chart, and its rows claimed path checks the path files lacked (s4, s6).
- **Smaller gaps:**
  - round keys for re-spawned children, and the join on this round's keys (s5);
  - who sends a handler's or join's event (s5);
  - the step order of the Cast's senders (s2);
  - a window to answer, else the next person (s2);
  - release fakes a reviewer reads (s7);
  - what to do when a real run ends elsewhere (s7).

**v19:**
- **Events:**
  - "An event is one fact" (chart.md);
  - the Cast's two-senders rule applies within one state, one role may send many events, and roles split only where the source names separate actors;
  - senders are added at step 3.
- **Ends:**
  - distinct results get distinct ends;
  - several causes of one source end share it with a `status`;
  - a new cancel end only when the source names none;
  - the example's declines follow this.
- **Notices:** a setup the source asks for first ends on a named end, never a form. A narrowing is recorded.
- **Tests:**
  - one bound path per shared check;
  - for `childFailed`, pin the failing child and nothing of its siblings;
  - the effect-state exception;
  - every bounded loop is left once by its normal exit after a round.
- **`check.sh --mapping`** (`scripts/mapping.mjs`, runs before validate): it lists chart keys missing from `MAPPING.md`, rows citing path files or checks that do not exist, and `files` checks the path does not make. Step 3's done-when uses it.
- **Engine fact corrected:** a spawn repeating a key starts nothing unless that child was cancelled, so later rounds key by `ctx.visit`, spawn only the items redone, and join on `pending`.
- **Release fakes:** every step of a workflow or release file a reviewer reads is run once.
- **A real run ending elsewhere:** classify it as fake, process or agent, and act on that.

v19 is 3,027 words for a simple source and 8,543 for a complex one, 3% and 4% above v18. `overlap.py` finds no scenario text.

## Iteration 17 (skill v19, 2026-12-26)

| scenario | v18 (iteration 16) | v19 | C9 |
|---|---|---|---|
| s1 purchase request | 23 | 23 | none |
| s2 incident runbook | 24 | 23 | pass |
| s3 triage skill | 21 | 22 | pass |
| s4 code review skill | 23 | 22 | pass |
| s5 report generation | 23 | 24 | pass |
| s6 to-tickets skill | 22 | 23 | pass |
| s7 follow-up skill | 24 | 21 | pass (v18: fail) |
| s8 onboarding (held out) | 20 | 22 | pass |

- **Totals:** s1 to s7 come to 158 (v18: 160); all eight to 180, the same as v18. Every real-agent check passed, against six of seven for v18.
- **Size:** v19 reads 3% more words than v18 for a simple source and 4% more for a complex one.

**Where v19 helped:**
- **s8 (held out):** it regained the two fidelity points v18 lost. The chart has one source cancel end with a `status` per cause, and the required date is required again.
- **s3:** the missing-setup step is a notice end, not a form, and one bound path per shared check cut its paths from 28 to 22.
- **s7:** its real run reached the main end after the session classified the first failure (fake wrong, process wrong) and fixed both.

**Where it lost:**
- **s7 (−3):**
  - the gate moved into the child with no `MAPPING.md` reason;
  - events joining facts with "and";
  - a real run lost to a fake the rule says to try first, because that rule was buried mid-bullet.
- **s2, s4 (−1 each):** event wording, again.

The commonest C5 loss is unchanged: events joining two facts with "or" or "and", in six of eight scenarios, despite v19's explicit rule. A written rule has not fixed it; v20 should make the tool flag it.

**v19 defect:** `check.sh --mapping` at step 3 reports `no path file` for rows naming paths that step 5 writes, so step 3's done-when cannot be met as written. Every session noticed it and went on, at the cost of an extra lint run. A second mapping bug made check keys after "path `x`" read as path names.

**Engine:**
- the claude adapter leaves `outcome.call.summary` undefined, although agents.md pointed at it;
- the validator does not flag trigger-assigned variables the chart never declares;
- a route step naming a child state without its `root.<n>/` prefix gets an unhelpful message.

**v20 will:**
- make the tools carry the recurring rules:
  - a lint on " or " in event descriptions, and on check events worded as a person's act;
  - `--mapping` skipping path files at step 3;
  - root ends each needing a Goals line;
- settle the conflicting end rules by the caller's next act;
- move the release-file dry run into agents.md 5b's done-when;
- and pay for this by cutting prose the tools now enforce, aiming at v18's size.
