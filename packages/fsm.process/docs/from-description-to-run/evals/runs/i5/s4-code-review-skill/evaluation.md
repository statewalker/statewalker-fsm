# Evaluation: i5 / s4-code-review-skill

Evaluator reran everything on copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i5/s4-code-review-skill/{a,b}`) with a frozen copy of the skill's scripts and `FSM_CLI=packages/fsm-process.core/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: CodeReview, SpecReview, StandardsReview`, no warnings; `build.txt` prints a hash per process. |
| C2 | 3 | `check.sh a`: 12/12 PASS, no AMBIGUOUS/VACUOUS line. Every expected end and loop has a path: `reported` (issue-spec, docs-spec-no-tracker, ask-fixed-point), bad ref (`bad-ref` → `badRef`), empty diff (`empty-diff` → `emptyDiff`), no spec → Spec skipped (`ask-spec-none`: `children.SpecReview: 0`, review.md "no spec available"), ask-for-spec loop (`ask-spec-path`, `ask-spec-repeat` with FindSpec 4 / AskSpec 3), plus cancels and failure routes. |
| C3 | 3 | MAPPING.md rows 1–20 cover every stage of the source: pin (rows 1–4, fail early in Pin), spec search in source order (row 7, `prompts/FindSpec.md`), ask + "no spec" (8–9), standards sources incl. CODING_STANDARDS/CONTRIBUTING (10), smell baseline pasted in full in `StandardsReview/prompts/StandardsCheck.md`, parallel fresh-context reviewers (12), both briefs verbatim (13–14), skip Spec (15), aggregation without merge/rerank + per-axis summary (17–18). Additions (cancel ends, failed-review note, tracker-unreadable → ask) are engine necessities, each recorded in RESULT.md "ambiguous". The tracker notice became the first line of review.md, a reasonable reading. |
| C4 | 3 | Persons are `asks` (AskFixedPoint, AskSpec); data decisions in triggers (HasFixedPoint, Pin, FindSpec); the two axes are two child processes spawned in one handler visit (`Review` handler, keys `standards-r<visit>`, `spec-r<visit>`), joined on `job:*`; agents declare Bash/Read/Write (Write where a file is written); FindSpec has `timeout: 10m`; children publish to shared `reviews/<axis>.{md,json}` read by Report. The repo is a start parameter `repo`, used by every prompt (`git -C <repo>`). |
| C5 | 3 | Descriptions imperative ("Resolve the fixed point…", "Ask the user…"); outcomes are checkable facts (review.md headings, summary line); one fact per event. Composite outcome decomposed in MAPPING "Goals". Minor: HasFixedPoint's outcome "It is known whether fixedPoint was given" is near-tautological, and summary prints "1 findings". |
| C6 | 2 | Triggers read only watched keys and return one event; only `@statewalker/fsm-process.core/triggers` imported; spawn keys fixed per visit; Publish handlers write with a version check. Gap: `Pin` trigger (`triggers/code-review.ts`) maps any `pinStatus` other than `ok`/`badRef` to `emptyDiff`, so a garbled real-agent value ends the run silently as an empty diff instead of being rejected. The only unbounded loop is person-driven (AskSpec). |
| C7 | 3 | `check.sh b` after `check.sh a`: same 12 PASS; all 12 `trace.json` (end, steps, visits, children, vars, file contents) identical after normalising run paths and ids. |
| C8 | 2 | LOG.md: 4 explicit validate runs (01 P1 only, then 02/03/08 valid), 6 check runs (04: 11/12 + 1 VACUOUS from a miscount and a vacuous check, then 05/06/09 12/12; 07/10 real PASS), 10 minutes. One workaround (searchNote) for the previousReason gap; no abandoned design. > 3 validate attempts → 2. |
| C9 | pass | `check.sh a claude real-ask-spec-path`: `PASS real-ask-spec-path (reported)` in 50 s, route `HasFixedPoint -given-> Pin -pinned-> FindSpec -notFound-> AskSpec -pathGiven-> FindSpec -found-> FindStandards -listed-> Review -reviewed-> Report -reported->`, through the ask-spec loop. Files: `spec.md` = `notes/export.md` verbatim; `review.md` has `## Standards` (hard violations citing CODING_STANDARDS.md rules; judgement calls labelled "Possible Speculative Generality", "Possible Data Clumps / Primitive Obsession") and `## Spec` ((a) missing items each quoting the spec line, (b) scope creep, (c) escaping), last line `Summary: Standards: 4 findings, worst: …; Spec: 4 findings, worst: …` with no cross-axis winner. The form showed FindSpec's reason ("No spec was found in the commits, …"). Matches the outcomes. |

**Total (C1–C8): 22 / 24.**

## Expectations

- Sequence pin → spec → standards → two reviews → aggregate: met (CodeReview `transitions`).
- Parallel Standards/Spec as two children, each an agent state with its own prompt, smell baseline in the Standards prompt: met.
- Skipping Spec is a branch (one child spawned when `hasSpec` is not true): met, pinned by `ask-spec-none` (`SpecReview: 0`).
- Aggregation keeps two sections, no merge/rerank: met (Report handler copies each child's report verbatim; summary from each child's own `worst`).
- Git read by agents with Bash declared: met.
- Ends: report written, bad ref, empty diff, no spec → skipped, ask-for-spec loop: all present and run.
- Repo as start input used by prompts and stand-ins: met (`repo` parameter; stand-ins resolve it to the same fake the fixtures are built from).

## Path checks

Each path pins what makes it distinct (bad-ref/empty-diff by their Pin event; issue-spec by `specSource: issue #12` and RATE_LIMIT_MAX from the issue; docs-spec-no-tracker by the docs spec and the /setup-matt-pocock-skills notice; ask-spec-repeat by visits 4/3 and the default `docs/nope.md` in `spec#3`; spec-review-failed by "Spec: review failed"; find-spec-failed by `FindSpec:failed` and the fallback form message). No AMBIGUOUS or VACUOUS. Weak spots: parallelism is pinned only by child counts (not that both ran at once); `find-spec-failed` is steered by a stand-in throw that a real agent would not reproduce (it would time out after 10 m: see the second finding).

## Findings

1. **skill, high**: patterns.md:19/:28 promise `facts.reason` reaches "the next visit"; the engine (`src/core/agent-states.ts` `exitReasons`, `before >= 1`) gives it only to states visited before, so first-visit AskSpec got no reason. FRICTION quoted in LOG.md. Fix: document the rule in patterns.md and code.md:125 with the variable workaround, or make the engine give it to entered states.
2. **skill, medium**: code.md:120 "fail by writing nothing" contradicts SKILL.md:39 rule 5 for states whose outputs are all optional (any agent state in a loop): the real agent would end on `timedOut`, not `failed`. Fix: have such prompts set a status variable the trigger routes, and the stand-in do the same.
3. **skill, medium**: `scripts/check.sh` deletes real-* traces on a full scripted run; testing.md:28's "check required parts" produces VACUOUS lines. Fix: keep real-* traces; tell paths to check shared required parts once, on the real path.
4. **skill, low**: no guidance on passing a parent's file to a child (FRICTION in LOG.md). Fix: one line in patterns.md.
5. **skill, low**: no guidance for stand-ins of agents reading an outside resource (FRICTION in LOG.md); the session's single `fake.json` read by both `fixtures/setup.sh` and the stand-ins is worth naming in testing.md.
