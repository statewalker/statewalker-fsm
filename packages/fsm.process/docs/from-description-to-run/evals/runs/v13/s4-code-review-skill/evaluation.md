# Evaluation: s4-code-review-skill, v13 (Formalize export)

Evaluator reran everything on copies under `/tmp/claude-0/s/095379950585/scratchpad/fzi/v13/s4-code-review-skill/eval/s4-code-review-skill/` (`a`, `b`: plain copies; `c`: plus one bad-ref path; `d`, `e`: real agent), with a frozen copy of the skill scripts (`…/scripts`) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` and `--strict`: `valid: AxisReview, CodeReview`, no warning. `cli build … --home …`: both processes built. `check.sh --static b`: `static: ok, 2 warning(s) … 24/24 states reached, 11 ends witnessed` (the 2 warnings are data-flow warnings, scored under C5). |
| C2 | 2 | Default `check.sh a` stops at `LAYERS FAILED` (7 `ROUTE MODEL` lines, see the engine finding); with `CHECK_LAYERS=0` all 10 paths `PASS` on `a` and on `b`. Expected paths: report written (`reported`, `gen-reported-1`) ✓; empty diff (`gen-notReviewed-1`, `-3`: `vars {"diffEmpty":true,"refResolves":true}`) ✓; no spec → Spec skipped (`gen-reported-3`, trace `children: {"AxisReview":1}`) ✓; spec-ask loop until given (`gen-reported-2`: placeGiven → unreadable → AskSpec → noSpec; `gen-reported-5` fetched) ✓ or declined (`gen-reported-4`) ✓; **bad fixed point ✗**: no path has `refResolves:false`, and no stand-in row returns it. 5 of 6 expected (≥ ¾). The chart itself handles it: the evaluator's `c/paths/badref.json` (with three gated stand-in rows) printed `PASS badref (notReviewed)`. Extra: `gen-setupNeeded`, `gen-notReviewed-2` (fixed-point re-ask then decline). |
| C3 | 3 | MAPPING.md maps every step of the source: Pin (CheckTracker/TellSetup, PinFixedPoint, AskFixedPoint, CaptureDiff, CheckDiff), the spec search in the source's order (FindSpec, AskSpec), standards (FindStandards, CODING_STANDARDS/CONTRIBUTING in the prompt), the two parallel sub-agents (ReviewAxes → AxisReview ×2), aggregation (Aggregate writes only the summary; ReviewPresent writes the two sections by code, so nothing is merged or reranked). Additions are traced to expert answers (FetchSpec and its `unreadable` loop: answer to `states:next:AskSpec`; `setupNeeded`: `states:next:TellSetup`) or engine plumbing (ReviewRoute, ReviewPublish, ReviewCollect, each marked "(engine)"). "Why two axes" and the frontmatter are out of scope with reasons. Nothing invented. |
| C4 | 2 | People are `asks` (AskFixedPoint, AskSpec with re-ask on an empty place); data decisions are table leaves (CheckDiff, ReviewRoute); the two reviews are one child process spawned twice with an axis parameter, `"skipIf": "item == \"spec\" && vars.specStatus != \"found\""` (process.fsm.json:1421), joined by `children.all(c, c.status == "done" && c.end == "reviewed")`; the smell baseline is pasted in full in `AxisReview/prompts/StandardsReview.md`; git is read by agents with `Bash` (CheckTracker, CaptureDiff, FindSpec, FetchSpec, FindStandards, both reviews), `Write` where a file is written (report.md); results flow up through `shared` writes; the repository is the start parameter `repository`, read by every prompt. Hierarchy: `Pin` (with `FixedPointPinning`), `Review` (with `IdentifySpec`) are real phases/regions with one purpose, each with description, outcome and declared outputs their leaves write (`Pin` → variables, `Review` → `review.md`). Faults: no fake of the outside resources (see findings) although MAPPING.md promises one, so no real-agent path runs as delivered; FindSpec is `small/low` for a search plus judgement; ReviewAxes declares no outputs although its outcome is about the reports. |
| C5 | 2 | Descriptions are imperatives ("Stop here on a bad ref or an empty diff."); most outcomes are checkable. Faults: CheckTracker's outcome is a tautology, "A file exists at trackerDoc, or it does not." (process.fsm.json:239); CheckDiff's one `notReviewed` rule (`when: "true"`, :751 "The decision read the fixed point as giving nothing to review.") stands for two facts (bad ref, empty diff) told apart only inside `set`; static keeps `warn DATA READ BEFORE WRITE CodeReview/FindSpec commits` and `…/ReviewAxes commits` unresolved. Composite outcomes are produced by their children (MAPPING.md "Goals"). |
| C6 | 3 | No trigger or handler code beyond the fixed stand-in player (`lib/standins.ts`, `scripted/index.ts`); every decision is a declarative rule; the spawn key `item + "-v" + string(state.visit)` is fixed per visit; every agent loop is bounded (`rounds: {"max":3,"onExhausted":"checkFailed"}`); the only unbounded loops (AskFixedPoint re-ask, FetchSpec → AskSpec) pass through a person. |
| C7 | 3 | Each of the 10 paths: the `route`/`visits` lines of `logs/check/<path>.txt` hash identically on `a` and `b` (e.g. `1c3f5916` for `reported` and `gen-reported-1`); child counts equal; the set of run `.md` files (outside `jobs/`) hashes to `f56da9d2…` on both copies. |
| C8 | 2 | `logs/metrics.json`: wall 1151 s, expert wait 24 s, machine 1127 s (~19 min), 25 agent calls, 6 rework calls, $6.67. History: Inventory `revise` (step 3), WritePhase `revise` on root.8 ("Check: RouteAxis.standardsAxis: state RouteAxis is not in the mo…", line 732), Slice `sendBack` after the first Validate (step 41, "PinFixedPoint requires …"), WriteCases `revise` (line 944), and Verify returned twice to Build (`toPaths` at steps 54 and 64: "Check (paths): no passing path ends on reported"). Validate 2 rounds, Verify (check runs) 3 rounds. ≤ 3 validates, no dead end, but six reworks and three check rounds. |
| C9 | pass | The session supplied no `paths/real-*.json` and no `fixtures/`. `check.sh d claude reported` (the session's path, `repository: "/repo"`): `FAIL reported (expected reported, got setupNeeded)` after 7.6 s, since `/repo` does not exist. With an evaluator-built `e/fixtures/setup.sh` (a git repo: `main`, branch `feature` with "Add CSV export (#12)", `CONTRIBUTING.md` with two rules, `docs/agents/issue-tracker.md`, `specs/12.md`) and `e/paths/real-reported.json` (`repository: "$FIXTURES/repo"`): `PASS real-reported (reported)` in 48 s, every agent state but FetchSpec run by claude. `review.md` has `## Standards` (3 hard violations citing CONTRIBUTING.md's rules, one "Possible Speculative Generality" judgement call with the hunk quoted) and `## Spec` (missing header line quoting the spec, two "looks wrong" findings), ending in the one-line summary "Standards: 4 findings (…), worst …; Spec: 3 findings, worst being the missing CSV header line …" — as the outcomes ask. |

