# Evaluation: A2 / s4-code-review-skill (alternative A, skill v21)

Rerun on copies with the frozen scripts `scratchpad/skill-v21/scripts` and
`FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`:
copies `…/eval/A2/eval/s4-code-review-skill/{a,b}` (scripted, one after the other) and `…/c` (C9, `claude real-coupons`, run detached).
`.home/` and `logs/check/` were removed from each copy first.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `--strict` → `valid: AxisReview, CodeReview`, no warning; `build` prints both hashes (`a/logs/check/build.txt`). |
| C2 | 2 | Every expected end and loop is run by a passing path, but one path file fails on rerun: `NOT ENDED  smoke (expected reviewed; waits on nothing: CodeReview/AskSpec)` in both copies (`a-check.txt`, `b-check.txt`), check.sh exit 1. See below. |
| C3 | 3 | Every stage of the source is in `MAPPING.md` and the chart (table "Stages"); decline → `cancelled` (source names none), `unconfigured` from the owner's answer (`logs/owner-1.json`); "Why two axes" marked out of scope with a reason. Nothing invented. |
| C4 | 2 | Primitives right (asks, decision tables, a spawned child per axis, agent states with tools and stand-ins, results to the parent through shared files). Minor gap: no phase hierarchy, the root is nine flat leaves (see below). |
| C5 | 3 | Descriptions imperative ("Pin the point…", "Search the repository…"); outcomes checkable (e.g. PinPoint: "sha is the commit the fixed point resolves to, changedFiles lists…"); one fact per event ("The check found the fixed point resolved with a non-empty diff."); the root's outcome is written by `Aggregate` from the children's shared files. |
| C6 | 3 | Tables only: no trigger or handler code; `scripted/index.ts` only calls `play()` of the fixed player; agent loops bounded by `"rounds": { "max": 3, "onExhausted": "checkFailed" }`; the only unbounded loops (`AskSpec`↔`FindSpec`, `AskPoint` re-ask) contain a person. |
| C7 | 3 | Copies a and b give the same summary line for line (only the timing and one path string differ), the same child counts (`no-spec` 1 AxisReview, `spec-named` 2, `gen-axisLost-1/2` 2, `-3` 1) and identical `instances/*/data` and `shared/` trees for every path compared. (The session's own `smoke` PASS is not reproduced: see C2.) |
| C8 | 3 | `LOG.md`: 2 validate runs (the first the expected step-2 one), 6 check.sh runs, 9 min 59 s (`logs/metrics.json` `wallSec` 598, $6.84), no dead end. |
| C9 | pass | `check.sh c claude real-coupons` → `PASS real-coupons (reviewed)`, all five agent states run by claude (see below). |

Total C1–C8: **22 / 24**.

## C2: paths

Rerun (`a-check.txt`):

```text
PASS gen-axisLost-1 / -2 / -3 (axisLost), gen-emptyDiff, gen-unresolved, no-spec (reviewed), spec-named (reviewed),
     walk-cancelled, walk-unconfigured
NOT ENDED  smoke (expected reviewed; waits on nothing: CodeReview/AskSpec)
    open: root/AskSpec/spec  Where is the spec these changes implement? It was not found in: …
```

`real-coupons` (scripted) also passes when named: `check.sh a scripted real-coupons` → `PASS real-coupons (reviewed)`.

Why smoke fails: `paths/smoke.json` is regenerated on every check run. The frozen generator wrote `"fixedPoint": "v2.0"`, and
the session's FindSpec stand-in row 10 is `{"when": {"fixedPoint": {"matches": "^v2"}}, … "event": "specNotFound"}`, so the
run waits on `AskSpec`, which the generated path has no answer for. The session's own passing smoke (`logs/check/smoke.path.json`,
17:43:44) had `"fixedPoint": "x"`; the `paths/smoke.json` it left (17:44:06, rewritten by the named dry run of `real-coupons`) has
`v2.0` and `"repo": "…/.home/gen-axisLost-1/world/repos/shop"`, another path's run home. That file was never run by the session.

Expected ends and loops (`expectations.md`):

