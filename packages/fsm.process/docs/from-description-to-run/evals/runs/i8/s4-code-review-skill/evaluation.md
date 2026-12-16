# Evaluation — i8, s4-code-review-skill

Rerun by the evaluator on two copies (`$SCRATCH/eval-i8/s4-code-review-skill/{a,b}`) with a frozen copy of the
skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. Nothing in `RESULT.md` was taken on trust.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: CodeReview, SpecReview, StandardsReview`, no warnings; `check.sh` printed `validate: ok; build: ok` on both copies. |
| C2 | 3 | `check.sh a` and `check.sh b`: 14/14 PASS (reported ×9, badRef, emptyDiff, cancelled, notConfigured, failed), no AMBIGUOUS line. Every end of `expectations.md` has a path: report written (`issue-spec`, `file-spec`, `path-spec`), bad fixed point (`bad-ref`), empty diff (`empty-diff`), no spec → Spec skipped (`ask-spec-none`: `children SpecReview: 0`, `no spec available`), ask-for-spec loop until given (`ask-spec-path`) or declined (`ask-spec-same-twice`, same answer twice then decline). |
| C3 | 2 | MAPPING.md covers every sentence (12 rows + required contents; "Why two axes" out of scope with a reason). The two parallel sub-agents, search order, skip, unmerged two-section aggregation and the summary line are all there. One invention: `FindStandards` gets a `commits` input and its prompt adds "a README inside a changed folder of `commits` counts when it states rules" (`prompts/FindStandards.md:1-3`), added (LOG FRICTION) only so the stand-in has a key. `AskTracker`, `cancelled`, the publish states and the bounded checks are formalizations the rubric allows. |
| C4 | 3 | Forms for the three asks; data decisions in triggers (`CheckTracker`, `CheckFixedPoint`, `Pin`'s status); `Review` spawns `StandardsReview` and (conditionally) `SpecReview` in one handler (`handlers/main/code-review.ts:142-153`); five agent states with tools (`Bash` for git everywhere, `Write` where files are written); the smell baseline pasted in full in `StandardsReview/prompts/CheckStandards.md`; results reach the parent through `shared/reports/<axis>.{md,json}`. `repo` is a required start parameter used by every prompt and stand-in. |
| C5 | 2 | Descriptions are imperatives and outcomes checkable; the root outcome is produced by the leaves (MAPPING "Goals"). Gaps: `tooLong` ("over 400 words, or the count or the worst finding is missing", `StandardsReview/process.fsm.json:30`) and `failed` on Pin/FindSpec name two facts; `Review`'s outcome ("each sub-agent started has published its report") is not what its `reviewed` event checks (every child ended — a timed-out child ends without publishing). |
| C6 | 3 | Triggers read only watched keys (`Review` reads `job:<k>` under `job:*`), return one event; spawn keys `standards-r<visit>`/`spec-r<visit>`; `PublishStandards`/`PublishSpec` write only on change; the two person-less loops are bounded (`MAX_TRIES = 3`); only `@statewalker/fsm.process/triggers` imported. |
| C7 | 3 | All 14 `*.trace.json` of copies a and b are identical once the copy's directory is masked (only `repo`/`tracker` paths differ); same child counts and files. Fixed git dates in `fixtures/setup.sh` make SHAs stable. |
| C8 | 3 | LOG.md: 2 standalone validate runs (P1 only, then valid), 2 scripted checks (13/14 from a wrong path expectation, then 14/14), 1 real run; ~12 minutes; no dead end. |
| C9 | pass | `check.sh a claude real-issue-spec` → `PASS real-issue-spec (reported)` in 56 s; route CheckTracker → … → Aggregate, both children. Files read against the outcomes: `baseSha` real, `diffCommand` = `git diff base...HEAD`, three commits; `specSource: issue`, `specRef: #12`; `standardsFiles` CONTRIBUTING.md + docs/style-guide.md (no .eslintrc); `standards.md` 309 words with hard violations citing file+rule and judgement calls labelled "Possible …"; `spec-review.md` 331 words quoting spec lines, CSV export and dark mode as scope creep; `review.md` has `## Standards`, `## Spec`, and the summary line. No loop was taken by the real agent (as the session reported). |

Total: 22 / 24.

## Expectations

- Sequence, early failures, ask for missing fixed point / spec: met (paths above).
- Two children at once, each its own agent state and prompt, baseline in the Standards prompt: met.
- Spec skip is a branch (one child spawned): met (`ask-spec-none`, `children.SpecReview: 0`).
- Two sections, not merged: met (`Aggregate` handler, real `review.md`).
- Git read by agents with `Bash`: declared on every agent state.
- Repository as a start input: `repo` required parameter, `$FIXTURES/repo`.

## Path checks

No AMBIGUOUS lines. Each path pins its distinguishing step in `route`/`visits`/`children` (e.g. `file-spec` pins `FindStandards:incomplete` and `standardsTries: 1`; `path-spec` pins `root.1/CheckStandards:tooLong` and 2 visits). Weak but not vacuous: `ask-fixed-point`'s and `ask-tracker`'s `files` checks (`## Standards`, `## Spec`) pass on every `reported` path; their routes carry them. `repo-missing` does not pin `Pin:failed` but `!FindSpec` + `visits.Pin: 1` + end `failed` imply it. The real path checks only formats, as testing.md asks.

## Findings

See `evaluation.json` (same text). Most important:

1. **skill / high** — SKILL.md rule 1 contradicts the engine (`instance.ts` `checkOutputs`: change on visit 1, presence after); sessions mark loop outputs `required:false` and lose the presence check. Fix rule 1's wording.
2. **skill / medium** — patterns.md's join treats a child ending on a routed `timedOut` as done; a timed-out reviewer silently yields "returned no report". Tell sessions to route a child's agent `timedOut` to `failed`, or make the join read `outcome.event`.
3. **skill / medium** — testing.md has no recipe for fakes of an ordered search (one repo, one tag per case, chosen by a start parameter) and pushes sessions to invent inputs/rules for a wrong-once stand-in (FindStandards' `commits` + README rule). Add the recipe and allow listing such a loop as tested elsewhere.
4. **skill / low** — testing.md's `outcome.call.summary` does not exist in the claude adapter's job files.
5. **skill / low** — event descriptions with two causes (`tooLong`, `failed`).
