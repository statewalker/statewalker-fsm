# Evaluation: s4-code-review-skill, n2 (Formalize3)

Total **23 / 24**. C9: **pass**. Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| id | score | evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: AxisReview, CodeReview`, exit 0, no warning. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 37 of 39 scripted paths pass on both copies. The other two, `ask-point-deadline-passed` and `ask-spec-late-spec-unanswered`, print `NOT ENDED` because they wait out the real one-day deadline, as `RESULT.md` says. Both pass in a copy made with `short.ts … deadlines`. Every expected end and loop has a passing path (table below). |
| C3 | 3 | Every step of the source is in the chart, in the source's order. The 12 smells and the 2 binding rules are in `constants.smellBaseline` (each smell line compared with the source: none missing or changed), and both briefs are verbatim in `Brief`'s `write`. Additions (repeat a missing report once, ask twice for a spec, `incomplete`, `workStopped`) come from the expert's answers or are marked `(assumed)`/`(engine)`. |
| C4 | 3 | Two `AxisReview` children spawned at once by `ReviewAxes` (`forEach: vars.axes`); no Spec child when `specSource` is empty; people are `asks`; reports return through `shared/reports/<axis>.md`; `repo` is a start parameter; `Bash` is declared. Details below. |
| C5 | 2 | Descriptions are imperatives and events name one fact. Two gaps: some acceptance criteria are said to be proven by a check that does not test them, and `Pin`'s outcome is false on three of its exits. Details below. |
| C6 | 3 | Rules are pure CEL; spawn keys are fixed per visit (`axis-review-<axis>-v<visit>`, with `skipIf`); agent retries stop at 2 or 3 calls, `repeats` and `specAsks` at 1. No imports beyond the generated stand-in player. |
| C7 | 3 | Copies `a` and `b`: 39 paths compared, 0 differ in instance count or in the final `.md` files (run ids and temporary paths masked). |
| C8 | 3 | 3 `Compile`, 3 `Check`, 724 s of machine time, $4.317, 10 agent calls, 1 round of questions, no dead end (`LOG.md`). |

## Expectations

| expectation | result |
| --- | --- |
| Ask for a missing fixed point | `ask-point-named`, `no-fixed-point`: pass |
| Fail early on a bad ref, stop early on an empty diff | `fixed-point-rejected`, `pin-point-diff-empty`: pass, no child started |
| Ask for a missing spec, in a loop until given or declined | `read-answer-readable`, `ask-spec-no-spec`, `ask-spec-spec-declined`, `spec-asks-bound`: pass. The loop stops after one repeat, as the expert answered (`i5`) |
| No spec skips the Spec review | a branch in `Brief`; `report.md` says "no spec available": pass |
| Two parallel reviews, own prompts, baseline reaches Standards | pass; the baseline is in the real run's `standards-prompt.md` |
| Two sections, not merged | pass; `Present` copies the reports by code |
| Git access declared | pass; `Bash` in the tools of `PinPoint`, `FetchIssue`, `LookInRepo`, `ReadAnswer`, `FindStandards` and both reviewers |
| Repository as a start input | pass; `repo` |

## C4: hierarchy, tiers, context

`Pin`, `FindSpec`, `Review` and `Report` are real phases. Each has a description, an outcome and declared outputs that its leaves write. `FindStandards` stands alone, which fits a single step.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `CodeReview/Pin/PinPoint` | small | low | yes: git commands and a copy |
| `CodeReview/FindSpec/FetchIssue` | normal | medium | yes: follows a tracker doc it has not seen |
| `CodeReview/FindSpec/LookInRepo` | small | low | acceptable: matching a spec to "the feature" needs some judgement |
| `CodeReview/FindSpec/ReadAnswer` | small | low | yes |
| `CodeReview/FindStandards` | small | low | yes: a search with a clear rule |
| `CodeReview/Report/Summarize` | small | low | yes: count and copy |
| `AxisReview/StandardsReview` | normal | medium | yes |
| `AxisReview/SpecReview` | normal | medium | yes |

No state lacks a tier or an effort, and none names a vendor's model.

"Where this state sits", from the C9 run's `agent.FetchIssue.1.json`:

> - Process CodeReview — Review the changes since a fixed point along two axes, Standards and Spec, and report them side by side. Expected outcome: report.md holds the Standards and the Spec reports under their own headings when the review was made; else problem or stopped.md says why it was not.
> - Inside CodeReview › FindSpec — Look for the spec in the issues the commits name, the passed path and the spec folders, then ask the user. Expected outcome: specSource names the spec, or is empty when there is none.

The context comes from the ancestors and the inputs. The two reviewers also get a composed `prompt` parameter, which the source itself prescribes.

## C5: the two gaps

1. **Proof claimed that is not there.** `MAPPING.md` says "The fetched issue is one the commits refer to, with its contents." is proven by "a check on what FetchIssue returns". The check only compares two things the agent wrote: `outputs.specSource.split(", ").all(r, hasHeading(files["spec.md"], r))`. An issue the commits never mention passes. The same holds for `LookInRepo`, "The path found is that of a spec": its check tests only `passedPath`. The cause is `compiler/acceptance.ts:61`, which prints "a check on what … returns" whenever the outcome has any `check`. So `RESULT.md`'s list of unproven criteria is too short.
2. **`Pin`'s outcome** is "point, diffCommand and commits hold the pinned diff", but `Pin` also exits with `noFixedPoint`, `fixedPointRejected` and `pinPointStopped`, where they do not. The root's outcome does cover its failure ends.

## The path checks

- No `AMBIGUOUS` line in either full run, and comparing the check blocks shows that no two paths with the same end have the same checks. Each path pins its route; the ones that reach a review also pin visits, children and report text. I found no vacuous path.
- **Never tested:** `uncommitted: true`. It is `false` or absent in all 39 paths, so the line "Uncommitted changes were not reviewed." in `report.md` and `stopped.md` has never been written.
- **Never tested:** `ReviewAxes:childFailed` and `ReviewAxesChildFailed` (declared in `RESULT.md`), and `SpecReview:failed`, `SpecReview:checkFailed`, `StandardsReview:checkFailed`.
- In the paths without a tracker the stand-in reports `docs/specs/discount.md` as unreadable while the fixture has that file. These paths prove routing, not a plausible case.

## C9

`check.sh <copy> claude real-reviewed`: `PASS real-reviewed (reviewed)`. Six agent states ran, one call each. `LookInRepo` and `ReadAnswer` were not reached, and the path takes no loop.

- `FetchIssue` read issue 42 through the fake `gh` and wrote it to `spec.md`.
- The Standards report (143 words) cites file and rule for 3 hard violations and labels 1 smell "Possible Primitive Obsession".
- The Spec report (125 words) quotes the spec line and finds the planted fault (no floor at zero).
- `report.md` keeps both under their headings and ends with one summary line. Blemish: it says "Spec: 1 findings", here and in the scripted paths.

## What the model could not express

`RESULT.md` lists one departure: declining and not answering the fixed-point question share the end `noFixedPoint`. That is a choice, not a limit of the model: `pointReply` tells them apart. I found nothing the source asks for that the library lacks. The model has no way to give a cell a second example value that must be played where a write step's text depends on it, hence the untested uncommitted-changes line.

## Findings

This library came from Formalize3, so the `skill` findings name the compiler's files. There are no `FRICTION:` lines to quote.

1. **skill, medium.** A criterion is reported as proven by a check that does not test it. Fix in `formalize3/compiler/acceptance.ts:61`: print the check's own CEL in the "proven by" cell and call it "a check on the answer's form" unless the writer marks it as proving the criterion; have the reviewers compare the two.
2. **skill, medium.** A write step's conditional text can go untested without a word. Fix in `formalize3/compiler/routes.ts` (and `completeness.ts` for the note): for each ternary in a `write`, generate a path for each side, or report the side no path takes.
3. **skill, low.** A phase's outcome may be false on its failure exits. Fix in `formalize3/writer/GUIDE.md`, the `outcome` rule: a phase's outcome must hold on every exit, naming the cell that says why there is no result; check it in `completeness.ts`.
4. **skill, low.** "1 findings". Fix in `formalize3/writer/GUIDE.md`, on write steps: word a count so that it reads well for 1 ("findings: 1").
5. **engine, low.** `check.sh` on the library as delivered reports two `NOT ENDED` paths and waits up to 300 s for each. Fix in `scripts/check.sh`: let a path file declare that it needs shortened timers, and report it as such at once.

## Top three compiler changes

1. `formalize3/compiler/acceptance.ts`: say what a check really tests (finding 1; C5).
2. `formalize3/writer/GUIDE.md` with a rule in `compiler/completeness.ts`: a phase's outcome holds on every exit (finding 3; C5).
3. `formalize3/compiler/routes.ts`, with a list of `examples` for a cell in `model.schema.json`: play both sides of each condition in a write step (finding 2; no point lost here, but the largest untested behaviour).
