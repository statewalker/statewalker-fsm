# Evaluation: s4-code-review-skill, C2 (alternative C, roles)

Reran by the evaluator on fresh copies with a frozen copy of the skill's scripts
(`/tmp/claude-0/s/123476035823/scratchpad/eval/C2/s4-code-review-skill/{scripts,a,b,c}`), `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, paths one at a time.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: AxisReview, CodeReview`, no warnings; build printed both hashes; check.sh `validate: ok; build: ok`. Layers: `routes: ok (AxisReview 13 pairs, 4 covering routes; CodeReview 33 pairs, 15 covering routes)`, `cases: ok (15 table leaves, 7308 cases, 16 from cases.json)`. |
| C2 | 2 | All 6 paths PASS on both copies (badRef, cancelled ×3, reported, trackerMissing). Expected ends/loops: reported ✓ run; badRef ✓ run; spec-ask loop ✓ run (`smoke-CodeReview-cancelled-2`: FindSpec 2 visits, AskSpec 2; `reported` also loops once); emptyDiff: no path, layers only (`logs/check/static.txt:10` route `PinFixedPoint:revise → PinFixedPoint:emptyDiff`, `:39` rule case) — counted as covered by layers; noSpec → Spec skipped: no path; `static.txt:16` route only reaches `AskSpec:noSpec → FindStandards:failed` and `:46` the AskSpec case, but nothing proves the `skipIf` of ReviewBothAxes (one child) nor Aggregate's "no spec available" (RESULT.md "Untested" admits it). check.sh: `unproved CodeReview: 15 of 33 pair(s) no path's trace takes … PinFixedPoint:emptyDiff … AskSpec:noSpec`. ≈4.5/5 → 2. |
| C3 | 3 | MAPPING.md covers every sentence of the source: tracker precondition (q1), fixed point ask / rev-parse / three-dot diff / empty diff, spec search order (FindSpec description, `tried` rule), ask for spec + "there isn't one", standards search with mandatory CODING_STANDARDS/CONTRIBUTING, parallel sub-agents, smell baseline verbatim (prompt has all 12 smells), aggregation verbatim with per-axis summary. Out-of-scope lines given reasons. Inventions are departures stated in RESULT.md (NameWorstIssues split, finding line shape, bounded revise loops), none changes the source's behaviour. |
| C4 | 2 | Good: asks for people (AskFixedPoint, AskSpec); decisions are tables; parallel axes are `spawn.forEach constants.axes` of one child with an `axis` parameter and `skipIf: item.id == "spec" && vars.specSource == "none"` (the no-spec branch); smell baseline in ReviewStandards's prompt; git work by agents declaring `Bash`/`Read`, Write for `report.md`; `repo` a start parameter used in prompts and `$FIXTURES/shop` (setup.sh builds the git repo). Weak: no hierarchy at all — both charts are flat (CodeReview 10 leaves, AxisReview 5), no composite for the source's phases, so no outputs flow up and prompts get context only from the root and the spawning state; reports return through shared data `reviews/<axis>.md`, not child outputs. Tiers: PinFixedPoint small/low ✓ (mechanical git), FindStandards small/low ✓, FindSpec normal/medium (inherited from root; a search with ordering rules, acceptable), NameWorstIssues normal/medium ✓ (judging), ReviewStandards and ReviewSpec normal/medium (inherited from AxisReview root; judging against rules ✓). No vendor `agent.model`. |
| C5 | 3 | Descriptions imperative ("Pin the fixed point: confirm…", "Search the repository for every file…"); outcomes checkable (Aggregate: "review.md holds ## Standards and ## Spec, each with its report verbatim…"); events one fact ("The check found that the fixed point does not resolve."). MAPPING "Goals" ties each outcome to its producers. Decision leaves' outcomes ("The parameter axis read as standards or as spec") are thin but true. |
| C6 | 3 | No trigger/handler code: every leaf is an events table; `lib/standins.ts` only imports `../scripted/standins.json`. Only loop without a person (`revise`) bounded at 3 (`checkFailed`); the spec loop has the user in it (q2: unbounded by design). |
| C7 | 3 | Copies a and b: the same 6 PASS lines; instances per path identical (reported: 3 = root + 2 children; others 1); hash of the data files identical per path (reported `ad7fad34` on both). |
| C8 | 1 | `logs/metrics.json`: wall 1026 s, expert wait 16 s, machine 1010 s; 10 calls, 3 rework calls; one Review→Design send-back (calls.jsonl seq 5→6). Designer ran check-c.sh 7 times (RESULT.md: "ran the check seven times (four in the first visit, three after the Reviewer's send-back)"); calls.jsonl records no commands, so the count is RESULT.md's. 7 > 6 → 1. |
| C9 | pass | `check.sh c claude smoke-CodeReview-reported` (CHECK_LIMIT=900): `PASS smoke-CodeReview-reported (reported)`, 7 real agent jobs (PinFixedPoint, FindSpec ×2, FindStandards, ReviewStandards, ReviewSpec, NameWorstIssues). review.md has `## Standards` (None./None.) and `## Spec` with one `[partial]` finding quoting the spec line "The first line names the columns.", noting it predates the diff; summary line per axis. Matches the outcomes. |

