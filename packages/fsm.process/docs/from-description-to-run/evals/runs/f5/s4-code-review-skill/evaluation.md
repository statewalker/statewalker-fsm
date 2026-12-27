# Evaluation: s4-code-review-skill, run f5 (Formalize3)

**Total 23 / 24. C9: pass.** The work folder is the output of the Formalize3 compiler from one `model.json`. Everything below was rerun on two fresh copies, with a frozen copy of the scripts.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: AxisReview, CodeReview`, no warning. `cli build` prints both hashes. |
| C2 | 3 | 28 of 28 generated paths `PASS` on both copies, exit 0, no `AMBIGUOUS` line. Every end and loop of `expectations.md` has a path (table below). |
| C3 | 3 | Every stage, decision, person and parallel group of the source is in the chart. The added ends are the source's (`setupNeeded`) or the owner's answers (`failed`, a failed axis told as not reviewed). The smell baseline is in `ReviewStandards.md` in full. |
| C4 | 3 | People are forms, routing is CEL tables, the two reviews are two spawned children, each agent has the tools it needs. Tiers fit (below). |
| C5 | 2 | `TellFailure`'s outcome, "failure.md names the step that failed and the reason", is false on 2 of the 6 agent-failure routes (finding 1). The other descriptions, outcomes and events hold. |
| C6 | 3 | Tables read declared cells and send one event; the spawn key is fixed per visit (`axis-review-<axis>-v<visit>`); every agent loop has `rounds.max` 3; the one other loop (`FindSpec` and `AskSpec`) goes through the user. `scripted/index.ts` and `lib/standins.ts` import only local files. |
| C7 | 3 | The 28 traces of the two copies are identical in ends, steps, visits, children, files, variables and forms, once run ids, timestamps and home paths are normalised. |
| C8 | 3 | `LOG.md`: 3 `Compile` (validate attempts), 2 `Check`, no dead end. 416 s of machine time without the expert's wait, $1.698, 3 agent calls, 1 question round. |
| C9 | pass | `check.sh <copy> claude real-reviewed`: `PASS real-reviewed (reviewed)`. |

## Expectations

| expectation | result |
| --- | --- |
| Ask for an absent fixed point | met: `ask-point-point-answered` |
| Fail early on a bad ref; on an empty diff | met: `no-fixed-point`, `empty-diff`, both before any child starts |
| Find the spec; ask when absent, in a loop until given or declined | met: `ask-spec-spec-pointed` (two rounds), `ask-spec-no-spec`, `ask-spec-no-spec-2` (declined) |
| Find the standards sources | met: `FindStandards`; its check requires every named `CODING_STANDARDS.md` or `CONTRIBUTING.md` on the list |
| Two reviews in parallel, each with its own prompt | met: `Review` spawns `AxisReview` once per axis; in the real run both started at 19:17:29 |
| The smell baseline reaches the Standards child | met: in its prompt, all 12 smells and the 2 rules |
| No spec skips the Spec review | met: `forEach` is `["standards"]`; the path has 1 child and the report says "No spec available: the Spec review was skipped." |
| Two sections, not merged | met: `Aggregate` is code that places each report under its heading |
| Git access declared | met: `Bash` in the tools of all five agent states |
| Repository as a start input | met: `repo` is a required parameter, read by every agent state |
| Ends: report written; failed early | met: `reviewed`, `noFixedPoint`, `emptyDiff` |

## C4: hierarchy, context and tiers

The two composites are real phases. `PinPoint` ("Pin the fixed point and confirm there is a diff to review.") hands up `diffCommand`, `commits` and `pinNote`, all written by its leaves. `SpecSource` hands up `spec.md` and `specStatus` and holds the find and ask loop. Both have a description, an outcome and declared outputs. The root declares `report.md`, `setup.md`, `failure.md` and `pinNote`.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `CodeReview/Pin` | small | low | yes: three git commands and a copy |
| `CodeReview/FindSpec` | normal | medium | yes: an ordered search, then a verbatim copy |
| `CodeReview/FindStandards` | small | low | yes: a file search with a clear rule |
| `AxisReview/ReviewStandards` | normal | medium | yes: judging against rules |
| `AxisReview/ReviewSpec` | normal | medium | yes: judging against a spec |

No state names a vendor's model. "Where this state sits", from the prompt of `ReviewSpec` in path `reviewed`:

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec. Expected outcome: report.md holds the two reports side by side and a one-line summary when the run ends reviewed; else setup.md, pinNote or failure.md says why nothing was reviewed.
> - Started by its state CodeReview › Review — Run the Standards and the Spec review at the same time; without a spec, only the Standards review. Expected outcome: reports/<axis>.md in the shared data holds the report of each axis whose reviewer gave one.
>   - variable `specStatus` = "found" — Whether there is a spec to review against; unanswered when the user turned the form down.
>   - `spec.md` (the parent's file, not in your folder) — The spec: a line `Source: <issue or path>`, then its contents.
> - Process AxisReview — Review the diff along one axis, Standards or Spec, in a context of its own. […]

The context comes from the ancestors and the inputs. The brief adds only the work itself.

## The path checks

- Each path pins its own route, visits, variables, child count and report text. Paths on one child pin that child (`root.1` or `root.2`).
- The stand-ins print what they were given ("Round 1 of git diff main...HEAD, [...]"), so a lost input shows.
- **Two paths pin a wrong text** (finding 1): `paths/failed.json:20` and `paths/find-standards-check-failed.json:27`. The expected values come from replaying the library's own expressions, so a wrong expression confirms itself.
- `reportWords` is checked on no path (`NEEDED` line). `ReviewSpec:failed`, both reviewers' `checkFailed` and `Review:childFailed` are on no trace (`unproved` lines).

## C9

The run ended `reviewed` with one call per agent state and no send-back. `Pin` and `FindStandards` ran on Haiku, the other three on Sonnet.

- `spec.md` holds issue 12, fetched with `gh issue view 12`, behind a `Source:` line.
- The Standards report has 4 findings, each citing its file and rule: `var`, bare numbers, no JSDoc, a commit without its issue.
- The Spec report has 3 findings, each quoting a spec line, including the planted `quantity > 10` and the missing refusal of a negative quantity.
- The counts in the summary match the reports, and the repository was left unchanged.
- One flaw: each reviewer opened its report with its own title, so `report.md` shows `## Standards` followed by `# Standards` (finding 4).