**Total C1–C8: 20 / 24.**

## Agent states: tier and effort

| State | tier / effort | Fit |
| --- | --- | --- |
| CodeReview (root default) | small / low | — |
| CheckTracker | small / low | fits (one `test -f`) |
| PinFixedPoint | small / low | fits (extraction) |
| CaptureDiff | small / low | fits (three git commands, clear rules) |
| FindSpec | small / low | low: a search in order plus issue fetching and "matches the branch name or the feature" is judgement → normal / medium |
| FetchSpec | small / low | fits |
| FindStandards | small / low | acceptable (search with a named list) |
| StandardsReview | normal / medium | fits (judging against rules) |
| SpecReview | normal / medium | fits |
| Aggregate | normal / medium | fits |

No `agent.model` anywhere; every agent state has a tier and effort (own or inherited).

"Where this state sits", from `a/.home/reported/runs/de99b053-…/instances/root.1/jobs/agent.StandardsReview.1.json`:

```
- Part of the process CodeReview — Review the changes between a fixed point and HEAD along two separate axes, Standards and Spec, and report them side by side Expected outcome: The changes since the fixed point are reported under separate Standards and Spec headings, or the run has ended saying why no review was made
- Started by its state CodeReview › Review › ReviewAxes — Start the Standards review together with the Spec review, each sub-agent with a fresh context, then wait for the reports. Expected outcome: The shared data holds standards-report.md, plus spec-report.md when specStatus is found.
  - variable `specStatus` = "found"
- Process AxisReview — Review the diff along one axis alone, its part of the parent's side-by-side report. Expected outcome: The run's shared data holds the axis's report.
  - variable `axis` = "standards"
  - variable `repository` = "/repo"
  - variable `diffCommand` = "git diff main...HEAD"
  - variable `commits` = "a1b2c3d Add the export (#12)"
  - variable `standardsFiles` = ["CONTRIBUTING.md"]
  - variable `spec` = ""
  - variable `reportWordLimit` = 400
```

