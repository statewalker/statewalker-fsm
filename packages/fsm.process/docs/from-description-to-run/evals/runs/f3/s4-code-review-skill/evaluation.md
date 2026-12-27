# Evaluation: s4-code-review-skill, f3 (Formalize3)

**Total 23 / 24. C9: pass.**

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The library was compiled from `model.json`; no session followed the skill, so there are no `FRICTION:` lines to quote.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: AxisReview, CodeReview`, no warnings. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 28 of 28 scripted paths pass on both copies, and every expected end and loop has one (table below). `check.sh` still exits 1, for one `AMBIGUOUS` line. |
| C3 | 3 | Every step, question, search order, parallel review and report rule of the source is in the chart. `reviewFailed` and `axisNotReviewed` are not in the source but carry the owner's answers `subAgentFails` and `child-failure`. |
| C4 | 3 | Questions are `asks`; routing is CEL tables; the two reviews are two children spawned at once; agents have the tools they need; children return reports through shared files. See Hierarchy. |
| C5 | 2 | Descriptions are imperatives and events state one fact. The `FixedPoint` phase's outcome, "ref resolves, and diffCommand and commits hold a non-empty change", is false on its exits `fixedPointUnresolved` and `nothingToReview`. |
| C6 | 3 | No trigger or handler code beyond CEL tables. Spawn keys are fixed per visit (`"axis-review-" + item + "-v" + state.visit`). Agent loops stop after 3 rounds. `cases: ok (18 table leaves, 11014 cases, 24 from cases.json)`. |
| C7 | 3 | Same end, instance count, and `.md` run files (names and contents) for all 28 paths on both copies. |
| C8 | 3 | 2 compiles, 1 check run, 345 s of machine time, $1.461, 1 question round, no dead end. The writer also ran its own model check inside its two calls; those runs are not logged. |

## Expectations

| expectation | path or place | result |
| --- | --- | --- |
| report written | `reviewed` | pass |
| fixed point absent: ask | `ask-fixed-point-fixed-point-given` | pass |
| bad ref fails early | `fixed-point-unresolved` | pass |
| empty diff stops early | `nothing-to-review` | pass |
| no spec: Spec review skipped | `ask-spec-no-spec` (one child, "no spec available") | pass |
| missing spec asked until given or declined | `read-placed-spec-spec-found`, `read-placed-spec-spec-not-found`, `ask-spec-no-spec-2` | pass |
| two reviews at once, own prompts | `ReviewAxes` spawns `AxisReview` for each item of `axes` | met |
| smell baseline reaches the Standards child | constant `smellBaseline`, passed in full as a parameter | met |
| two sections, not merged or reranked | `Aggregate` copies each report under its heading | met |
| git reading declared | `Bash` in the tools of `Pin` and both reviewers | met |
| repository is a start input | required parameter `repo` | met |

## Hierarchy and agent states

- `FixedPoint` and `SpecSource` are real phases, each with one purpose, a description, an outcome and outputs its leaves write. Only `FixedPoint`'s outcome wording is at fault (C5).
- `AxisReview` is a child process, which gives each reviewer its own context.
- Tiers fit the work. No state lacks a tier or names a vendor's model.

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `Pin` | small | low | runs three git commands and copies their output |
| `FindIssue`, `FindSpecFile`, `ReadPlacedSpec` | small | medium | search and copy; low might do |
| `FindStandards` | small | medium | a search needing some judgement |
| `ReviewStandards`, `ReviewSpec` | normal | medium | judging against rules |

From the `ReviewStandards` prompt of path `reviewed` (`instances/root.1/jobs/agent.ReviewStandards.1.json`):

> ## Where this state sits
>
> - Part of the process CodeReview — Review the changes since a fixed point along two separate axes, Standards and Spec, and report them side by side. Expected outcome: report.md holds the Standards and the Spec reports side by side and a one-line summary; else notice says why there is no review.
> - Started by its state CodeReview › ReviewAxes — Review each axis in its own sub-agent, at the same time, each with a fresh context. […]
> - Process AxisReview — Review the diff along one axis, apart from the other axis's context. […]

The context comes from the ancestors. The prompt then repeats its inputs in "What to read", which adds nothing.

## The path checks

I changed the chart on copies to see what the paths catch:

| change | caught? |
| --- | --- |
| the smell baseline is not passed to the child | yes, 5 paths fail |
| the spec text is not passed to the child | yes, 4 paths fail |
| the standards files are not passed to the child | **no, all 28 pass** |
| the spec question drops the "issue could not be fetched" notice | yes, 1 path fails |

- The baseline and spec changes are caught because stand-in rows are matched on those inputs, not because a path checks them directly.
- `find-standards-no-standards` is misleading: the lead finds no standards, yet the pinned report says the diff "breaks CODING_STANDARDS.md".
- `AMBIGUOUS  reviewed: its checks also pass on axis-review-review-spec-revise`: only the first child's visits are pinned.
- Every path through `AskSpec` has no tracker. My own path (tracker down, no spec file, then the question) passes and shows both notices, so this is a gap in the paths and not in the chart.
- `checkFailed` and `failed` are taken from `Pin` or a child only; `check.sh` lists 12 step and event pairs no path takes, `ReviewAxes:childFailed` among them.

## C9: real agent

`check.sh <copy> claude real-reviewed`: `PASS real-reviewed (reviewed)`. Each of the five agent calls passed its check the first time.

- `FindIssue` fetched issue 42 with the fake `gh` and copied it unchanged to `spec.md`.
- The Standards report cites the file and rule for three breaches and marks one smell as a judgement call.
- The Spec report finds the missing rounding, the unused `currency` parameter and the `> 10000` limit, each beside a quoted spec line.
- `report.md` has both sections and the summary line. The summary ends in two full stops.
- `FindSpecFile` and `ReadPlacedSpec` were not run by a real agent.

## What the model could not express

- **Failure message (departure):** the run cannot say in its own output which lead step failed and why; only the engine's record has it.
- **Waiting for the other review (departure):** if a child breaks outside its agent, the model cannot say that the other child must finish first.
- Nothing else the source asks for is missing from the library.

## Top three changes

1. `formalize3/compiler/artifacts.ts` (`defaultRow`), with `simulate.ts`: make child stand-ins show every parameter they read, and pin it, so a dropped `standardsFiles` fails a path.
2. `formalize3/writer/GUIDE.md`, with `compiler/completeness.ts`: a phase's outcome must hold on every exit. This is the only change that would raise the score (C5).
3. `formalize3/compiler/routes.ts`: generate a path through each step that writes an optional notice shown in a form, so a tracker failure followed by the spec question is covered.

All findings, with fixes, are in `evaluation.json`.