Total C1–C8: 20 / 24.

## Expectations

- Sequence pin → spec → standards → parallel reviews → aggregate: ✓ (transitions in `processes/CodeReview/process.fsm.json`); bad ref fails before any other agent ✓.
- Two children at once, each an agent state with its own prompt; smell baseline reaches Standards child ✓ (one child process spawned twice with `axis`).
- No-spec skip is a branch ✓ (`skipIf`), but no path runs it.
- No merge/rerank: Aggregate copies each report verbatim via `write` expression; NameWorstIssues judges per axis ✓.
- Git via agents with Bash/Read declared ✓.
- Ends: reported ✓ run; badRef ✓ run; emptyDiff (layers only); noSpec (route/case only, skip not run); spec-ask loop ✓ run.
- Repository a start input ✓ (`repo` required parameter; prompts use `git -C '<repo>'`).

## Prompt context (quoted)

`a/.home/smoke-CodeReview-reported/runs/…/instances/root.1/jobs/agent.ReviewStandards.1.json`:

> ## Where this state sits
> - Part of the process CodeReview — Review the diff between HEAD and a fixed point the user supplies along two separate axes, Standards and Spec, and report them side by side. Expected outcome: When the review ran, review.md holds the reports under ## Standards and ## Spec, unmerged and unranked, …
> - Started by its state CodeReview › ReviewBothAxes — Review both axes in parallel, each by its own reviewer in a fresh context … 
>   - variable `specSource` = "named" — Where the spec came from …
> - Process AxisReview — Review the diff along one axis and hand its report back. …

Context comes from the ancestors, not hand-written text; it is shallow only because there are no composites. (The Standards child sees `specSource`, a small leak of the Spec axis into the "fresh context".)

## Path checks

No `AMBIGUOUS` lines. The three `cancelled` paths are distinct by route and visits (fixed-point decline after re-ask; spec decline after re-ask; spec decline after one named-but-missing loop). But no path has a `files` or `vars` check: check.sh lists 18 `NEEDED` crossings, `0 covered`; the `reported` path would pass whatever review.md held.

## Expert answers

All four honoured: q1 stop (CheckTracker → trackerMissing with message); q2 ask again unbounded (FindSpec nothingFound → AskSpec loop, specNote in message); q3 decline cancels, only "none" skips (AskSpec events); q4 — the expert overrode the recommendation ("Yes: still give the final report…") and the library follows the expert (NoReport, `standardsStatus`/`specStatus`, Aggregate text, childFailed when both fail). No override by the library.

## Findings

See `evaluation.json`. No `FRICTION:` lines exist (no LOG.md).

1. **skill (high)** — `alternatives/C-roles/tools/static.mjs` `okEnd` drops every route holding revise/failed; emptyDiff and noSpec have only such covering routes, so no path runs them. Fix: per uncovered pair, find the shortest okEnd route through it; flag a pair with none as a hard NEEDED-PATH.
2. **skill (medium)** — generated paths carry no `files`/`vars` checks (18 NEEDED, 0 covered). Fix in static.mjs: emit a files check on the root's declared output files (review.md contains both headings) and vars checks from rule cases.
3. **skill (medium)** — flat charts, no phase composites; Designer needed 7 check runs. Fix in the Designer's prompt (Roles/Design in `alternatives/C-roles/processes`) and an advisory in `tools/check-c.sh`.
4. **engine (low)** — join on `c.status != "pending"` misreads a `blocked` child (Reviewer's open minor).
5. **scenario (low)** — calls.jsonl lacks commands, so validate counts rest on RESULT.md.
