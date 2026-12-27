# Evaluation: s4-code-review-skill, f0 (Formalize3)

**Total 20/24. C9: pass.** Everything was rerun with a frozen copy of the skill's scripts: two fresh copies (a, b), one real-agent copy, one copy with five probe paths written by the evaluator, and one mutated copy.

**The main defect.** When one review's agent fails, the other review's finished report is thrown away and the run ends `noReport`. The owner had answered the opposite ("keep the other axis's report"). The compiler reports the route as built; it is not. No generated path shows it.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; `logs/check/validate.txt`: `valid: AxisReview, CodeReview`, no warnings. |
| C2 | 3 | All expected ends and loops are covered; 16 of 16 paths pass on both copies, exit 0 (table below). |
| C3 | 2 | Every stage of the source is there, in order, and nothing is invented. One point off: `MAPPING.md:85` lists the AxisReview end `notCompleted`, and `grep -c notCompleted processes/*/process.fsm.json` gives 0 for both charts. `RESULT.md:48-51` says the four events are "sent as notCompleted"; the run sends `failed` or `checkFailed`. |
| C4 | 2 | Primitives, tiers and context are right (below). One point off: a child's result does not reach its parent when its sibling fails (probes below). |
| C5 | 2 | Descriptions are imperatives and the outcomes can be checked. One point off: `trackerDown` joins two facts (the lint: "The tracker did not answer, and the lead found no spec elsewhere."), and `MAPPING.md:138` says `notCompleted` is "Reached from no step", so a stated goal of the child has no producer. |
| C6 | 3 | CEL event tables only, no handlers and no imports beyond the stand-in player. `routes: ok`, `cases: ok (16 table leaves, 4624 cases, 19 from cases.json)`. Spawn keys are fixed per axis and visit. Agent loops stop at 3 calls; the one unbounded loop (FindSpec, AskSpec) goes through a person, and a probe took it five times without trouble. |
| C7 | 3 | Same result lines, instance counts and markdown files (md5, run ids removed) on both copies: 3 instances with a spec, 2 without, 1 when the run stops early. |
| C8 | 2 | `LOG.md`: 4 `Compile` (validate attempts), 3 `Check`, 2 fix rounds, 1 round of 5 questions, 470 s machine time, $1.887. The writer's own `check.mjs` runs are not logged, so they are not counted. Fix 2 (107 s, $0.485) ended with the finding contested, not fixed. |
| C9 | pass | `real-reviewed` ended `reviewed` in 44 s with five real agents, each on its first call. |

## C2: expected ends and loops

| Expected | Path | Result |
| --- | --- | --- |
| report written, both reviews at once | `reviewed` | pass |
| fixed point absent, asked | `ask-point-point-supplied`, `ask-point-no-fixed-point` | pass |
| bad ref stops early | `no-fixed-point` | pass |
| empty diff stops early | `empty-diff` | pass |
| no spec, Spec review skipped | `ask-spec-no-spec`, `ask-spec-no-spec-2` | pass |
| asking for the spec loops until given or declined | `ask-spec-spec-located` | pass |

The other nine (`setup-needed`, `step-failed`, `pin-revised`, `find-spec-tracker-down`, `find-standards-*`, `reviews-report-missing`) pass too.

## Probes written by the evaluator

| Probe | Expected by the owner's answer | Got |
| --- | --- | --- |
| the Standards agent fails, Spec works | `reviewed`, with the Spec report | **`noReport`** |
| the Spec agent fails, Standards works | `reviewed`, with the Standards report | **`noReport`** |
| both agents fail | `noReport` | `noReport` |
| both reviews fail their check three times | `noReport` | `noReport` |
| the user names a spec five times before it is found | `reviewed` | `reviewed` |

`inspect --history` of the first probe: `root.1 end status failed`, `root step childFailed`, `root.2 cancel`, `root.2 end cancelled`, `root end noReport`. The Spec agent had already finished ("Done: ReviewSpec"). `review.md` then says under both headings that the review did not complete.

The cause is in `formalize3/compiler/model.ts`, `normalizeEvents` (672-704). It renames an event routed to an end of another name. `failed` and `checkFailed` are sent by the engine, so they cannot be renamed, but the function drops the route and reports it as done. The child then ends on `failed`; `childFailed` reaches the parent before the join, and leaving `Reviews` cancels the sibling. `reference/children.md` (engine rules, and fan-out rule 7) states the right shape: route `failed` to a leaf that sends the child's own event.

The compiler had the evidence: its note "path reviews-child-failed dropped … (AnyReport sends noReport, not reviewed)". The writer contested the finding instead of reading it as a fault. A review that only fails its check (`checkFailed`) does keep the other report, as `reviews-report-missing` shows.

## C4: hierarchy, context, tiers

