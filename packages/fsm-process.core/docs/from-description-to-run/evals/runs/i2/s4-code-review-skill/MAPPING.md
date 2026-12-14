# MAPPING — code-review skill → CodeReview process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, siblings).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/CheckTracker` | decision from data (parameter `tracker`) |
| 2 | "Whatever the user said is the fixed point … If they didn't specify one, ask for it." | `Pin` (composite) → `RouteFixedPoint` | decision from data (parameter `fixedPoint`) |
| 3 | "If they didn't specify one, ask for it." | `Pin/AskFixedPoint` | a person's step (questions form; declining = cancel) |
| 4 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … note the list of commits via `git log <fixed-point>..HEAD --oneline`." / "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin/Verify` | agent work (Bash on `repo`): outputs `diffCommand`, `commitList`, `pinStatus` |
| 5 | "Look for the originating spec, in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` …" | `FindSpec` (composite) → `SearchSpec` | agent work (Bash, Read on `repo`; `tracker`, `specPath` parameters) |
| 6 | "4. If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip and report 'no spec available'." | `FindSpec/AskSpec` | a person's step (questions form with `decision` enum `path` / `none`; declining = cancel) |
| 7 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` | agent work (Bash, Read on `repo`) |
| 8 | "the Standards axis always carries the **smell baseline** … The repo overrides … Always a judgement call …" (12 smells) | `StandardsReview/StandardsCheck` prompt | text carried into the Standards agent's prompt (pasted in full, as the source asks) |
| 9 | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." / "Start every sub-agent with a fresh context window." | `CodeReview/Review` | parallel group: spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`); each child's agent runs in its own empty folder = fresh context |
| 10 | "**Standards sub-agent prompt** should include: … The brief: 'Report, per file/hunk … Under 400 words.'" | `StandardsReview/StandardsCheck` | agent work (Bash, Read on `repo`): `review.md`, `findingCount`, `worst` |
| 11 | "**Spec sub-agent prompt** should include: … The brief: 'Report: (a) … (b) … (c) … Quote the spec line for each finding. Under 400 words.'" | `SpecReview/SpecCheck` | agent work (Bash, Read on `repo`; fetches `specSource`): `review.md`, `findingCount`, `worst` |
| 12 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `CodeReview/Review` handler (no `spec` child spawned) + `Aggregate` ("no spec available") | optional branch: a child not spawned |
| 13 | (engine) serves "aggregate the reports they return" (rule 4: a child gives its parent only how it ended) | `StandardsReview/PublishStandards`, `SpecReview/PublishSpec` | code: copy the report and its counts to shared data `reviews/<axis>.md`, `reviews/<axis>.json` |
| 14 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" / "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ … Don't pick a single winner across axes" | `CodeReview/Aggregate` | code: writes `report.md`, `summary` |
| 15 | "Why two axes" section | — | explanation only, no work (no row needed; it justifies 9 and 14) |

## Ends (root `CodeReview`)

| End event | When |
| --- | --- |
| `reported` | `report.md` written (with Spec, or with "no spec available") |
| `setupNeeded` | no issue tracker given: the process tells the user to run `/setup-matt-pocock-skills` (`notice`) |
| `badRef` | the fixed point does not resolve |
| `emptyDiff` | the diff against the merge-base is empty |
| `cancelled` | the user declines the fixed-point form or the spec form |
| `failed` | an agent step of the root (`Verify`, `FindStandards`) could not do its work |
| `reviewFailed` / `childFailed` | a review sub-agent failed (its child process failed) |

`SearchSpec` `failed` is not an end: it falls through to asking the user (common sense: a failed search is "nothing found").

## Loops

None. The source has no send-back or retry. (No loop-repeat path is needed.)

## Outside resources

| Resource | Becomes |
| --- | --- |
| the repository under review | parameter `repo` (a path); agent states use `Bash`/`Read` on it |
| the fixed point | parameter `fixedPoint` (optional; asked when empty) |
| the issue tracker ("the tracker doc") | parameter `tracker` (path to the tracker doc, or empty) |
| a spec path "the user passed as an argument" | parameter `specPath` (optional) |
| the sub-agents | child processes, each with an agent state (fresh empty folder) |
| the final report shown to the user | output file `report.md` + variable `summary` of the root |

## Goals per composite

### `CodeReview` — outcome: "A two-axis report (Standards, Spec) of the diff since the fixed point is written, or the review stopped for a named reason."
- "the diff since the fixed point" ← `Pin` (`diffCommand`, `commitList`)
- "Spec" axis input ← `FindSpec` (`specSource` or none)
- "Standards" axis input ← `FindStandards` (`standardsSources`)
- the two reports ← `Review` (children `StandardsReview`, `SpecReview`)
- "a report is written" ← `Aggregate` (`report.md`, `summary`)
- "stopped for a named reason" ← `CheckTracker` (`setupNeeded`), `Pin` (`badRef`, `emptyDiff`, `cancelled`), `FindSpec` (`cancelled`), `Review` (`reviewFailed`/`childFailed`)
- Children served: `CheckTracker` → stop reason; `Pin` → diff; `FindSpec` → spec; `FindStandards` → standards; `Review` → reports; `Aggregate` → report. All matched.

### `Pin` — outcome: "The fixed point resolves and the diff is non-empty (diffCommand, commitList set), or the review stops on a bad ref, an empty diff or a cancel."
- "the fixed point is known" ← `RouteFixedPoint` (given) or `AskFixedPoint` (asked)
- "resolves, non-empty, diffCommand, commitList" ← `Verify`
- "stops on bad ref / empty diff" ← `Verify`; "cancel" ← `AskFixedPoint`
- All three children matched.

### `FindSpec` — outcome: "The spec source is known, or the user said there is none."
- "spec source known" ← `SearchSpec` (found) or `AskSpec` (given)
- "user said there is none" ← `AskSpec`
- Both children matched.

### `StandardsReview` — outcome: "The Standards report is in the shared data."
- the report ← `StandardsCheck`; "in the shared data" ← `PublishStandards`. Matched.

### `SpecReview` — outcome: "The Spec report is in the shared data."
- the report ← `SpecCheck`; "in the shared data" ← `PublishSpec`. Matched.
