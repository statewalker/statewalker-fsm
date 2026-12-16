# Evaluation — i7 / s4-code-review-skill

Evaluator rerun on copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i7/s4-code-review-skill/{a,b}`) with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, repository at `67be058f`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `check.sh a`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: CodeReview, SpecReview, StandardsReview`, no warnings. Same on copy b. |
| C2 Every path runs | 3 | `check.sh a` and `check.sh b`: 14/14 PASS, no `AMBIGUOUS`, no `NOTE`. Every end and loop of `expectations.md` has a path: reported (`issue-spec`), bad ref (`bad-ref`, `pinStatus: badRef`), empty diff (`empty-diff`, `pinStatus: emptyDiff`), no spec → Spec skipped (`spec-none`, `children.SpecReview: 0`, `review.md` "## Spec\n\nNo spec available"), the ask-for-spec loop until given (`spec-answered`: unusable → given) or declined (`spec-declined`), and repeated with unchanged data (`spec-wrong-path-twice`). Also: `notConfigured`, fixed-point decline, repo missing → `failed`, the bounded send-back loop and its bound (`standards-too-long`, `spec-child-failed` → `childFailed`). |
| C3 Fidelity | 3 | MAPPING.md rows 1–30 cover every sentence of `source.md`; rows 31–32 are out of scope with a reason. Chart matches the mapping: fail-early states before `Reviews` (`Pin` → `notPinned`), spec search order in `prompts/FindSpec.md`, CONTRIBUTING/CODING_STANDARDS rule in `prompts/FindStandards.md`, the smell baseline pasted in full in `StandardsReview/prompts/StandardsCheck.md`, both briefs verbatim, `Aggregate` copies each report unmerged under `## Standards`/`## Spec` with a per-axis summary line. The 400-word send-back loop and `childFailed` end are engine consequences of the brief, recorded as such (MAPPING rows 25, Ends table), not inventions. |
| C4 Right primitives | 3 | People: `AskTracker`, `AskFixedPoint`, `AskSpec` are `asks`. Data decisions: `CheckTracker`, `CheckFixedPoint`, `Pin` trigger on `pinStatus`. Parallel: `Reviews` spawns `StandardsReview` and `SpecReview` (keys `standards`, `spec`) in one handler and joins on `job:*`; spawns `spec` only when `specStatus === "found"` (the skip is a branch). Agents declare tools: `Pin` Bash, `FindSpec` Bash/Read/Write (writes `spec.md`), `FindStandards` Bash/Read, both reviewers Bash/Read/Write, each with a stand-in and a 20m timeout. The repo is a start parameter `repo` used by prompts and stand-ins. Child results reach the parent through `shared/reviews/<axis>.{md,json}`. No waits in the source. |
| C5 Goals and events | 2 | Descriptions are imperatives and outcomes checkable (e.g. `Pin` outcome names each variable's value). But some event descriptions join two facts: `Pin.notPinned` "does not resolve, or the diff is empty" (`process.fsm.json:279`), `AskSpec.noSpec` "said there is no spec, or declined" (`:402`), and `AskFixedPoint` reuses the name `notPinned` for a third fact (`:210`). Composite outcomes are produced by their children (MAPPING "Goals"). |
| C6 Code | 3 | Every trigger reads only its `watch` keys (checked each: e.g. `FindSpec` watches searchedRound, specRound, specSource, specRef, specPath, `file:/spec.md`, exactly what it reads). One event per call. Handlers idempotent: fixed spawn keys, `put()` writes shared data only when changed, `Aggregate` deterministic. Loops without a person bounded (`MAX_TRIES = 3`). Only `@statewalker/fsm.process/triggers` imported. |
| C7 Reproducible | 3 | Compared every `*.trace.json` of copies a and b (end, steps, visits, children, files, with the copy prefix normalised): all 14 `SAME`. |
| C8 Effort | 3 | LOG.md:11,12,16,25: 4 standalone validates; #1 is the skill's step-2 gate (expected P1), #2 a P3 false positive, #3 clean; #4 (`logs/06`) was forced by the environment (engine renamed mid-session, LOG.md:37), not by the work. Counting the attempts the work needed: 3. check.sh: 3 scripted runs all 14/14, 1 real run PASS. No dead end. Active time about 16 min (LOG.md totals). Counted strictly (4) the score would be 2. |
| C9 Real agent | pass | `check.sh a claude real-issue-spec`: `PASS real-issue-spec (reported)` in 50 s. Route `CheckTracker → CheckFixedPoint → Pin → FindSpec → FindStandards → Reviews → Aggregate`, children 1 + 1. Files read against the outcomes: `spec.md` is issue #12's body fetched through the tracker; standards report has `### Violations` (5, each citing CONTRIBUTING.md or docs/STYLE.md and the rule, "Hard violation") and `### Smells` (2, "possible …. Judgement call."), it skipped formatting as CONTRIBUTING.md says Prettier enforces it; spec report quotes a spec line per finding (missing `remaining()`, boolean instead of `RateLimitError`, three scope-creep items); `review.md` keeps both sections unmerged and ends with one summary line per axis, no cross-axis winner. No loop was taken (both reports under 400 words). |

Total: **23 / 24**.

## Expectations

- Sequence (pin, spec, standards, parallel reviews, aggregate): met (`issue-spec` route).
- Fail early on bad ref / empty diff before any sub-agent: met (`bad-ref`, `empty-diff`: `children.StandardsReview: 0`, `!FindSpec`).
- Two children at once, each an agent state with its own prompt; smell baseline reaches Standards: met (`Reviews` handler; `StandardsCheck.md`).
- Spec skipped as a branch: met (spawn guarded by `specStatus`; `spec-none`, `spec-declined`).
- No merge or rerank: met (`Aggregate` copies verbatim; real run confirms).
- git read by agents with Bash/Read declared: met.
- Ends: report written; failed early; empty diff; no spec; ask-for-spec loop until given or declined: all present and passing.
- Repository as a start input used by prompts and stand-ins: met (`repo` parameter; stand-ins read the JSON the fixture is built from and fail on a missing repo path).

## Path checks

No `AMBIGUOUS` or `NOTE`. Each path pins what makes it distinct (`visits`, `!State` steps, `pinStatus`/`specStatus`, children counts, `review.md` parts, `vars.summary` on three reported paths). Gaps: no path exercises FindSpec's third source (a spec file under docs/, specs/ or .scratch/ matching the branch): the fake keeps its specs in `notes/`, so `specSource: "file"` never occurs. The scripted send-back in `standards-too-long` is forced by a stand-in rule (`lines.length === 1 && attempt === 1`), not by input; the check itself (route `sentBack` then `reviewed`, 2 visits) is not vacuous. `real-issue-spec` checks by format only, as testing.md asks.

## Findings

1. **skill, medium**: ordered alternatives of an agent leaf are not all tested (FindSpec's docs/specs/.scratch source never runs). Fix `reference/testing.md` "Paths to write": one path per value of a variable that chooses among the source's ordered alternatives, with a fake holding that case.
2. **skill, medium**: `files` takes one text per file and `vars:` is cut at 400 characters (`scripts/trace.mjs:233`). LOG.md:18 and :21 FRICTION. Fix trace.mjs (array of texts per file; print vars whole) and testing.md:25,28.
3. **skill, low**: SKILL.md rule 5 vs `reference/chart.md:37` on routing `timedOut` (LOG.md:31 FRICTION). Say "leave it unrouted when it goes where failed goes".
4. **skill, low**: no real-agent loop, and the scripted send-back is driven by a stand-in counter. Fix `reference/testing.md:49`: build real oversized input for a limit-driven loop, or record why none is reachable.
5. **skill, low**: decline where the source names a "no answer" success route (LOG.md:33 FRICTION). Fix `reference/patterns.md:10`.
6. **skill, low**: "A, or B" event descriptions on merged routes. Fix `reference/chart.md` event-description guidance.
7. **engine, low**: validate P3 matched `export async function` inside a string literal (LOG.md:14). Parse exports from the AST.
