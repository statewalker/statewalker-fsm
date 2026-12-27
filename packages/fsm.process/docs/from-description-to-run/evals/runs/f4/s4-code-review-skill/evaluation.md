# Evaluation: s4-code-review-skill, f4 (Formalize3)

**Total 23 / 24. C9: pass.**

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The library was compiled from `model.json`; no session followed the skill, so there are no `FRICTION:` lines to quote.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: AxisReview, CodeReview`, no warnings. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 28 of 28 scripted paths pass on both copies, and every expected end and loop has one (table below). No `AMBIGUOUS` line. |
| C3 | 3 | Every step, question, search order, parallel review and report rule of the source is in the chart. `reviewFailed` and `notReported` are not in the source but carry the owner's answers. Stopping at `setupNeeded` is the owner's answer too. |
| C4 | 3 | Questions are `asks`; routing is CEL tables; the two reviews are two children spawned at once; agents have the tools they need; children return reports through shared files. See Hierarchy. |
| C5 | 2 | Descriptions are imperatives and events state one fact. The outcomes of the phases `FixedPoint` and `SpecSource` are false on their failing exits. |
| C6 | 3 | Only CEL tables, no hand-written trigger or handler. Spawn keys are fixed per visit (`"axis-review-" + item + "-v" + state.visit`). Agent loops stop after 3 rounds. `cases: ok (16 table leaves, 17118 cases, 24 from cases.json)`. |
| C7 | 3 | Same end, same instance count, and the same 103 run files (names and contents) over the 28 paths on both copies. |
| C8 | 3 | 3 compiles, 1 check run, 334 s of machine time, $1.358, 3 agent calls, 2 question rounds, no dead end. Model checks the writer ran inside its own calls are not logged. |

## Expectations

| expectation | path or place | result |
| --- | --- | --- |
| report written | `reviewed` | pass |
| fixed point absent: ask | `ask-point-point-named` | pass |
| bad ref fails early | `no-fixed-point` | pass |
| empty diff stops early | `nothing-to-review` | pass |
| no spec: Spec review skipped | `ask-spec-no-spec` (one child; "No spec available: the Spec review was skipped.") | pass |
| missing spec asked until given or declined | `ask-spec-spec-located` (two rounds), `ask-spec-no-spec-2` (declined) | pass |
| two reviews at once, own prompts | `Review` spawns `AxisReview` for each item of `axes` | met |
| smell baseline reaches the Standards child | parameter `smellBaseline`, passed in full | met in the chart, not proved by a path |
| two sections, not merged or reranked | `Aggregate` copies each report under its heading | met |
| git reading declared | `Bash` in the tools of all five agent states | met |
| repository is a start input | required parameter `repository` | met |

## Hierarchy and agent states

- `FixedPoint` and `SpecSource` are real phases, each with one purpose, a description, an outcome and outputs its leaves write. Only their outcome wording is at fault (C5).
- `AxisReview` is a child process, which gives each reviewer its own context.
- No agent state lacks a tier or an effort, and none names a vendor's model.

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `Pin` | small | medium | runs git commands and copies their output; low would do |
| `FindSpec` | small | medium | an ordered search, then a copy |
| `FindStandards` | small | medium | a search needing some judgement |
| `ReviewStandards`, `ReviewSpec` | normal | medium | judging against rules |

From the `ReviewStandards` prompt of path `reviewed` (`instances/root.1/jobs/agent.ReviewStandards.1.json`):

> ## Where this state sits
>
> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec. Expected outcome: review.md holds the two axes' reports side by side and a one-line summary; else notice says why no review was made.
> - Started by its state CodeReview › Review — Review each axis in its own sub-agent, at the same time. […]
> - Process AxisReview — Review the diff along one axis, apart from the other, for the two-axis review. […]

The context comes from the ancestors. The prompt then lists its inputs a second time in "What to read", which adds nothing.

## The path checks

I broke the chart on copies to see what the paths catch:

| change | caught? |
| --- | --- |
| the smell baseline is not passed to the child | **no, all 28 pass** |
| the spec text is not passed to the child | **no, all 28 pass** |
| the word limit is replaced by 9999 | **no, all 28 pass** (`check.sh` does print a `NEEDED` line for it) |
| the standards files are not passed to the child | yes, 12 paths fail |
| the diff command is replaced by `git diff` | yes, 14 paths fail |
| the spec question no longer says where the lead looked | yes, 5 paths fail |

- **Cause:** a child's stand-in prints only the first three eligible parameters it reads (`artifacts.ts`, `defaultRow`). The smell baseline is the fourth. The spec's example is 94 characters and the limit is 80.
- **Against f3:** f3 caught the first two changes and missed the standards files, so the gap moved.
- **`find-standards-nothing-documented`:** the lead finds no standards, yet the pinned report cites `CODING_STANDARDS.md`.
- **Not run by any path:** `Review:childFailed`, and `failed` and `checkFailed` of both reviewers.
- Otherwise the paths pin their route, the question's text and the final values, so each shows what makes it distinct.

## C9: real agent

`check.sh <copy> claude real-reviewed`: `PASS real-reviewed (reviewed)` in 44 s. Each of the five agent calls passed its check the first time.

- `FindSpec` fetched issue 12 with the fake `gh` and copied its text to `spec.md`.
- The Standards report (179 words) cites the file and rule for four breaches and marks one smell as a judgement call.
- The Spec report (95 words) finds the thrown error for an unknown code and the missing rounding, each with its spec line.
- `review.md` has both sections and the summary line. The summary ends in two full stops.
- This path takes no question and no agent loop, so neither was tried with a real agent.

## What the model could not express

`RESULT.md` says "Departures: None". I found two that should be listed:

- **Waiting for the other review:** if a child breaks outside its agent step, `childFailed` goes straight to `Aggregate`, which can run before the other review is done. This comes from reading the engine's code; I did not reproduce it.
- **Why a lead step failed:** the notice names the step, but gives one fixed sentence for every cause.

Nothing the source itself asks for is missing from the library.

## Top three changes

1. `formalize3/compiler/artifacts.ts` (`defaultRow`): make child stand-ins show every parameter they read, long texts by a short mark. This would not change a score, but it closes the largest gap in the proof.
2. `formalize3/writer/GUIDE.md`, with `compiler/completeness.ts`: a phase's outcome must hold on every exit. This is the only change that would raise the score (C5).
3. `formalize3/model.schema.json`, with `compiler/chart.ts`: let a spawn wait for all children before a failure is routed, and let a failed step pass on its cause.

All findings, with fixes, are in `evaluation.json`.
