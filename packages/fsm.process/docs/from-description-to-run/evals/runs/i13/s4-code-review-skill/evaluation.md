# Evaluation: i13, s4-code-review-skill

Evaluator reran everything on copies under `/tmp/claude-0/s/095379950585/scratchpad/eval-i13/s4-code-review-skill/` (frozen `scripts/`, copies `a` and `b`, `FSM_CLI` set).

| Criterion | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate b/processes` → `valid: CodeReview, SpecReview, StandardsReview`, no warnings; `cli build --home bh` prints three hashes; check.sh: `validate: ok; build: ok`. |
| C2 Every path runs | 3 | check.sh on `a` and on `b`: 14/14 PASS, no `AMBIGUOUS`. Expected ends all covered: report written (`issue-found`, `path-found`, `docs-found`), bad fixed point (`bad-ref` → badRef), empty diff (`empty-diff` → emptyDiff), no spec → Spec skipped (`no-spec`: `children: {StandardsReview:1}`, `## Spec\n\nno spec available`), ask-for-spec loop (`ask-spec-loop`: AskSpec visited 4 times, hinted ×3 / unclear / found), plus `cancelled`, `checkFailed`, `childFailed` ×2, `failed`. |
| C3 Fidelity | 3 | MAPPING.md rows 0–18 cover every sentence of source.md; the chart matches (fixed point → ask; PinPoint badRef/emptyDiff ends; FindSpec ordered 4 places; AskSpec loop; FindStandards with the CODING_STANDARDS/CONTRIBUTING check; parallel StandardsReview/SpecReview; Aggregate with two sections and per-axis summary). Smell baseline: all 12 smells in `StandardsReview/prompts/ReviewStandards.md` and in the trigger's `SMELLS`. Choices are documented (tracker check moved before FindSpec; AskTracker decline goes on without issue lookups; `cancelled` for a declined fixed point; bounds of 3). Out-of-scope runtime wording ("in the foreground", "fresh context window") stated with a reason. |
| C4 Right primitives | 3 | Forms with role `user` for fixed point, tracker, spec; data routers `HasFixedPoint`/`HasTracker` are triggers; git work in agent states with `Bash` (PinPoint, FindSpec, FindStandards) and `Write` where files are produced (FindSpec, ReviewStandards, ReviewSpec); two children spawned together by `Review` with fixed keys `standards`/`spec` (spec only when found); child results reach the parent through shared `reports/<axis>.md|json`; repo is a start parameter (expectation met). |
| C5 Goals and events | 3 | Descriptions are imperatives; outcomes checkable (e.g. PinPoint: 40-hex baseSha, `git diff <fp>...HEAD`); MAPPING "Goals" ties the root outcome to the children. Minor: `PinPoint.resolved` ("resolves and the diff since it is non-empty") and `FindSpec.found` ("found and copied") each join two facts that together form one gate; not docked. |
| C6 Code | 3 | Triggers read only watched keys (PinPoint watches `var:fixedPoint` it reads); one event per call; spawns use fixed keys; `PublishStandards/Spec` write only on change; loops with no person bounded by `state:visit >= 3`; only `@statewalker/fsm.process/triggers` imported (grep found no other import). |
| C7 Reproducible | 3 | `a` and `b` runs: route, visits, children and end identical for all 14 paths (run ids masked); world files md5 identical; the 45 report files (`review.md`, `standards.md`, `spec*.md`) md5-identical between copies. |
| C8 Effort | 3 | LOG.md: 2 standalone validates (the first expected, before code), 3 check.sh runs, scripted suite 14/14 on the first try, 12 min 43 s, no dead end. |
| C9 Real agent | pass | `check.sh a claude real-issue-found` → `PASS real-issue-found (reported)`, all five agent states by `claude`. Route `HasFixedPoint:given → PinPoint:resolved → HasTracker:given → FindSpec:found → FindStandards:listed → Review:reviewed → Aggregate:reported`, children `{StandardsReview:1, SpecReview:1}`. `review.md` has `## Standards` (2 hard findings citing CODING_STANDARDS.md), `## Spec` (2 findings, each quoting an issue #12 line: off-by-one/never-logged last attempt; HTTP errors not retried) and a per-axis Summary with no cross-axis ranking. No loop was taken (every check accepted the first output), as RESULT.md said. |

**Total: 24 / 24.**

## Expectations

- Sequence (pin, fail early, find spec, find standards, parallel reviews, aggregate): met (`issue-found` route).
- Two children at once, each an agent with its own prompt; smell baseline reaches the Standards child: met (`Review` handler spawns both before the join; baseline in `ReviewStandards.md`).
- Skipping Spec is a branch: met (`Review` spawns only `standards` when `specSource` is none; `no-spec`, `no-tracker-declines`).
- No merging/reranking: met (`Aggregate` copies reports verbatim under two headings).
- Git read by an agent with Bash declared: met.
- Ends: report written, bad fixed point, empty diff, no spec, ask-for-spec loop: all have passing paths.
- Repo as start input used by prompts and stand-ins: met (`repo` parameter; stand-ins key on its last segment).

## Path checks

Every path pins its distinct route with `route` and `visits`; `!`-checks rule out the other branches (`!AskSpec`, `!Review`). No AMBIGUOUS lines. The `"!review.md"` file checks of the failure paths are vacuous on their own (every non-reported end passes them), but each is paired with a distinct route and var. Gap: `child-standards-bound`/`child-spec-bound` claim the two children "end differently", and the run shows it (`root.2: ... PublishSpec -published->`), but neither path pins the sibling's successful end.

## Findings

1. **skill (medium)**: testing.md's "every loop with no person gets wrong-once + bound" conflicts with "three wrong-once paths at most". FRICTION: "the two rules pull apart." Fix in `reference/testing.md` ("Agent checks"): the cap counts paths, loops with no person are never dropped.
2. **skill (medium)**: `state:visit` value on the first visit is undocumented. FRICTION: "code.md does not say whether `state:visit` already counts the current visit". Fix in `reference/code.md`: say it is 1 on first entry; show the `visit >= N` bound.
3. **skill (medium)**: no way documented to pin "this child process never spawned". FRICTION: "unclear whether `{ \"SpecReview\": 0 }` is allowed". Fix in `reference/testing.md` (`children`), and in check.sh if needed.
4. **skill (low)**: deterministic fakes of outside resources with derived ids (git SHAs) are not covered. FRICTION: "The skill is silent on this." Fix: testing.md paragraph on fixed git dates and recording ids into the fake JSON.
5. **skill (low)**: patterns.md line 11's setup-check placement is contradictory when the source puts the check first. Fix: order the rule explicitly.
6. **skill (low)**: SKILL.md 5b should allow a loop-free real path when no honest input forces a loop; testing.md "Parallel children" should require pinning each child's end in `route`.
