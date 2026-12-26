# Evaluation: D3, s4-code-review-skill

Alternative D (compiler). Everything was rerun on fresh copies with a frozen copy of the scripts. **Total 22 / 24, C9 pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: AxisReview, CodeReview`, no warning; `build: ok`, on both copies. |
| C2 | 3 | 14 of 14 scripted paths pass on both copies. Every expected end and loop is covered: `reviewed`; bad ref (`no-fixed-point`); no ref given (`ask-fixed-point-*`); empty diff (`nothing-to-review`); no spec, so one child (`ask-spec-no-spec`, `children: {AxisReview: 1}`); the ask-for-a-spec loop, twice round (`ask-spec-spec-located`). What the paths check is weak: see Path checks. |
| C3 | 3 | All five steps of the source are in the chart: fixed point, spec, standards sources, two parallel reviews, side-by-side report. The spec is searched in the source's order (`prompts/FindSpec.md`). The full smell baseline, 12 smells and both rules, is the constant `smellBaseline`, passed to the child. Both briefs keep the source's words. The report has two sections, not reranked, and one summary line with the worst issue per axis. The `/setup-matt-pocock-skills` note is carried. Nothing is invented beyond the bracketed finding labels, which the count check needs. |
| C4 | 2 | Right: forms for the user; tables for decisions; one `AxisReview` spawned per axis; `Bash` and `Write` declared; the repository is the parameter `repo`; results return through shared files. Faults: the Standards child is shown the spec (below), and `CodeReview` is flat, with no phase for the find-or-ask loop. |
| C5 | 2 | Descriptions are imperatives and outcomes can be checked. Faults: `prompts/PinDiff.md` says "claim unresolved" and "claim emptyDiff", but the events are `noFixedPoint` and `nothingToReview`; `noFixedPoint` stands for two facts, a declined form and a ref that does not resolve. |
| C6 | 3 | No trigger code: CEL tables only. Spawn keys are fixed (`axis-review-<axis>-v<visit>`). Each agent state has at most 3 rounds, then `checkFailed`. The round count resets between visits: 4 trips through `AskSpec`, then a malformed answer, still ended `reviewed`. |
| C7 | 3 | Ends, steps, visits, child counts and files are the same in both copies for all 14 paths. |
| C8 | 3 | From `LOG.md`: 2 `compile --check` runs, 4 `check.sh` runs, 261 s machine time (272 s wall less 11 s for the expert), $2.16. No dead end; the fix call reworked the model for a strict warning and wrong path expectations. |
| C9 | pass | `real-reviewed` ended `reviewed`; all five agent states passed on their first call. |

## Real agents (C9)

The Standards report holds 3 violations, each citing its rule, and 2 labelled smells. The Spec report holds 6 findings, each quoting a spec line. Both counts match `findings`. `gh issue view 12` was called and the repository was left unchanged. `review.md` holds both reports verbatim and the summary line.

Two extra real runs tested the early stops: `since: "mian"` ended `noFixedPoint` and `since: "HEAD"` ended `nothingToReview`. Both agents used the listed event despite the brief's wrong names.

## Agent states

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `CodeReview/PinDiff` | small | medium | fits; `low` would do for three git commands |
| `CodeReview/FindSpec` | small | medium | fits |
| `CodeReview/FindStandards` | small | medium | fits |
| `AxisReview/ReviewStandards` | normal | medium | fits: judging against rules |
| `AxisReview/ReviewSpec` | normal | medium | fits |

No state lacks a tier or effort, and none names a vendor's model.

"Where this state sits", from `ReviewStandards` on the scripted path `reviewed` (the C9 prompt also shows `specText`):

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec, and report them side by side. […]
> - Started by its state CodeReview › ReviewAxes — Review the diff on each axis at the same time, each in a fresh context; without a spec, on Standards alone. […]
>   - variable `axes` = ["standards","spec"] […]
>   - variable `specText` = "Source: issue #12\n\nApply a percentage discount to an order's total.\n" — The text of spec.md, as the Spec reviewer is given it.
> - Process AxisReview — Review the diff on one axis, apart from the other. […]

The context comes from the ancestors, not from hand-written text. But `specText` should not be there: the source separates the reviews "so they don't pollute each other's context".

## Path checks

Routes, visits, child counts and end variables tell the paths apart, and `check.sh` prints no `AMBIGUOUS` line. The `files` check does not: all eight `reviewed` paths pin only `## Standards` and `## Spec`, which code always writes. I changed the library on copies and reran all the paths:

| change | result |
| --- | --- |
| the two reports swapped under their headings | 14 of 14 pass |
| both `no spec available` texts removed | 14 of 14 pass |
| an empty `smellBaseline` passed to the children | 14 of 14 pass |
| both children given the axis `standards` | caught by `validate` (X1) |

`check.sh` hints at the gap with four `NEEDED` lines, which the pipeline ignores.

Two routes the session left unproved work when played by hand: `ReviewAxes:axisMissing` (the other axis is still reported) and `trackerFound: false` (the setup note is in the form and in `review.md`).

## What the model could not express

`departures` is empty, and I found nothing the source asks that the library lacks. Three limits do show:

- The model cannot keep a parent's cell from one of its children, hence the spec in the Standards prompt.
- The guide has no way to say that a path must check a text inside `review.md`.
- A child whose agent *fails*, rather than failing its check, ends the whole run `childFailed` and loses the other axis's report. The source is silent on this; the session's assumption covers only the failed check.

## Top three changes to the compiler

1. **Pin the content of written files** (`compiler/artifacts.ts`, and `check.sh` to act on `NEEDED` lines). This closes all three vacuous checks above.
2. **Rename an event in the brief too, or refuse the model** (`compiler/model.ts` near line 261, and `writer/GUIDE.md`). This would raise C5.
3. **Ask for a phase around a find-or-ask loop** (`writer/GUIDE.md`, with a finding in `compiler/chart.ts`). This would raise C4, together with the engine fix for the spec leak.

## Findings

The full list, with fixes, is in `evaluation.json`. This pipeline writes no `FRICTION:` lines, so none are quoted. Its own notes support two findings: "`AxisReview`'s agents play their default rows" (`RESULT.md`), and "no path checks four values where they are used" (`logs/d/fix-transcript.txt`).