The child gets its context from the ancestors' descriptions and the spawn's parameters, not from hand-written text. (The `Review` composite's own description is not listed, only its path.)

## Expectations

| Expectation | Met | Evidence |
| --- | --- | --- |
| Sequence: pin (ask when absent; fail early on bad ref / empty diff), find spec (ask; "no spec" allowed), standards, two parallel reviews, side-by-side aggregation | yes | `Pin` → `Review` (IdentifySpec → FindStandards → ReviewAxes → ReviewCollect → Aggregate → ReviewPresent) |
| Two children at once, each an agent state with its own prompt; smell baseline reaches Standards | yes | `spawn.forEach ["standards","spec"]` of `AxisReview`; `prompts/StandardsReview.md`, `prompts/SpecReview.md`; baseline pasted in full |
| Skipping Spec when no spec is a branch | yes | `skipIf`; `gen-reported-3` trace `children: {"AxisReview":1}`, review.md `## Spec\n\nno spec available` |
| No merge/rerank; two sections | yes | ReviewPresent's code `write` of review.md; Aggregate writes only `summary` |
| Git read by a job/agent with Bash/Read declared | yes | `tools: ["read_data","Bash"]` etc. |
| Ends: report written; failed early on a bad fixed point | partly | `reported` proved; bad-ref route has no path (C2) |
| Empty diff stops; no spec → skipped; spec ask loops until given or declined | yes | `gen-notReviewed-1/3`; `gen-reported-3/4`; `gen-reported-2/3/4/5` |
| Repository is a start input used by prompts and stand-ins | yes, but | parameter `repository` in every prompt; no fixture repository was made, so stand-ins and the real agent got `/repo` |

## Path checks

No `AMBIGUOUS` line on either copy. Each generated path pins its `route` and `visits`, so the paths are distinct by route. Data checks are thin: only `paths/reported.json` checks `files` and `children`. The no-spec paths do not pin `children: {"AxisReview":1}` or "no spec available"; they would pass with `skipIf` removed. Their stand-ins are also inconsistent: the review.md of `gen-reported-3` holds `## Standards\n\n# Draft\n\nText.` and the summary "Spec: 1 finding, worst a missing export" under `no spec available`. The `vars` check `{"diffEmpty":true,"refResolves":true}` is the same on both empty-diff paths, and nothing pins `failureReason`. paths-needed: "15 crossings, 6 covered, 9 no path checks".

## Expert answers

All six honoured: `trackerDoc` parameter defaulting to `docs/agents/issue-tracker.md` ✓; stop at `setupNeeded` ✓; a declined spec question goes on without a spec (`AskSpec declined` → FindStandards, ReviewCollect writes "no spec available"; `gen-reported-4`) ✓; fetch the given place first and ask again when unreadable (`FetchSpec unreadable` → AskSpec; `gen-reported-2`) ✓; step 4 wins (Spec child not started) ✓; committed changes only (CaptureDiff.md: "Only committed changes count") ✓.

## Findings

The full list, with fixes, is in `evaluation.json`. The session left no `FRICTION:` lines (no LOG.md; `grep -rn FRICTION logs/` is empty), so the evidence below is the runs.

1. **skill, high: the bad-ref end has no path.** CheckDiff folds both failures into one rule with a ternary `set`. The generator covers events, not the arms of a `set`. Fix in `scripts/smoke.mjs` / `paths-needed.mjs` (cover each arm or disjunct), or require one rule per fact in the skill and in Detail's `WritePhase.md`.
2. **skill, high: no fakes of the outside resources.** MAPPING.md's outside rows promise them; no `fixtures/` and no `paths/real-*.json` exist, so the real-agent run of the delivered path ends `setupNeeded`. Fix in Formalize `Paths/prompts/WriteCases.md` (write `fixtures/setup.sh` and a real path with `$FIXTURES/repo`), plus a check in `Formalize/lib/checks.ts`.
3. **engine, medium: the delivered folder fails the default `check.sh`.** There are 7 `ROUTE MODEL` lines because `routes.mjs` does not map a model parallel state onto a spawned child process. Formalize never ran that comparison, because its model sits in `model/`, not `logs/model/`. Fix in `scripts/routes.mjs` and in `Formalize/handlers/main/formalize.ts`.
4. **skill, medium: thin path data checks and inconsistent generated stand-ins** (see "Path checks"). Fix in `scripts/smoke.mjs --paths`.
5. **skill, low: text faults.** There is a tautological outcome, a two-fact event, and unresolved READ BEFORE WRITE warnings; FindSpec is under-tiered. Fix in `Detail/prompts/WritePhase.md`.

## Top three changes to Formalize itself

1. **Paths stage** (`formalize/processes/Paths/prompts/WriteCases.md`, and `scripts/smoke.mjs`'s generator, which it calls): require a path for every condition that tells two named ends or reasons apart inside one rule. That is the bad-ref versus empty-diff case: one path per arm of a `set` ternary, each pinning `failureReason`. It would have raised C2 to 3.
2. **A fixtures step** (`Paths/prompts/WriteCases.md` or a new Build sub-stage; checked in `Formalize/lib/checks.ts`): build `fixtures/setup.sh` from MAPPING.md's "outside … fake" rows, give the paths `repository: "$FIXTURES/repo"`, and export one `paths/real-<end>.json`. It would have let C9 pass as delivered and lifted C4.
3. **Verify with the exported layout** (`Formalize/handlers/main/formalize.ts`, Verify/Assemble): run `check.sh`'s routes layer against the model at the path the export uses (`logs/model/states.json`), and have Detail (`Detail/prompts/WritePhase.md`) record a model parallel state realized as a spawn, so that the conformance check passes. As delivered, the folder exits 1 under the default `check.sh`.
