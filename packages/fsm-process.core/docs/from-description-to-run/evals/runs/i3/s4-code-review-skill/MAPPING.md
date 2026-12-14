# MAPPING: code-review skill → CodeReview process library

Source: `evals/scenarios/s4-code-review-skill/source.md` (a SKILL.md: two-axis review of a diff).

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, spawned at the same time).

## Stages

| # | Source words | State | Kind |
| --- | --- | --- | --- |
| 1 | "Review the changes since a fixed point (commit, branch, tag, or merge-base)" | `CodeReview` (root) | composite |
| 2 | "Pin the fixed point" | `CodeReview/Pin` | composite |
| 3 | "Whatever the user said is the fixed point" | `Pin/CheckFixedPoint` (the `fixedPoint` start parameter given or not) | decision (data) |
| 4 | "If they didn't specify one, ask for it." | `Pin/AskFixedPoint` (form `fixedPoint`; asked again while the answer is not a ref, e.g. contains spaces) | a person's step (loop) |
| 5 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … the list of commits via `git log <fixed-point>..HEAD --oneline`" | `Pin/ResolveDiff` (outputs `diffCommand`, `commits`, `diff.patch`) | agent work (Bash on `repo`) |
| 6 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin/ResolveDiff` → events `badRef`, `emptyDiff` (ends) | agent work + decision on its output |
| 7 | "Identify the spec source … in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `Sources/FindSpec` (inputs `commits`, `specPath`, `tracker`; outputs `spec.md`, `specSource`) | agent work (Bash/Read on `repo`; tracker CLI) |
| 8 | "If nothing is found, ask the user where the spec is." | `Sources/AskSpec` (form `spec`: decision `path` / `none`, text `path`) | a person's step |
| 9 | (reading the path the user gave) | `Sources/ReadSpec` (outputs `spec.md`, `readRound`); unreadable path → back to `AskSpec` with the reason | agent work (engine: the path is in the repo, code cannot read it) — serves stage 8 |
| 10 | "If they say there isn't one, the Spec sub-agent will skip and report 'no spec available'." | `AskSpec` → `none` → `FindStandards`; `Review` then spawns no `SpecReview` | decision (person) |
| 11 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `Sources/FindStandards` (output `standards`, `standards.md`) | agent work (Bash/Read on `repo`) |
| 12 | "the Standards axis always carries the smell baseline … The repo overrides … Always a judgement call" | `StandardsReview/CheckStandards` prompt (baseline pasted in full) | agent prompt content |
| 13 | "Spawn both sub-agents in parallel … in the foreground … Start every sub-agent with a fresh context window." | `CodeReview/Review` (spawns `StandardsReview` key `standards`, `SpecReview` key `spec`; join on `job:*`) | parallel group (different children) |
| 14 | "Standards sub-agent prompt should include: the full diff command and commit list; the list of standards-source files …, plus the smell baseline …; the brief …" | `StandardsReview/CheckStandards` (parameters `repo`, `diffCommand`, `commits`, `standards`) | agent work (Bash/Read on `repo`) |
| 15 | "Spec sub-agent prompt should include: the diff command and commit list; the path or fetched contents of the spec; the brief …" | `SpecReview/CheckSpec` (parameters `repo`, `diffCommand`, `commits`, `spec`) | agent work (Bash/Read on `repo`) |
| 16 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Review` handler spawns only `standards` when `spec.md` does not exist; `Aggregate` writes "no spec available" | decision (data) in a handler |
| 17 | (child results back to the parent) | `StandardsReview/PublishStandards`, `SpecReview/PublishSpec` (shared `reviews/<axis>.md`, `reviews/<axis>.json`) | code (engine) — serves stage 13 ("aggregate the reports they return") |
| 18 | "Present the two reports under `## Standards` and `## Spec` headings … Do not merge or rerank findings. End with a one-line summary: total findings per axis, and the worst issue within each axis" | `CodeReview/Aggregate` (output `report.md`, `summary`) | code |
| 19 | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | parameter `tracker`; when missing `FindSpec` skips issues and `Aggregate` puts the notice at the top of `report.md` | outside resource + notice |
| 20 | "## Why two axes" | (no state: rationale; kept as the reason the two children never see each other's output) | — |

Engine rows not named by the source: `Pin`, `Sources` (composites grouping one goal each), `ReadSpec` (stage 8), `PublishStandards`/`PublishSpec` (stage 17).

## Ends (root events)

| End | Where | Meaning |
| --- | --- | --- |
| `reported` (spec found) | `Aggregate` | report with both axes |
| `reported` (spec from the user) | `AskSpec` path → `ReadSpec` → … | report with both axes |
| `reported` (no spec) | `AskSpec` none → … | report with Standards and "no spec available" |
| `badRef` | `ResolveDiff` | the fixed point does not resolve |
| `emptyDiff` | `ResolveDiff` | the diff is empty |
| `cancelled` | `AskFixedPoint` declined, `AskSpec` declined | the user stopped (source silent: every form can be declined) |
| `failed` | `ResolveDiff`, `FindSpec`, `ReadSpec`, `FindStandards` agents fail (repository unreadable) | source silent; common sense: no review without the repo |
| `childFailed` | `Review` (a sub-agent failed) | source silent; the report would be partial, so the run fails rather than report one axis as if complete |

## Loops

| Loop | Transition | Bound |
| --- | --- | --- |
| Ask the fixed point until it is a ref | `AskFixedPoint` `unusable` → `AskFixedPoint` | person-driven, unbounded; decline ends it |
| Ask the spec path until it can be read | `ReadSpec` `unreadable` → `AskSpec` | person-driven, unbounded; `none` or decline ends it |
| Ask the spec path until one is given | `AskSpec` `unusable` → `AskSpec` | person-driven, unbounded; `none` or decline ends it |

## Outside resources

| Resource | How the process gets it |
| --- | --- |
| The git repository under review | start parameter `repo` (a path); agent states use `Bash` (git) and `Read` there |
| The fixed point | start parameter `fixedPoint`, else the form `fixedPoint` |
| A spec path "the user passed as an argument" | start parameter `specPath` (optional) |
| The issue tracker ("the tracker doc") | start parameter `tracker` (optional: the tracker doc's path or text); `FindSpec` fetches issues with the CLI it names (`Bash`) |
| Sub-agents with fresh context | child processes `StandardsReview`, `SpecReview`: each agent runs in its own empty folder |
| Presenting the report to the user | output file `report.md` and variable `summary` of the root |

## Goals

`CodeReview` outcome: "report.md holds the Standards and Spec reviews of the diff side by side with a one-line summary, or the run ended on why it could not."
- the diff is pinned to a resolving fixed point with a non-empty diff → `Pin` (`ResolveDiff`; `CheckFixedPoint`/`AskFixedPoint` provide the ref)
- the spec and the standards sources are known → `Sources`
- both axes are reviewed independently → `Review` (children `StandardsReview`, `SpecReview`)
- the reviews are side by side with a one-line summary → `Aggregate`

`Pin` outcome: "The fixed point resolves and its diff against HEAD is non-empty; diffCommand and commits are captured."
- a fixed point is known → `CheckFixedPoint` (given) or `AskFixedPoint` (asked)
- it resolves, the diff is non-empty, the command and commits are captured → `ResolveDiff`

`Sources` outcome: "spec.md holds the spec, or the user said there is none; standards lists the standards files."
- the spec is found by the source's order → `FindSpec`
- when not found, the user names it or says there is none → `AskSpec`
- the named spec is read → `ReadSpec`
- the standards files are listed → `FindStandards`

`StandardsReview` outcome: "The standards review of the diff is in the shared reviews/standards.md with its finding count and worst issue."
- the review is written → `CheckStandards`
- it is given back to the parent → `PublishStandards`

`SpecReview` outcome: "The spec review of the diff is in the shared reviews/spec.md with its finding count and worst issue."
- the review is written → `CheckSpec`
- it is given back to the parent → `PublishSpec`
