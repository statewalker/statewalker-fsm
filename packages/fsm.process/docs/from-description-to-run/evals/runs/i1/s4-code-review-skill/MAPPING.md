# MAPPING — source `code-review` SKILL.md → FSM process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children spawned in parallel).

## Stages

| # | Source words (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Two-axis review of the diff between `HEAD` and a fixed point the user supplies" | `CodeReview` (root) | composite |
| 1 | "Whatever the user said is the fixed point (a commit SHA, branch name, tag, …)" ; "a path the user passed as an argument" | `CodeReview/PinFixedPoint/Intake` | person's step (form `request`: fixedPoint, specPath, trackerDoc) + decision (point given or not) |
| 2 | "If they didn't specify one, ask for it." | `CodeReview/PinFixedPoint/AskFixedPoint` | person's step (form `fixedPoint`) |
| 3 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." ; "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `CodeReview/PinFixedPoint/CaptureDiff` | agent work (runs git; outputs diff, commits, resolved, diffEmpty) |
| 4 | "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `CodeReview/PinFixedPoint/CheckDiff` | decision (code) → `badRef` / `emptyDiff` / `diffReady` |
| 5 | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/IdentifySources/CheckTracker` | decision (code) — records a notice for the user, continues |
| 6 | "Look for the originating spec, in this order: 1. Issue references in the commit messages … 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` …" | `CodeReview/IdentifySources/FindSpec` | agent work |
| 7 | (result of 6: found or not) | `CodeReview/IdentifySources/CheckSpec` | decision (code) → `specFound` / `specNotFound` |
| 8 | "If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip and report \"no spec available\"." | `CodeReview/IdentifySources/AskSpec` | person's step (form `specLocation`) → `specLocated` (loop to FindSpec) / `specMissing` |
| 9 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `CodeReview/IdentifySources/FindStandards` | agent work |
| 10 | "the Standards axis always carries the **smell baseline** below" (12 smells, "The repo overrides", "Always a judgement call") | constant in `StandardsReview` prompt (`prompts/ReviewStandards.md`) | data, not a stage |
| 11 | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." ; "Start every sub-agent with a fresh context window." | `CodeReview/RunReviews` | parallel group (spawns `StandardsReview` and, when a spec exists, `SpecReview`) |
| 12 | "**Standards sub-agent prompt** … Report, per file/hunk … Under 400 words." | `StandardsReview/ReviewStandards` | agent work (child process) |
| 13 | (the report returned to the parent) | `StandardsReview/PublishStandards` | code (writes shared `reviews/standards.md`) |
| 14 | "**Spec sub-agent prompt** … Report: (a) … (b) … (c) … Quote the spec line for each finding. Under 400 words." | `SpecReview/ReviewSpec` | agent work (child process) |
| 15 | (the report returned to the parent) | `SpecReview/PublishSpec` | code (writes shared `reviews/spec.md`) |
| 16 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `CodeReview/RunReviews` (spawns only `StandardsReview`) + `CodeReview/Aggregate/Assemble` (writes "no spec available") | decision inside handler + code |
| 17 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `CodeReview/Aggregate/Assemble` | code |
| 18 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any)." | `CodeReview/Aggregate/Summarize` | agent work |

"Why two axes" is rationale only: no work, no state.

## Ends

| End | Event that leaves the root | Source |
| --- | --- | --- |
| Review reported with both axes | `reported` | §5 Aggregate |
| Review reported, Spec axis skipped ("no spec available") | `reported` | §2.4 + §4 "If the spec is missing…" |
| Fixed point does not resolve | `badRef` | §1 "A bad ref … should fail here" |
| Diff is empty | `emptyDiff` | §1 "… or empty diff should fail here" |

## Loops

| Loop | Transition | Exit |
| --- | --- | --- |
| User gives a spec location after nothing was found → search again | `AskSpec --specLocated--> FindSpec` | the user answers "there isn't one" (`specMissing`), or the spec is found (`specFound`) |

## Paths (one answers file each)

| Path | Expected end |
| --- | --- |
| `paths/with-spec.json` — fixed point given, spec found from commit issue refs | `reported` |
| `paths/ask-point-no-spec.json` — fixed point asked, no spec, user says there is none | `reported` (spec skipped) |
| `paths/spec-loop.json` — spec not found, user gives a path, found on second search | `reported` |
| `paths/bad-ref.json` | `badRef` |
| `paths/empty-diff.json` | `emptyDiff` |

## Goal check (step 3)

### CodeReview (root)
Outcome: "report.md holds the Standards and Spec reports under their own headings and a one-line summary per axis, or the review stopped because the fixed point does not resolve or the diff is empty."
| Fact | Produced by |
| --- | --- |
| the review stopped on a bad ref / empty diff | `PinFixedPoint` (exits `badRef`, `emptyDiff`) |
| the Standards report exists | `RunReviews` (via `StandardsReview`) |
| the Spec report exists, or "no spec available" | `IdentifySources` (spec or `specSkipped`) + `RunReviews` (via `SpecReview`) |
| report.md holds both under their own headings | `Aggregate/Assemble` |
| one-line summary per axis | `Aggregate/Summarize` |
| Child | Serves |
| `PinFixedPoint` | the stop facts, and the diff every report is about |
| `IdentifySources` | the inputs of both reports (spec, standards sources) and the "no spec" fact |
| `RunReviews` | both reports |
| `Aggregate` | report.md and the summary |

### PinFixedPoint
Outcome: "The fixed point resolves, the diff command and the commit list are captured and the diff is non-empty; or the review stopped on a bad ref or an empty diff."
| Fact | Producer |
| --- | --- |
| the fixed point is known | `Intake` (from the request) or `AskFixedPoint` |
| it resolves; diffCommand and commits captured | `CaptureDiff` |
| diff non-empty, or stopped with reason | `CheckDiff` |
Every child serves one fact above.

### IdentifySources
Outcome: "The spec is known (or known to be missing) and the list of standards sources is set."
| Fact | Producer |
| --- | --- |
| spec known | `FindSpec` (+ `CheckSpec` deciding) |
| spec known to be missing | `AskSpec` (`specMissing`) |
| standards sources set | `FindStandards` |
| Child | Serves |
| `CheckTracker` | **Fix applied:** at first it served nothing in this outcome. The tracker is what `FindSpec` uses for issue refs (source §2.1), and the notice it records goes to the final report. Kept, and its `notices` output is an input of `Aggregate/Assemble` (rule 4: data agrees). |
| `FindSpec`, `CheckSpec`, `AskSpec`, `FindStandards` | as above |

### Aggregate
Outcome: "report.md holds ## Standards and ## Spec verbatim and a one-line summary per axis."
| Fact | Producer |
| --- | --- |
| ## Standards, ## Spec verbatim | `Assemble` |
| one-line summary | `Summarize` |

### Child processes
- `StandardsReview`: outcome "shared reviews/standards.md holds the report" ← `ReviewStandards` (writes the report) + `PublishStandards` (copies it to shared).
- `SpecReview`: same with `ReviewSpec` + `PublishSpec`.
