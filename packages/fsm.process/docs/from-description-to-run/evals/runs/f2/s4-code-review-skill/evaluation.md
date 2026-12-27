# Evaluation: s4-code-review-skill, f2 (Formalize3)

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. **Total: 23 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: AxisReview, CodeReview`, no validator warning, `build: ok` on both copies; `logs/validate-strict.txt` is clean too. The checker's lint prints one wording warning (see C5). |
| C2 | 3 | 30 of 30 scripted paths PASS on both copies. All expected ends and loops are covered: `reported`, `fixed-point-unresolved`, `nothing-to-review`, `ask-fixed-point-answered`, `ask-spec-no-spec` (one child), `ask-spec-located` (asked twice). What the paths check has gaps: see Path checks. |
| C3 | 3 | All five numbered steps are in the chart in order, both reviews run at once, and the no-spec branch spawns one child. The smell baseline is copied in full. The report keeps two sections. The extra ends (`trackerMissing`, `reviewFailed`) come from the source or the owner's answers. |
| C4 | 3 | People are `asks`; agents declare `Bash` and `Write` where needed; reviews are spawned children whose reports return through shared files. The three composites are real phases. Every agent state has a fitting tier and effort. Two defects do not change the primitives: a form that prints its text twice, and a prompt line that contradicts read-only steps (findings 3 and 6). |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. (1) The root outcome says "else stopNote says why no review ran". It is false on `checkFailed` and `failed`: both reviews ran, and there is neither `report.md` nor `stopNote`. (2) `FindSpec.trackerDown` "got no answer from the issue tracker and found no spec elsewhere" joins two facts; the checker's lint says so. |
| C6 | 3 | All rules are CEL tables. The spawn key is fixed per visit (`"axis-review-" + item + "-v" + state.visit`). Agent loops stop after 3 calls. The word limit is exact: 399 words pass, 400 fail. |
| C7 | 3 | Ends, instance counts and all `.md` files are the same on the two copies for all 30 paths, once run ids, copy paths and SHAs are normalised. |
| C8 | 3 | 3 `Compile` (validate attempts), 2 `Check`, 1 `Fix`, no dead end. 342 s machine time without the expert's wait, $1.451, 3 agent calls, 1 question round (7 answers). The one fix was for a stand-in marker, not for the process. |
| C9 | pass | `check.sh <copy> claude real-reported`: `PASS real-reported (reported)`, all six agent states run by `claude`. |

## Expectations

| Expectation | Result |
| --- | --- |
| Pin, find spec, find standards, two reviews, aggregate | met |
| Two children at once, own prompts, baseline reaches Standards | met; the baseline is the child's input `smellBaseline`, but no path checks it |
| No spec: the Spec review is skipped by a branch | met; `axes` is `["standards"]`, one child |
| Aggregation does not merge or rerank | met; code copies both reports word for word |
| Git access is declared | met; `Bash` on Pin, FindSpec, FindStandards and both reviewers |
| Ends: report written; early stop on a bad ref or an empty diff | met |
| Asking for a missing spec loops until given or declined | met |
| The repository is a start input | met; `repo` is required, used by every prompt that needs it |

## Agent states

| State | Tier, effort | Fits |
| --- | --- | --- |
| `Pin` | small, low | yes: three git commands |
| `FindSpec` | normal, medium | yes: ordered search with judgement |
| `FindStandards` | small, low | yes: a file search with a rule on its result |
| `Summarise` | small, low | yes: counting, and picking one line per axis |
| `ReviewStandards`, `ReviewSpec` | normal, medium | yes: judging against rules |

There is no `agent.model`. "Where this state sits", from the `reported` run (`root.1/jobs/agent.ReviewStandards.1.json`), shortened:

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec, and report them side by side. […]
> - Started by its state CodeReview › Reviews — Review each axis in its own sub-agent, at the same time. […]
>   - variable `axes` = ["standards","spec"] […]
> - Process AxisReview — Review the diff along one axis, in a context of its own, and hand back its report. […]

The context comes from the ancestors. The composites are `FixedPoint`, `SpecSource` (which holds the ask-again loop) and `Aggregate`. Each has a purpose, an outcome and outputs its leaves write.

## The real run (C9)

The files match the outcomes. The Standards report cites both broken rules by file and quotes the code, and labels smells "possible". The Spec report quotes spec lines and finds the missing 50 percent refusal. The totals (4 and 2) match the reports. Two flaws in `report.md`:

- The Standards report opens with its own `# Standards review` and `## Hard violations`, pasted under `## Standards`. The two-section structure is broken: `##` no longer marks only the axes.
- The summary line ends in `..`: the compiled text adds a full stop after the agent's own.

