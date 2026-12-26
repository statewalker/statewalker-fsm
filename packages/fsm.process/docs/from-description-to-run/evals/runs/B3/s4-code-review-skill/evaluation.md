# Evaluation: B3 / s4-code-review-skill (alternative B, hybrid)

Evaluator reruns used a frozen copy of the skill's scripts at `/tmp/claude-0/s/447329204693/scratchpad/eval/B3/s4-code-review-skill/scripts`, with `FSM_CLI=…/wt3/packages/fsm.process/scripts/cli.mjs`. They ran on copies of the work folder: `…/eval/B3/s4-code-review-skill/a` and `b` for the scripted runs, and `c` for the real agent.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` gives `valid: AxisReview, CodeReview`. `cli build … --home buildhome` prints both hashes. `check.sh --static a` gives `static: ok, 0 warning(s) (2 processes, 15/15 states reached, 9 ends witnessed …)`. `check.sh --mapping a` gives `MAPPING.md: ok`. |
| C2 | 2 | `check.sh a` prints 9 PASS (gen-notReviewable-1/2, gen-reviewed-1/2/3, gen-unconfigured, issue-spec, no-spec, repo-missing). `check.sh a scripted real-asked-spec` prints PASS, and so does the same run on `b`. Expected ends that are covered: report written (issue-spec, gen-reviewed-1), bad ref (gen-notReviewable-1, ended with `"status":"badRef"`), no spec so the Spec review is skipped (no-spec and gen-reviewed-3, `children: {"AxisReview":1}`), the ask-for-spec loop (no-spec, gen-reviewed-2), and the fixed-point re-ask/decline (gen-notReviewable-2, `withdrawn`). **Missing: the empty diff.** No path runs the `emptyDiff` row (CodeReview/process.fsm.json:430); only a `cases.json` case covers it. That is 5 of 6 covered, ≥ ¾. |
| C3 | 2 | Every stage of the source is in MAPPING.md and in the chart: pin, ask, rev-parse/empty check, the spec search order (checked by the `searched` rule at :605), ask for the spec, standards, two parallel reviews, aggregate. MAPPING.md marks "Why two axes", the front matter and "in the foreground" as out of scope, each with a reason. One point off for the invented hard stop: `CheckRequest` `unconfigured` (:240) ends the run when `trackerDoc` is absent, even when a spec path is given. The source only says to *tell* the user to run the setup. RESULT.md records this as a decision, and no question was asked. |
| C4 | 2 | People are `asks` (AskFixedPoint, AskSpec). Decisions are tables (CheckRequest, PickAxis). The two reviews are spawned children (`Reviews.spawn.forEach constants.axes`, key `"review-"+item`, :841-853), and `skipIf` drops the Spec child when there is no spec. The smell baseline is in full in AxisReview/prompts/ReviewStandards.md:7. Git work is agent work with `Bash`/`Read` declared; FindSpec has `Write` for `spec.md`. `repo` is a start parameter used by the prompts and the fixtures. There are stand-ins for every agent state. Hierarchy: `IdentifySpec` is a real phase with a description, an outcome and declared `outputs` (spec.md, specSource) that FindSpec/AskSpec write. **Gap:** the `AxisReview` root declares no `outputs`; its result reaches the parent only as undeclared shared files `reviews/<axis>.{md,txt}`, which Aggregate reads. Agent tiers: PinFixedPoint `small/low` (its own: git commands, clear rules; fits). FindSpec `normal/medium` (inherited from root; it follows a tracker doc and a search order; fits). FindStandards `normal/medium` (inherited; a listing with a clear rule, so `small/low` would do; minor). ReviewStandards and ReviewSpec `normal/medium` (inherited from AxisReview; judging against rules; fits). No agent state lacks a tier, and none sets a vendor `agent.model`. Context flows down through "Where this state sits" (quoted below). |
| C5 | 3 | Descriptions are imperatives ("Confirm that the fixed point resolves…", "Run the Standards review and the Spec review at the same time…"). Outcomes are checkable ("review.md holds ## Standards …"). Each event description names one fact ("The decision read no tracker document."). The composite IdentifySpec's outcome comes from FindSpec/AskSpec, as MAPPING.md Goals shows. |
| C6 | 3 | There is no trigger code: every leaf is a table, and static reports `15 reads checked`. The spawn keys are fixed. Agent loops are bounded (`rounds.max: 3`, `onExhausted: checkFailed`); the only unbounded loops go through a person. No imports beyond the stand-in player. |
| C7 | 3 | On `a` and `b`, every path gives the same route/visits/children lines (a diff of those lines per path is empty). review.md is byte-identical (after the path prefix) for gen-reviewed-1/2/3, issue-spec, no-spec and real-asked-spec. Child counts match (`AxisReview: 2`, or `1` without a spec). |
| C8 | 3 | LOG.md: 1 validate by hand, 9 static checks, 2 mapping checks, 3 trial-copy runs. Wall time 21:04–21:12 (design). metrics.json: `wallSec 646`, `reworkCalls 0`, `questionRounds 0`, `reviews 1`, cost $3.41. No dead end; the misformatted cases.json was fixed on the next run. |
| C9 | pass | `check.sh c claude real-asked-spec` (run in the background, stdin held open) gives `PASS real-asked-spec (reviewed)`, with agents PinFixedPoint, FindSpec ×2, FindStandards, ReviewStandards and ReviewSpec, all `claude`. Route: `CheckRequest -pointMissing-> AskFixedPoint -pointNamed-> PinFixedPoint -pinned-> FindSpec -noneFound-> AskSpec -located-> FindSpec -found-> FindStandards -listed-> Reviews -reported-> Aggregate -reviewed->`. `root.1` took the standards axis and `root.2` the spec axis. What the agents wrote matches the outcomes. `spec.md` is the brief, copied whole. `standards: ["CONTRIBUTING.md"]` is correct for `repos/plain`. review.md has 4 Standards findings, each citing `CONTRIBUTING.md` or naming a baseline smell ("possible Divergent Change"). It has 5 Spec findings, each quoting a spec line verbatim (the percent bug, the expiry, the negative total, `toString` as a known key, loyalty points as scope creep), followed by the summary line. |

