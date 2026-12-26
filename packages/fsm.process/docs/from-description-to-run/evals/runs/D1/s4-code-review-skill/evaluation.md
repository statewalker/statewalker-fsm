# Evaluation: s4-code-review-skill, D1 (alternative D, the compiler)

Evaluated on fresh copies with a frozen copy of the skill's scripts. Total: **22 / 24**. C9: **fail**.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`, no warnings; `routes: ok`, `cases: ok (13 table leaves, 8490 cases)`. |
| C2 | 3 | 9 of 9 scripted paths PASS on both copies: `reviewed`, `no-fixed-point`, `empty-diff`, `failed`, `check-failed`, `ask-fixed-point-fixed-point-named`, `ask-fixed-point-no-fixed-point`, `ask-spec-spec-named` (two rounds), `ask-spec-no-spec`. Every end and loop of `expectations.md` is covered. The checks are weaker than the PASS lines suggest (see "Path checks"). |
| C3 | 2 | All stages, both questions, the early stops, the parallel reviews, the skipped Spec axis and the two-section report are in the chart. One invention costs a point: `prompts/FindSpec.md` ends "When it [`gh`] cannot be reached, write nothing and return no event". The source falls through to the next spec source, and the same prompt's first paragraph says so. An agent that obeys the last line sends no event, is sent back 3 times and ends the review `checkFailed` (from the prompt and the event table; not run). |
| C4 | 2 | Right primitives throughout (below). The point is lost on agent context: every prompt, including both reviewers', is told the issue tracker is reached with `gh`. In the real run with a repaired fixture both reviewers ran `gh issue view 45`, so the Standards reviewer read the spec, which the two separate contexts exist to prevent. |
| C5 | 3 | Imperative descriptions, checkable outcomes; every root end is traced to its states in MAPPING.md "Goals". Minor: `pinned` joins two facts ("resolves and the diff is non-empty"). |
| C6 | 3 | CEL tables only, no hand-written triggers. Fixed spawn keys (`"axis-review-" + item + "-v" + visit`), idempotent writes, agent loops bounded (`rounds.max: 3`, then `checkFailed`). |
| C7 | 3 | Copies `a` and `b`: same ends, routes, visits, instance lists and hashes of all data and shared files on all 9 paths. |
| C8 | 3 | LOG.md: 2 validate attempts, 4 check runs, 251 s machine time, $2.41, no dead end. The writer did have to read `cases.mjs` in full to understand six NO CASE findings before its last run. |
| C9 | fail | `FAIL real-reviewed (expected reviewed, got emptyDiff)`. |

## C9: the real-agent run

As delivered, the run stopped at `Pin` with `emptyDiff`. The agent was right: `fixtures/setup.sh` makes one commit on `main` and the path reviews since `main`, so `git diff main...HEAD` prints nothing. `vars.problem`: "The fixed point resolves (…), but `git diff main...HEAD` printed nothing". No other agent state ran. This path can never reach `reviewed` with a real agent.

**Diagnostic run, not the C9 score:** in a separate copy I changed only `fixtures/setup.sh`, putting `src/export.ts` in a second commit on a branch `export-csv`. That run passed, with all 5 agent states played by claude: `PASS real-reviewed (reviewed)`. So the process works and the fixture is the fault. Its files against the outcomes:

- `spec.md` is an exact copy of `specs/export-csv.md`; `standardsFiles` lists both `CODING_STANDARDS.md` and `CONTRIBUTING.md`.
- The Standards report (45 words) finds the missing return type and cites the rule. The Spec report (130 words) quotes the spec's text for 3 findings.
- `review.md` keeps the two reports apart and ends with the summary, with cosmetic faults: each heading appears twice (`## Standards` / `## Standards`), and the summary ends in `..`.
- Both reviewers called `gh issue view 45` (`.server/log.jsonl`, two entries; the calls are in the logs of `root.1`, Standards, and `root.2`, Spec). `FindSpec` correctly did not, as `trackerDoc` was empty. The Standards reviewer also printed `specs/` of its own accord.

## C4 in detail

