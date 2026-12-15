# MAPPING — code-review skill → CodeReview process library

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill). Library: `processes/CodeReview` (root),
`processes/StandardsReview` and `processes/SpecReview` (the two sub-agents, one child process each, so each starts
with a fresh context window).

## Rows

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/Tracker` | a person's step: start parameter `tracker`; when missing a form asks for it, its message carries the notice; decline → end `notConfigured` (patterns.md, notice that a later step needs) |
| 2 | "Whatever the user said is the fixed point (…). If they didn't specify one, ask for it." | `CodeReview/FixedPoint` | a person's step: start parameter `fixedPoint`; when missing a form asks; decline → end `cancelled` |
| 3 | "Capture the diff command once: `git diff <fixed-point>...HEAD` (…). Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `CodeReview/Pin` | agent work (Bash on `repo`): outputs `diffCommand`, `commits` |
| 4 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `CodeReview/Pin` (output `pinStatus`) | agent work + decision in its trigger: ends `badRef`, `emptyDiff` |
| 5 | "Look for the originating spec, in this order: 1. Issue references in the commit messages (…), fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `CodeReview/FindSpec` | agent work (Bash, Read on `repo` and `tracker`); the order is the prompt's order, not states. Input `specPath` = row 5.2 (start parameter) |
| 6 | "4. If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` → `FindSpec` | a person's step + loop: the answer (a path) goes back to `FindSpec` (`specHint`); a path that is not there sends `notFound` again → AskSpec (asked until given) |
| 7 | "If they say there isn't one, the **Spec** sub-agent will skip and report \"no spec available\"." | `CodeReview/AskSpec` event `noSpec`; `RunReviews` does not spawn `SpecReview`; `Aggregate` writes "no spec available" | decision (form choice) |
| 8 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `CodeReview/FindStandards` → variable `standardsSources` | agent work (Bash, Read on `repo`) |
| 9 | "the Standards axis always carries the **smell baseline** below (…) The repo overrides. (…) Always a judgement call. (…) skip anything tooling already enforces." + the 12 smells | `StandardsReview/StandardsCheck` prompt (the baseline pasted in full) | agent work's checklist |
| 10 | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." / "Runs both reviews in parallel sub-agents" / "Start every sub-agent with a fresh context window." | `CodeReview/RunReviews` spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`) | parallel group (different steps at the same time) + join |
| 11 | "Standards sub-agent prompt should include: the full diff command and commit list" | `StandardsReview` parameters `diffCommand`, `commits` | data to the child |
| 12 | "the list of standards-source files you found in step 3" | `StandardsReview` parameter `standardsSources` | data to the child |
| 13 | "plus the smell baseline from step 3 pasted in full" | `StandardsReview/prompts/StandardsCheck.md` | prompt text |
| 14 | "Report, per file/hunk (…) (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell (…) Distinguish hard violations from judgement calls (…) Under 400 words." | `StandardsReview/StandardsCheck` → `report.md`, `findings`, `worst` | agent work |
| 15 | "Spec sub-agent prompt should include: The diff command and commit list. The path or fetched contents of the spec." | `SpecReview` parameters `diffCommand`, `commits`, `spec` | data to the child |
| 16 | "Report: (a) requirements (…) missing or partial; (b) behaviour (…) not asked for (scope creep); (c) (…) implementation looks wrong. Quote the spec line for each finding. Under 400 words." | `SpecReview/SpecCheck` → `report.md`, `findings`, `worst` | agent work |
| 17 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `RunReviews` handler (spawns `spec` only when `spec` is set) + `Aggregate` | decision in code |
| 18 | (engine) "aggregate the reports they return" — a child gives its parent only how it ended | `StandardsReview/StandardsPublish`, `SpecReview/SpecPublish` → shared `reports/standards.md`, `reports/spec.md` (+ `.json` with count and worst) | code (engine) |
| 19 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `CodeReview/Aggregate` → `review.md` | code |
| 20 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `CodeReview/Aggregate` → last line of `review.md` and variable `summary`; the per-axis count and worst come from each child (`findings`, `worst`) | code |
| 21 | "## Why two axes" (explanation) | — | out of scope (rationale; enforced by rows 10, 19, 20 and the prompts keeping each axis out of the other) |
| 22 | (engine) "Both axes run as parallel sub-agents so they don't pollute each other's context" | two child processes; each prompt says what belongs to the other axis and stays out | (engine) |
| 23 | (engine) the Spec sub-agent needs a spec to read: the spec's text is fetched once by `FindSpec` and passed as a parameter | `FindSpec` output `spec` = `{ source, text }` | (engine) |

"Tell the user" = the report: output file `review.md` of the root.

## Ends

| End (root event) | When |
| --- | --- |
| `reported` | `review.md` written (both axes, or Standards + "no spec available") |
| `notConfigured` | no tracker given and the person declined to give one (source: "If not, tell the user to run /setup-matt-pocock-skills") |
| `cancelled` | the person declined the fixed-point form or the spec form (source names no end for it) |
| `badRef` | the fixed point does not resolve |
| `emptyDiff` | the diff against the fixed point is empty |
| `failed` | an agent state (`Pin`, `FindSpec`, `FindStandards`) failed, or `FindSpec` timed out |
| `childFailed` | a review sub-agent failed |

## Loops

- `FindSpec` → `notFound` → `AskSpec` → `given` → `FindSpec` (a person's path is checked in the repo; one that is not there asks again). Driven by a person: unbounded; way out: `noSpec` or decline.
- `AskSpec` → `unusable` → `AskSpec` (answered "path" but left the path empty).

## People

- The user (the one who runs the review): `Tracker` form, `FixedPoint` form, `AskSpec` form. No other person is named.

## Outside resources

- The git repository under review → start parameter `repo` (path to a git work tree, HEAD = the branch being reviewed). Fake: `fixtures/repo`, built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repo.json`.
- The issue tracker ("the tracker doc") → start parameter `tracker` (a description of where issues live and how to fetch them). Fake: a local folder `fixtures/tracker/issues/<n>.md`, built by the same `setup.sh`.
- The standards files and spec files → inside the repository.
- The skill `/setup-matt-pocock-skills` → named in the `Tracker` form's message only (not run).

## Goals

Root `CodeReview` outcome: "review.md holds the Standards report and the Spec report (or 'no spec available') under their own headings, and a one-line summary per axis; or the run ended at the step that could not go on."

- The diff and commit list are pinned against a fixed point that resolves → `FixedPoint`, `Pin`.
- The tracker is known (needed to fetch issue references) → `Tracker`.
- The spec is found, or the user said there is none → `FindSpec`, `AskSpec`.
- The standards sources are listed, CODING_STANDARDS.md / CONTRIBUTING.md included → `FindStandards`.
- A Standards report (documented violations + baseline smells, hard vs judgement) → `RunReviews` → `StandardsReview`.
- A Spec report (missing, scope creep, wrong; spec line quoted) → `RunReviews` → `SpecReview`.
- review.md with `## Standards`, `## Spec`, unmerged, and the per-axis summary line → `Aggregate`.

Child `StandardsReview` outcome: "shared reports/standards.md holds the Standards report and reports/standards.json its count and worst finding."
- report.md written, with count and worst → `StandardsCheck`; published → `StandardsPublish`.

Child `SpecReview` outcome: the same for `reports/spec.md` → `SpecCheck`, `SpecPublish`.