| expected | run by a path | only proved by the layers |
| --- | --- | --- |
| report written (`reviewed`) | `no-spec`, `spec-named`, `real-coupons` (scripted and claude) | — |
| failed early on a bad fixed point (`unresolved`) | `gen-unresolved` | — |
| empty diff stops early (`emptyDiff`) | `gen-emptyDiff` | — |
| no spec → Spec review skipped | `no-spec` (trace `children: {"AxisReview": 1}`, review.md "no spec available") | — |
| asking for a missing spec loops until given or declined | given: `spec-named` (FindSpec 3 visits, AskSpec 2); declined: `no-spec` (answer `none` after a re-ask) | the form's `declined` status itself |
| asking for the fixed point (pointMissing → AskPoint) | `real-coupons`, `walk-cancelled` | `AskPoint:reask` |
| `checkFailed`, `failed`, `childFailed` | — (`axisLost` runs the child's `checkFailed`) | `proof.md` (engine) |

Path checks: `no-spec` and `spec-named` pin what makes them distinct (files `review.md` "no spec available", `vars.specFrom`,
both summary phrases). The generated ones check their route only: `AMBIGUOUS gen-axisLost-1: its checks also pass on
gen-axisLost-2`; `walk-unconfigured` does not check `notice.md` though the run writes it ("No issue tracker was provided. Run
`/setup-matt-pocock-skills`…"); `gen-*` check no `missing` var naming the lost axis.

## C3: expectations

- Sequence: CheckTracker → CheckPoint/AskPoint → PinPoint (fails early: `unresolved`, `emptyDiff`) → FindSpec/AskSpec → FindStandards → Review → Aggregate. ✓
- Parallel: `Review` spawns `AxisReview` per axis (`"forEach": "vars.spec == \"\" ? [\"standards\"] : [\"standards\", \"spec\"]"`), each an agent state with its own prompt; the smell baseline is pasted in full in `AxisReview/prompts/StandardsReview.md` and its names are in `constants.smells`, read by the check. ✓
- No-spec skip is a branch (one child). ✓
- Aggregation keeps two sections: `Aggregate`'s `write` puts `## Standards` and `## Spec` around the verbatim reports. ✓
- Git read by agents with `Bash`/`Read` declared (`PinPoint` `["read_data","Bash"]`, reviewers `["read_data","Bash","Read","Write"]`). ✓
- The repository is the required start parameter `repo`, used in every prompt and in `diffCommand`. ✓

## C4: hierarchy, tiers, context

- Hierarchy: no composite at all. `CodeReview` is nine leaves at root level; the source's numbered steps 1–3 (pin, spec, standards) would make a "prepare" phase whose outputs are `diffCommand`, `commits`, `spec`, `standards`. The session tried and was stopped by `--strict`: "FRICTION: `chart.md` says to group a root of more than about eight states by phase and also to ungroup what D5 reports; grouping `FindSpec` and `AskSpec` (2 shared cells, 6 crossing) fails `--strict`." Outputs flow up only through `Review`'s `missing` and the children's shared files; the root declares no `outputs` (review.md is declared on `Aggregate`).
- Agent states, tier and effort (own or inherited):

| state | tier | effort | fit |
| --- | --- | --- | --- |
| CodeReview/PinPoint | small (own) | low | ✓ three git commands with clear rules |
| CodeReview/FindSpec | normal (own) | low | ✓ follows a tracker workflow, ordered search |
| CodeReview/FindStandards | small (own) | low | ✓ listing files |
| AxisReview/StandardsReview | normal | medium (inherited from AxisReview root) | ✓ judging against rules |
| AxisReview/SpecReview | normal | medium (inherited) | ✓ judging against a spec |

No vendor `agent.model`; the claude run resolved them to haiku (small) and sonnet (normal).
- Context from ancestors, quoted from `c/.home/real-coupons/…` and `a/.home/spec-named/runs/*/instances/root.2/jobs/agent.SpecReview.1.json`:

> ## Where this state sits
> - Part of the process CodeReview — Review the diff between HEAD and a fixed point the user supplies along two separate axes: Standards (…) and Spec (…). Expected outcome: review.md holds the Standards report and the Spec report side by side, never merged, and ends with one summary line; when no review could be made, the end says why.
> - Started by its state CodeReview › Review — Review the diff along its axes at the same time, one reviewer per axis, neither seeing the other's material. Expected outcome: Each axis reviewed has its report and its summary phrase in the run's shared data, …
> - Process AxisReview — Review the diff along one axis and publish its report. Expected outcome: The axis's report and its one-line summary phrase are in the run's shared data.

Inputs come from parameters (`repo`, `diffCommand`, `commits`, `spec`, `specFrom`); the Spec reviewer's prompt shows no standards list, as the source's "fresh context" asks.

## C9: real agent

`check.sh c claude real-coupons` (detached, `c9.log`): `PASS real-coupons (reviewed)`; jobs `agent.PinPoint.1` (claude-haiku-5-5, small/low),
`FindSpec.1` (sonnet, normal/low), `FindStandards.1` (haiku), `StandardsReview.1`, `SpecReview.1` (sonnet, normal/medium), one attempt each, no `revise`.
Against the outcomes: `review.md` has `## Standards` (7 documented-standard breaches citing `CODING_STANDARDS.md`/`CONTRIBUTING.md` with the rule,
3 smells marked "Possible …" with the hunk quoted) and `## Spec` (missing expiry, CSV export as scope creep, total 100× too small, rounding to nearest not down;
each quoting a spec line), then one summary line per axis with no winner. The spec was found as issue #12 through the tracker document.
Word counts 255 (Standards) and 202 (Spec), under the 400-word soft limit. Ended as expected.

## Findings

1. **skill, high**: the generated smoke path is not reproducible and is not checked against the stand-ins. `scripts/static.mjs` (section "3. the smoke path") regenerates `paths/smoke.json` on every check run, including a run of named paths (`check.sh <work> scripted real-coupons` rewrote it without running it). The params came out `fixedPoint: "x"` in the session's run and `"v2.0"` in the next (and in this rerun), and once `repo` held another path's substituted home (`…/.home/gen-axisLost-1/world/repos/shop`). With `v2.0` the session's stand-in row `fixedPoint ^v2 → specNotFound` sends the smoke to `AskSpec`: `NOT ENDED smoke`, check.sh exit 1. **Fix**: in `static.mjs`, take smoke params only from `processes/cases.json` `_params` and the samples of the route's own leaves, never from other paths' files or run homes; regenerate the smoke only in a full check run; after the run, when a generated path does not reach its `expect`, print it as `GENERATED PATH FAILS (stand-in rows send <event>)` with the matching stand-in row, so the session sees it before it writes RESULT.md.
2. **skill, medium**: the shared generator edits the library. "FRICTION: the generated paths wrote rows of their own into `processes/*/scripted/standins.json` (`"when": { "path": "^(gen-…)$" }`, placeholder outputs such as `"x"`), and reformatted both files. No reference file says that the check edits the library." It also reaches `reviewed` only by the shortest route: "FRICTION: the generators reach `reviewed` only by the shortest route: both `AskSpec` loops were generated to `axisLost`", so the session hand-adapted `no-spec` and `spec-named`. **Fix**: in `scripts/shared` (smoke/witness) keep generated rows in `logs/check/gen-standins.json` loaded by `lib/standins.ts` only for `gen-*` paths; for a loop, generate the path to a success end when one is reachable (`reviewed` here) and to a failure end only otherwise; say in `reference/testing.md` what the generator writes and where.
3. **skill, medium**: grouping guidance conflicts with `--strict` D5, leaving a flat nine-leaf root. "FRICTION: `chart.md` says to group a root of more than about eight states by phase and also to ungroup what D5 reports; grouping `FindSpec` and `AskSpec` … fails `--strict`." **Fix**: in `reference/chart.md`, state D5's condition (cells shared across the group boundary, transitions crossing it) and show the move that satisfies it: group a whole phase (here CheckPoint…FindStandards as "Prepare") and declare the cells the later phase reads as the composite's `outputs`, rather than a two-state group in the middle of a loop.
4. **skill, low**: generated path checks are vacuous. `AMBIGUOUS gen-axisLost-1: its checks also pass on gen-axisLost-2`; `walk-unconfigured` checks no `notice.md` though its end's outcome names it; `gen-axisLost-*` do not check `missing`. **Fix**: in `static.mjs` and the shared generator, add a `visits` check (exact counts of the route's states) and, for a state that `write`s or `set`s on the end's route, a `files`/`vars` check from that `write` or `set`.
5. **skill, low**: "FRICTION: the case generator builds no case where a parameter with default `""` is set, or where a required parameter (`repo`) has a value: `NO CASE` on `pointGiven`, `specAxis`, `pinned`, and `SET FAILS … No such key: repo`." **Fix**: `scripts/cases.mjs` should draw a non-empty value for a string parameter with default `""` and fill required parameters from `_params`; `reference/testing.md` should name `revise` as an `expect` of an agent case ("FRICTION: `testing.md` names only the event, `wait` and `reask` as `expect`").
6. **engine, low**: "FRICTION: `validate` prints its findings on stderr, so `… | tee logs/<nn>.txt` saves an empty file when it fails." **Fix**: print findings on stdout (or say `2>&1` in SKILL.md's validate step).
7. **skill, low**: "FRICTION: the task names skill v20, `SKILL.md` titles itself v21, `testing.md` "v20" with v21 items." **Fix**: bump the version markers in `reference/testing.md` with the skill.