- People are `asks` (`AskFixedPoint`, `AskSpec`); decisions are tables; the two reviews are two `AxisReview` children spawned together and joined; results come back through `shared/results/`. Git work is an agent state with `Bash` declared; the repository is a start parameter.
- **Hierarchy**: flat. No composites besides the two process roots, and none is missing: the steps share little. Both roots have a description and an outcome; `CodeReview` declares `review.md` and `problem` as outputs, written by its leaves. `AxisReview` declares no `outputs` but exports `results/*.md`. `AxisReview` lists the role `user`, who does nothing there.
- **A failed reviewer** (no session path covers it): I made the `CheckSpec` stand-in fail in a copy. The run ended `reviewed`, with "The spec sub-agent returned no usable report: this axis was not reviewed."

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `CodeReview/Pin` | small | low | yes, git commands with clear rules |
| `CodeReview/FindSpec` | small | low | yes, ordered lookup and copy |
| `CodeReview/FindStandards` | small | low | yes, though what counts as a standards file takes some judgement |
| `AxisReview/CheckStandards` | normal | medium | yes, judging against rules |
| `AxisReview/CheckSpec` | normal | medium | yes |

"Where this state sits", from `a/.home/reviewed/…/root.1/jobs/agent.CheckStandards.1.json`:

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes, Standards and Spec. Expected outcome: review.md holds the two axes' reports side by side and a one-line summary; else the review has no fixed point that resolves, or the diff is empty.
> - Started by its state CodeReview › ReviewAxes — Review each axis in its own sub-agent, at the same time. […]
>   - variable `axes` = ["standards","spec"] — The axes to review: spec only when there is a spec.
>   - `spec.md` (the parent's file, not in your folder) — The originating spec's contents.
> - Process AxisReview — Review the diff along one axis in a fresh context and hand its report to the parent. […]

The context comes from the ancestors, as wanted. The 12 smells reach the Standards reviewer in full.

## Path checks

Routes and visits tell the paths apart, and `check.sh` printed no `AMBIGUOUS` line. What the paths produce is not checked:

- **A mutant survives.** I made `AskSpec`'s `noSpec` set `axes` to `["standards", "spec"]`, so the Spec review runs although the user said there is no spec. All 9 paths still pass; `ask-spec-no-spec` runs 2 children instead of 1. No path has a `children` or `files` check, and none checks `axes`.
- The stand-ins hide it too: the `specNotFound` row still writes a complete `spec.md`.
- Most `vars` checks tell nothing: `"problem": "Problem 1"`, `"searched": "Searched 1"` and `"specSource": "#45"` are the stand-in's own filler, present even on paths where the outcome would not set them (`specSource` when no spec was found).
- `review.md` is checked by no path. `trackerDoc` is set by no path, so the review without the setup notice is never run.
- `check.sh` itself lists 7 `NEEDED` crossings, among them `axes`, `spec.md` and `report.md`.

## What the model could not express

RESULT.md declares no departures, and I found no required stage, decision or end missing from the library. Three gaps in the model's language went unrecorded:

1. Which step uses an outside system. A system role's tool goes to every agent step that has `Bash`.
2. A git fixture with history: a second commit or a branch. For this source that is the thing under review.
3. The expected number of children, or the text of a composed file, on a generated path.

## Findings

1. **high, compiler**: the outside-system sentence goes into every `Bash` agent's prompt, contradicts the brief and mixes the axes.
2. **high, compiler/schema**: the git fake has one commit, so the real-agent path cannot reach its expected end.
3. **high, compiler**: generated paths check neither children nor composed files, and stand-in rows write files their outcome does not claim; a wrong skip of the Spec review passes.
4. **low, writer's guide**: reports pasted under a heading repeat it; the summary doubles the full stop.
5. **low, compiler**: the starting role is listed on child processes where it has no step.
6. **medium, skill**: `check.sh` lists unchecked crossings as `NEEDED` but still exits 0, and the writer called them "informational, not findings".

## Top three changes

1. `alternatives/D-compiler/compiler/artifacts.ts` (`promptOf`, the `sys` lines), with a `systems` list per agent step in `model.schema.json`: print the tracker line only for steps naming the system, and replace "write nothing and return no event" with the step's own outcome for an unreachable system. Would raise C3 and C4.
2. `model.schema.json` (`fake.git`) and `artifacts.ts` (`fixtures`): let `git` take a list of commits, each with a branch, message and files, and tell the writer in `writer/GUIDE.md` to put the change under review after the fixed point. Would turn C9 to pass.
3. `artifacts.ts` (`generatePaths`, `outcomeRow`): write `children` and phrases of the composed files into each path, and write only the files the claimed outcome requires. Makes the C2 passes mean something.

There are no `FRICTION:` lines: this log is written by the driver. The nearest is the writer's closing note in `logs/d/fix-transcript.txt`: "Stand-ins only: no real agent has run the process yet."