**Total: 21 / 24.**

## Agent prompt: "Where this state sits" (`a/.home/issue-spec/runs/…/instances/root.2/jobs/agent.ReviewSpec.1.json`)

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point the user supplies along two separate axes: Standards … The axes stay apart, so that neither masks the other. Expected outcome: When the changes were reviewed, review.md holds …
> - Started by its state CodeReview › Reviews — Run the Standards review and the Spec review at the same time, each by a sub-agent of its own with a fresh context; with no spec, only the Standards review. Expected outcome: Each axis reviewed has its report in the run's shared data, reviews/<axis>.md …
>   - `spec.md` (the parent's file, not in your folder) — The spec's text, copied whole from where it was found.
> - Process AxisReview — Review the diff on one axis alone, reporting what that axis asks for. …

The context comes from the ancestors' descriptions and inputs, not from hand-written text. The `spec.md` line is also shown to the Standards child. That child learns only that the file exists, not what it says, as RESULT.md notes.

## Path checks

- check.sh printed no `AMBIGUOUS` line.
- The generated paths pin route and visits only. `gen-notReviewable-1` does not pin `status: badRef`, so a rule change that turned it into `emptyDiff` would still pass. `repo-missing` pins only `PinFixedPoint:failed`.
- The hand paths are distinct. `issue-spec` pins `vars.specSource "#45"` and the review.md summary line. `no-spec` pins `children 1`, `!spec.md` and "no spec available". `real-asked-spec` pins spec.md content and the headings.
- paths-needed reports 7 crossings that no path checks: `diffCommand`, `standards`, `findings`, `worst`, and the `axis`/`standards`/`spec` spawn parameters. So the axis isolation (no spec to the Standards child, no standards to the Spec child) is unproved.
- `real-asked-spec.json` holds three `spec` answers, but the run uses one; the other two are dead weight.

## Expectations

| expectation | met? |
| --- | --- |
| Sequence pin → spec → standards → parallel reviews → aggregate; ask when the point is absent; fail early | yes |
| Two children at once, each an agent state with its own prompt; the baseline reaches the Standards child | yes (one process spawned twice, with `axis`) |
| No spec → a branch | yes (`skipIf`, one child) |
| Aggregation keeps two sections, unmerged | yes (Aggregate write; the summary names the worst issue per axis) |
| Git read by an agent with Bash/Read declared | yes |
| Ends: report written; bad fixed point | yes |
| Empty diff stops early | in the chart (`emptyDiff` row), **no path runs it** |
| No spec → Spec review skipped | yes |
| Asking for a missing spec is a loop until given or declined | yes (AskSpec located → FindSpec → AskSpec, decline → noSpec) |
| Repo is a start input used by prompts and stand-ins | yes (`repo`, `$FIXTURES/repos/...`) |

## Expert answers

There were no question rounds (`questionRounds: 0`, no `r<n>-form.md`), so there is no expert answer to honour.

## Findings

See `evaluation.json`. In short:

1. **skill, high.** One generated path per end event misses rows with the same event and a different `set`, such as `emptyDiff`. Fix in scripts/static.mjs `--paths` and reference/testing.md: one path per row, plus a `vars` check on what the row sets.
2. **skill, medium.** NEEDED spawn-parameter crossings are optional, so axis isolation goes unproved. Make conditional spawn parameters a required path check (reference/testing.md:53, SKILL.md step 5).
3. **skill, medium.** testing.md has no agent-state example for cases.json, and cases.mjs fills missing parameters from path files. From the log: "FRICTION: testing.md shows a case only for a form…" and "FRICTION: a hand case leaving a parameter out takes it from the first path's parameters…".
4. **engine, low.** D2 ignores `files[...]` reads in `spawn.parameters` ("FRICTION: D2 said only IdentifySpec uses spec.md while Reviews reads it…").
5. **skill, low.** check.sh does not warn about path answers left unused (`real-asked-spec`).
6. **scenario, low.** The expectations do not say whether a missing tracker is an end.

## Hybrid (alternative B): changes that would have raised the score

1. **Code check.** In `alternatives/B-hybrid/processes/Hybrid/prompts/Check.md` and its runner `bin/flow.mjs`, list as Advice the `NEEDED` lines from paths-needed, and every end-bound rule row (event plus distinct `set`) that no path takes. That would have sent the session back for the `emptyDiff` path and the isolation check (C2 → 3).
2. **Verify prompt.** In `alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`, have the reviewer compare each end and variant the source names ("bad ref or empty diff") with the paths that ran. Also have it flag any end that RESULT.md records as an unasked decision and that changes the route, here the `unconfigured` hard stop. The reviewer passed with no findings.
3. **Design prompt.** In `alternatives/B-hybrid/processes/Hybrid/prompts/Design.md` (line 20, Questions), push the session to ask when its RESULT.md ambiguity table holds a route-changing choice. Here that is "stop or go on without the tracker". The session listed 11 decisions and asked nothing (C3 → 3). Also, Design.md line 13 ("Write no `paths/*.json`… keep it in `.scratch/paths`") conflicts with SKILL.md step 5, which is the session's FRICTION. Point to one place for trial paths, or let check.sh take a `--paths-dir`.

Note: one `check.sh --static`/`--mapping` call on copy `a` overlapped with the background C9 run on copy `c`. They were separate folders, and the results were unaffected.
