# Evaluation: i12 / s4-code-review-skill

I reran everything on two copies (`eval-i12/s4-code-review-skill/a` and `b` in the evaluator's scratchpad), using a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
|---|---|---|
| C1 | 3 | check.sh's `validate.txt`: `valid: CodeReview, SpecReview, StandardsReview`, with no warnings. Build succeeded (`build.txt` lists all three hashes) and no prompts are missing. |
| C2 | 3 | `check.sh a`: 16/16 PASS and no AMBIGUOUS. Every end and loop in expectations.md has a passing path: `reported` (full-issue and others), bad fixed point → `unresolved` (unresolved.json), empty diff → `emptyDiff` (empty-diff.json), no spec → Spec skipped (no-spec.json: `children.SpecReview: 0`, `pending: ["standards"]`), and the ask-for-spec loop until given or declined (spec-asked.json: AskSpec 5 visits, FindSpec 4; spec-declined.json). |
| C3 | 3 | MAPPING.md covers every sentence of the source, one row each (rows 1–19). Its moved and out-of-scope sentences give reasons ("in the foreground" is the source's runtime). The chart matches MAPPING.md (CodeReview/process.fsm.json transitions). Every addition is sanctioned by the skill and recorded in RESULT.md: the `cancelled` end for the declined fixed point, `checkFailed`/`childFailed` for the bounded checks, and AskTracker's form, which follows the notice pattern. The smell baseline is pasted in full (StandardsReview/prompts/Review.md). |
| C4 | 3 | The three people's steps are `asks`. Routing is data triggers (CheckFixedPoint, CheckTracker). Both axes are spawned children started in one handler (`Reviews` with keys `standards` and `spec`). The real run shows them in parallel: root.1 and root.2 Review jobs started 1 ms apart (`startedAt` 1797427688873 and …874). Agent states declare `Bash`/`Read`, plus `Write` where they write a file (FindSpec spec.md, Review report.md), and each has a timeout and a scripted stand-in. Results reach the parent through `shared:reports/<axis>.*`. The repository is the start parameter `repo`, used by every prompt and stand-in. |
| C5 | 3 | Descriptions are imperatives and outcomes are checkable (for example "review.md holds ## Standards … and a summary line …"). MAPPING.md "Goals" ties each root fact to its children. Minor: `Pin.failed` and `FindSpec.failed` describe only the trigger's cause, not the agent failure that also sends them (finding below). |
| C6 | 3 | Triggers read only their watch keys (`Reviews` reads `job:<key>` under `job:*`). The only import is `@statewalker/fsm.process/triggers`. Spawn keys are fixed. Publish writes with a version and only when the content changed, and Aggregate is deterministic. The three loops without a person are bounded by `state:visit >= 3`: FindStandards and both Review triggers. |
| C7 | 3 | I ran copies a and b one after the other and compared each path's trace (end, steps, visits, children, files, forms, vars, errors), with home paths and ids normalised: all 16 were identical. |
| C8 | 3 | LOG.md: 2 validates by hand and 3 check.sh runs (15/16, caused by a wrong path expectation, then 16/16, then the real run PASS). No dead end, about 15 minutes. |
| C9 | pass | `check.sh a claude real-issue` → `PASS real-issue (reported)`, with all 5 agent states (Pin, FindSpec, FindStandards, both Reviews) run by `claude`. The outputs match the outcomes. review.md has `## Standards` (4 hard violations, each citing CONTRIBUTING.md or docs/style.md word for word, and 3 `possible …` judgement calls) and `## Spec` (missing Retry-After and logging, `GET /debug` as scope creep, blocked attempts counted). Its summary gives a count and the worst issue per axis (Standards 7, Spec 4). spec.md is issue #12, fetched through the tracker doc. The fake repository was left clean (`git status` empty). |

**Total: 24 / 24. C9: pass.**

## Expectations

- Sequence (pin, spec, standards, two reviews, aggregate): met. The tracker check sits after Pin, as MAPPING row 4 explains.
- Parallel children, each an agent state with its own prompt, with the smell baseline reaching Standards: met.
- Skipping Spec is a branch: met. `Reviews` spawns only `standards`, and Aggregate writes "No spec available …".
- No merging or reranking: met. Aggregate copies both reports verbatim with code.
- Git read by agents with Bash/Read declared: met.
- Ends: reported, unresolved, emptyDiff, no spec, the ask loop: all present and passing.
- The repository is a start input (`repo`): met.

## Path checks

Each path pins what makes it distinct, and check.sh printed no AMBIGUOUS:
- The three `childFailed` paths differ by instance and visits (root.1 Review 3 visits, root.2 Review 3, root.1 Review:failed with no GiveUp).
- `rough` pins all three wrong-once rounds with `visits`.
- `spec-asked` pins the form notes per visit (`forms.spec#2…#5`).

The `vars`/`forms` checks are not vacuous: `cancelled.status` and `empty-diff.changedFiles` sit on paths that are the only ones with their end. The stand-in-specific counts in `full-issue` ("2 findings") hold only for the scripted run, which is intended. `real-issue` rightly checks only structure.

## Findings

1. **skill (medium), SKILL.md line 54.** "Words it starts with … are a start parameter `request`" misfits sources that read named arguments. LOG: "FRICTION: the skill says the source's opening words are a start parameter `request`, but this source's arguments are a fixed point and a spec path…". Fix: make each named argument its own optional start parameter, and keep `request` for free-text requests.
2. **skill (medium), reference/patterns.md "Declines".** There is no rule for declining a form whose answer feeds only one of several outputs (AskSpec). LOG: "FRICTION: patterns.md \"Declines\" gives no rule for a decline of a form whose answer is optional to the source's outcome…". Fix: add a rule that such a decline goes on without that branch, sets a status variable and is noted in the output.
3. **skill (medium), reference/testing.md lines 41–44.** The path-count rules gave 16 paths for a 5-stage source, and the skill does not say whether wrong-once rounds may share a path. LOG: "FRICTION: … It is not clear whether checks may share a wrong-once path. I combined them into one (`rough`)." Fix: allow independent checks' wrong-once rounds on one path when `visits` pins each loop.
4. **skill (low), reference/code.md line 135.** The rule "check a form the prompt fixes" makes the session add a report syntax the source does not ask for (see the LOG FRICTION). Fix: require such added forms to be listed as additions in MAPPING.md and RESULT.md.
5. **skill (low), reference/patterns.md line 47 and code.md.** One counts attempts with a `tries` variable, the other offers `state:visit`. Fix: say when `state:visit` is enough (the state is re-entered only by itself).
6. **skill (low), scripts/check.sh.** Each run overwrites `logs/check/` (LOG FRICTION). Fix: keep the previous summary, or document that `logs/<nn>-check.txt` is the history.
7. **skill (low), chart.md events.** It does not say how to describe an event that a trigger and the engine both send (`Pin.failed`, `FindSpec.failed`). Fix: such a description names both causes.