- `FixedPoint` and `SpecSource` are real phases, each with a description, an outcome and declared outputs that their leaves write. `AxisReview` is spawned once per axis in parallel; the Spec child is not spawned when `spec` is empty. The smell baseline reaches the Standards child as a parameter.
- People's steps are `asks`; the decisions are rules on data; aggregation is code that keeps two sections and does not rank across them.
- The repository is a start parameter used by the prompts, and git work is given to agents with `Bash`.
- Minor: the root declares only `review.md` as an output, although five ends deliver `problem` or `failure.md`.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| CodeReview/Pin | small | low | yes: runs three git commands and copies their output |
| CodeReview/FindSpec | normal | medium | yes |
| CodeReview/FindStandards | normal | medium | yes |
| AxisReview/ReviewStandards | big | high | acceptable: judges code across files |
| AxisReview/ReviewSpec | big | high | acceptable, for the same reason |

No state names a vendor's model. "Where this state sits", from the C9 run's `agent.ReviewStandards.1.json`:

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec, and report them side by side. Expected outcome: review.md holds the Standards and Spec reports side by side and a one-line summary; else problem or failure.md says why no review was made, or review.md that no axis completed.
> - Started by its state CodeReview › Reviews — Run the Standards and the Spec reviews at the same time, the Spec one only when there is a spec. Expected outcome: Each axis's report is in the shared data, reports/<axis>.md, […]
>   - variable `standardsList` = ["CODING_STANDARDS.md"] — The standards files handed to the Standards review; empty when the repository documents nothing.
> - Process AxisReview — Review the diff along one axis, Standards or Spec, apart from the other axis. […]

The context comes from the ancestors' own texts; none is written by hand.

## C9: what the agents wrote

- Pin returned `git diff main...HEAD`, the real commit and SHA. FindSpec followed the commit's `#42` through the fake `gh`. FindStandards returned only `CODING_STANDARDS.md`, the one that exists.
- The Standards report (210 words) cites the standard for two hard violations and names two smells as "possible". The Spec report (166 words) quotes the spec line for each of its three findings. Both are under 400 words, and the counts in the summary (4 and 3) match the reports.
- `git status` in the repository under review is clean.

## The path checks

Most paths pin their route, visits, variables and children. `check.sh` printed no `AMBIGUOUS` line. Three gaps:

- **Fixed text in conditional parts is not checked.** I replaced "no spec available" and "review did not complete" in the chart with other words: `ask-spec-no-spec`, `ask-spec-no-spec-2` and `reviews-report-missing` still passed. "no spec available" is wording the source requires. The same change to the tracker note and the setup message was caught.
- **`ask-spec-no-spec` and `ask-spec-no-spec-2` have identical checks.** Only the answer differs (no, or declined), so neither shows which was given.
- **Not covered:** `AnyReport: noReport`, `Reviews: childFailed`, and `reportWordLimit` where it is used (`NEEDED`).

## What the model could not express

- **Declared:** `failure.md` names the failed step but not the agent's error, because expressions cannot read it.
- **Declared, but wrongly explained:** `noReport` has no generated path. The reason given is that no example can set the count to 0. A path where both reviews fail reaches it (`x-both-check` above).
- **Not declared:** an agent's `failed` ending a child on the child's own end. The schema accepts it and the compiler does not build it.
- Nothing else the source asks for is missing from the library.

## Findings

1. **High, compiler.** One failed review discards the other. Fix in `formalize3/compiler/model.ts`: when `failed`, `timedOut` or `checkFailed` is routed to an end of another name, add a small step that sends that end's event, and never report a rename that was not made.
2. **High, compiler.** A dropped path hid that defect. Fix in `formalize3/compiler/simulate.ts` and `routes.ts`: when a replay leaves the planned route at a decision after `childFailed` or `missing`, keep the path with the end it reached and raise it as a behaviour finding; generate one path per failing child and one where all fail.
3. **Medium, compiler.** Fixed text inside `${… ? … : "text"}` is never checked. Fix in `simulate.ts` (`literalLines` and the checks at 352-386): take the lines of the branch that was chosen.
4. **Low, compiler.** Two paths have identical checks. Fix in `simulate.ts`: pin how the form was closed, or merge them.
5. **Low, writer's guide.** `trackerDown` joins two facts. Fix in `writer/GUIDE.md` (`roles[].failure`): describe only that the system did not answer; have `check.mjs` run the same lint as `mapping.mjs`.
6. **Low, compiler.** `RESULT.md` says the repository has "No fake", though `fixtures/repo` is built for it. Fix in `compile.ts:559`: test `fake.git` too.

There are no `FRICTION:` lines to quote: this run has no session log.

## Top three changes to raise the score

| Change | File | Would raise |
| --- | --- | --- |
| Build a real step for an engine event routed to a child's own end | `formalize3/compiler/model.ts` | C3, C4, C5 |
| Turn a path dropped after `childFailed` or `missing` into a behaviour finding, and generate the failing-child paths | `formalize3/compiler/simulate.ts`, `routes.ts` | C4; C8, by avoiding the contested fix round |
| One fact per failure event, linted while the model is written | `formalize3/writer/GUIDE.md`, the kit's `check.mjs` | C5 |
