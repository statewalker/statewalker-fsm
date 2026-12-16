# MAPPING — code-review skill → `CodeReview` process library

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill, SKILL.md).

Library: `CodeReview` (root), `StandardsReview` and `SpecReview` (children, spawned in parallel).

## Stages

| # | Source words (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "The issue tracker should have been provided to you." | parameter `tracker` (path to the tracker doc) | outside resource |
| 0b | "If not, tell the user to run `/setup-matt-pocock-skills`." | `Aggregate` writes a `Notice:` line at the top of `report.md` when `tracker` is not given | notice (output file) |
| 1 | "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | parameter `fixedPoint`; `Pin/RouteFixedPoint` | decision (data) |
| 2 | "If they didn't specify one, ask for it." | `Pin/AskFixedPoint` | a person's step (form) |
| 3 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `Pin/Resolve` (output `pin.diffCommand`, `pin.commits`) | agent work (git via Bash) |
| 4 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin/Resolve` → events `badRef`, `emptyDiff` | agent work + decision |
| 5 | "Look for the originating spec, in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec/SearchSpec` (the order is the prompt's order, not states) | agent work |
| 6 | "If nothing is found, ask the user where the spec is." | `FindSpec/AskSpec` | a person's step (form) |
| 6b | (the path the user gives must be read from the repository) | `FindSpec/LoadSpec` (engine) — serves "ask the user where the spec is" | agent work |
| 7 | "If they say there isn't one, the **Spec** sub-agent will skip and report \"no spec available\"." | `AskSpec` event `noSpec`; `Reviews` does not spawn `SpecReview`; `Aggregate` writes "no spec available" | decision |
| 8 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` | agent work |
| 9 | "the Standards axis always carries the **smell baseline**" + the two binding rules + the 12 smells | text of `StandardsReview/prompts/CheckStandards.md` (fixed, pasted in full) | prompt content (no state) |
| 10 | "Issue both sub-agent calls together … and aggregate the reports they return." / "Both axes run as **parallel sub-agents** … Start every sub-agent with a fresh context window." | `Reviews` (spawns `StandardsReview` key `standards`, `SpecReview` key `spec`; joins on `job:*`) | per-kind parallel group |
| 11 | Standards sub-agent prompt: diff command, commit list, standards files, baseline, brief "Report, per file/hunk … Under 400 words." | `StandardsReview/CheckStandards` | agent work (child) |
| 11b | (the child gives its result to the parent) | `StandardsReview/PublishStandards` (engine) — serves "aggregate the reports they return" | code |
| 12 | Spec sub-agent prompt: diff command, commit list, spec, brief "Report: (a) … (b) … (c) … Quote the spec line … Under 400 words." | `SpecReview/CheckSpec` | agent work (child) |
| 12b | (the child gives its result to the parent) | `SpecReview/PublishSpec` (engine) | code |
| 13 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Reviews` handler spawns only `standards`; `Aggregate` writes "no spec available" under `## Spec` | decision in code |
| 14 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` (writes `report.md`) | code |
| 15 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_" | `Aggregate` (from `count` and `worst` each child publishes) | code |
| — | "## Why two axes" | explanation, no work | out of scope |

## Ends

| End (root event) | When |
| --- | --- |
| `reported` | `report.md` written (with spec, or "no spec available") |
| `cancelled` | the person declines the fixed-point form or the spec form |
| `badRef` | `git rev-parse <fixed-point>` fails |
| `emptyDiff` | `git diff <fixed-point>...HEAD` is empty |
| `failed` | an agent state fails (e.g. the repository is not there / not a git repository) |
| `childFailed` | a review child fails (e.g. the spec has no readable text) |

## Loops

- **Ask for the spec until usable** (`AskSpec` → `LoadSpec` → `unreadable` → `AskSpec`): the path the person gives does not exist / is unreadable in the repo; the reason is shown in the next form. Ways out: a readable path (`specFound`), "there isn't one" (`noSpec`), decline (`cancelled`). A person drives it, so it is unbounded.

## Forms (each can be declined → `cancelled`)

- `AskFixedPoint` form `fixedPoint`.
- `AskSpec` form `spec`.

## Outside resources

| Resource | Parameter | Fake (`fixtures/`) |
| --- | --- | --- |
| the git repository under review | `repo` (absolute path) | git repos built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repos.json` |
| the issue tracker ("the tracker doc") | `tracker` (path of the tracker doc) | `fixtures/tracker/README.md` + `issues/<n>.md`, built from the same JSON |
| the fixed point | `fixedPoint` (optional) | a ref of the fake repo |
| "a path the user passed as an argument" | `specPath` (optional, relative to the repo) | a file of the fake repo |

Outside actions: none (the skill only reads the repo and the tracker; "present" = `report.md`).

## Goals

`CodeReview` outcome: "report.md holds the Standards and Spec reviews of the diff since the fixed point, side by side, with a one-line summary; or the run stopped on a bad ref, an empty diff or a cancel."

- The diff since the fixed point is pinned (resolves, non-empty), diff command + commit list captured → `Pin` (`RouteFixedPoint`, `AskFixedPoint`, `Resolve`).
- The spec is known, or known to be absent → `FindSpec` (`SearchSpec`, `AskSpec`, `LoadSpec`).
- The standards sources are listed → `FindStandards`.
- The Standards review exists → `Reviews` → `StandardsReview` (`CheckStandards`, `PublishStandards`).
- The Spec review exists or is skipped → `Reviews` → `SpecReview` (`CheckSpec`, `PublishSpec`).
- The two reviews are side by side, unmerged, with one-line summary (and the tracker notice when needed) → `Aggregate`.
- Bad ref / empty diff / cancel stop the run → `Resolve` events, `AskFixedPoint`/`AskSpec` declines.

`Pin` outcome: "The fixed point resolves and the diff is non-empty; pin holds the diff command and the commit list." → `RouteFixedPoint` (given or not), `AskFixedPoint` (asked when missing), `Resolve` (resolves, captures).

`FindSpec` outcome: "spec.md holds the spec and spec names its source, or spec says there is none." → `SearchSpec` (sources 1–3), `AskSpec` (source 4: ask), `LoadSpec` (reads the path given).

`StandardsReview` outcome: "shared reviews/standards.md holds the Standards review and reviews/standards.json its count and worst finding." → `CheckStandards` (writes the review), `PublishStandards` (shares it). Same for `SpecReview`.