## Path checks

There is no `AMBIGUOUS` line. I changed the chart and ran the paths with the layers off:

| Change | Result |
| --- | --- |
| baseline, commit list and standards files not passed to the children, and tracker note dropped from the form, all together | **not caught: 30 of 30 PASS** |
| each of those four alone, on 5 paths | **not caught** |
| spec not passed to the Spec reviewer | caught by 3 of 10 paths run, only because their stand-in rows match on the spec's text |
| word limit not passed | caught |
| two-dot diff instead of three-dot | caught, all 5 paths run |

Two generated paths also hold data that cannot be true:

- `find-standards-none-documented`: the review cites `CODING_STANDARDS.md` although no file was found, so it does not show the baseline working alone.
- `ask-spec-no-spec`: `specTotal` is 1 while the Spec report says "no spec available". The report hides it.

My own five paths all PASS: one `located` round, tracker down then `located`, an engine failure in one review, no spec with a failed Standards review (`reviewFailed`), and a given `specPath` with no tracker (`trackerMissing`).

## What the model could not express

- The two declared departures are both fair readings: the final report, not a sub-agent, says "no spec available"; and the reports are never lightly cleaned. The second is a choice more than a limit, since the brief could have fixed the heading levels.
- Nothing the source asks is missing from the library.
- Open, in `RESULT.md`: what happens when `Summarise` fails. Today the run ends with two finished reviews and no report. The owner was never asked.

## Top three compiler, schema or guide changes

1. **`formalize3/compiler/findings.ts:143`** (`settled`): one answered `agent-failure` question silences the rule for every other step. Settle only the steps the answer names. With `Summarise` asked about, the run could keep both reports. This would have raised C5.
2. **`formalize3/compiler/artifacts.ts:222`**: a child's stand-in marks its report with one parameter only (`Round {{visit}} of {{inputs.diffCommand}}.`). Mark every spawn parameter the child reads, so a path fails when one is not passed.
3. **`formalize3/compiler/chart.ts`** (`toldWhy`): it misses a cell an agent returns under the same name (`outputs.specSearch` also writes `vars.specSearch`), so `AskSpec` shows the search result twice. Count same-named outputs as shown.

## Findings

| # | Target | Severity | Finding | Fix |
| --- | --- | --- | --- | --- |
| 1 | skill (Formalize3) | high | `Summarise` failing ends the run with no `report.md` and no `stopNote`, though both reviews are done. The question was suppressed. | `compiler/findings.ts:143`: settle per step. `writer/GUIDE.md`: a failed last step keeps finished work. |
| 2 | skill (Formalize3) | high | Removing the baseline, commits, standards files and tracker note passes all 30 paths. | `compiler/artifacts.ts:222`: mark every child input. `compiler/simulate.ts:268-285`: a shown value holding a newline (the tracker note) is skipped; pin it line by line. |
| 3 | skill (Formalize3) | medium | `AskSpec` prints the search result twice (`logs/check/ask-spec-located.txt`). | `compiler/chart.ts`, `toldWhy`: treat `outputs.x` as `vars.x`. |
| 4 | skill (Formalize3) | medium | Agents' own headings break the report's two sections. | `writer/GUIDE.md`: a file pasted under a heading has its heading level set in the brief and in a `check`. |
| 5 | skill (Formalize3) | medium | Stand-in data contradicts the branch taken (standards cited when none exist; a Spec finding with no spec). | `compiler/artifacts.ts`: let a branch's `example` give the later steps' examples on that route. |
| 6 | skill (Formalize3) | low | Read-only steps are told "Before you create or change anything outside the run…"; `Pin` also says "Change nothing in the repository". | `compiler/artifacts.ts:97-101`: add the line only for steps that change an outside system. |
| 7 | skill (Formalize3) | low | `trackerDown` joins two facts; only the checker's lint reports it, and the writer never sees it. | `compiler/findings.ts`: send that lint line to the writer. |