## What the model could not express

- **Which step failed.** A step shared by several failures (`TellFailure`) has no fact naming its sender. The writer inferred it from which cells are set, which is wrong after a refused answer. The model does not list this as a departure.
- The three recorded departures (`failed` of `Pin`, `FindSpec` and `FindStandards`) are not limits of the model. They answer a check that asks to rename an engine event (finding 3).
- Nothing the source asks for is missing from the library.

## Findings

1. **high, skill (compiler and guide): `failure.md` names the wrong step when a check is exhausted.** In path `failed`, `Pin` is refused three times and the file says "The review failed at: finding the spec (FindSpec)." In `find-standards-check-failed`, `FindStandards` fails and the file says "the reviews (Review)". The cause is `model.json:898`: it tests `has(vars.diffCommand)` and `has(vars.standardsFiles)`, but a refused answer's values stay in the variables. The owner had asked for a run that says "which step failed and why". Fix: in `formalize3/compiler/chart.ts`, give a step reached by `failed` or `checkFailed` the sender's id as a fact the model can read, add it to `model.schema.json`, and say in `writer/GUIDE.md` never to infer the failed step from cells.
2. **medium, skill (compiler): generated paths confirm a wrong text.** The replay takes its expected file text from the library itself, so finding 1 passed all 28 paths. Fix: in `formalize3/compiler/simulate.ts`, on a path through `failed` or `checkFailed` of step X, report a finding when the text written next names another step's id and not X.
3. **medium, skill (compiler): a check asks for what cannot be done.** `event-is-end-name` told the writer to rename `failed` on three steps, though `README.md` says the engine's events "keep their names". The result is three contested findings and three departures that are not departures. Fix: in `formalize3/compiler/completeness.ts` (the `event-is-end-name` rule), skip `ENGINE_EVENTS`.
4. **low, skill (guide): the reason an axis was not reviewed is lost.** `whyNot` is written by both reviewers and read by nothing (`logs/scopes.txt`), so the report says only that the reviewer failed. The reviewers' own titles also double the headings. Fix: in `writer/GUIDE.md`, have a child that ends short publish its reason, and have a brief whose file is placed under a heading say "no title"; in `compiler/completeness.ts`, report a written cell that no step, end or check reads.
5. **low, engine: the rules layer cannot build a case for three rules** (`NO CASE` for `findingsReported` twice and `oneReport`), though paths take all three. Fix: in the skill's `scripts/cases.mjs`, use the data of the recorded traces as cases.

There is no `FRICTION:` line to quote: this folder has no session log of the skill's kind.
