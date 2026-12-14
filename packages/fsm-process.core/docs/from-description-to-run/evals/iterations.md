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
