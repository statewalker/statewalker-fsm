# MAPPING — code-review skill → CodeReview process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (the two sub-agents, children spawned at once by `CodeReview/Review`).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "Whatever the user said is the fixed point … If they didn't specify one, ask for it." | `FixedPointGiven` (decision on start parameter `fixedPoint`), `AskFixedPoint` | decision, person's step (`user`) |
| 2 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." + "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin` | agent work (checklist: rev-parse, diff command, commit list, empty-diff test) |
| 3 | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `TrackerGiven` (decision on start parameter `tracker`), `AskTracker` (form whose message carries the notice) | decision, person's step (`user`) — notice pattern (patterns.md): the tracker feeds only option 1 of the spec search, so a decline goes on without it |
| 4 | "Look for the originating spec, in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` | agent work (ordered search: the order is the prompt's order) |
| 5 | "4. If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip and report 'no spec available'." | `AskSpec` | person's step (`user`); a path given goes back to `FindSpec` as one more place to look (patterns.md, an answer feeding an earlier step) |
| 6 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` | agent work |
| 7 | "the Standards axis always carries the **smell baseline** … The repo overrides … Always a judgement call … skip anything tooling already enforces" + the 12 smells | `StandardsReview/ReviewStandards` prompt (pasted in full) and its trigger (no smell tagged `[hard]`) | agent work (in the child) |
| 8 | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." + "Runs both reviews in parallel sub-agents … Start every sub-agent with a fresh context window." | `Review` (spawns `StandardsReview` key `standards`, `SpecReview` key `spec`; joins on `job:*`) | parallel group (two different children) |
| 9 | "**Standards sub-agent prompt** should include: the full diff command and commit list; the list of standards-source files … plus the smell baseline … The brief: 'Report, per file/hunk …'" | `StandardsReview` (`ReviewStandards` → `PublishStandards`) | agent work + code (copy to shared data) |
| 10 | "**Spec sub-agent prompt** should include: the diff command and commit list; the path or fetched contents of the spec; the brief: 'Report: (a) … (b) … (c) … Quote the spec line for each finding. Under 400 words.'" | `SpecReview` (`ReviewSpec` → `PublishSpec`) | agent work + code |
| 11 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Review` handler spawns `spec` only when a spec is available; `Aggregate` writes "no spec available" | code (optional branch: a child not spawned, the join expects only the keys spawned, held in `pending`) |
| 12 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" + "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Aggregate` | code (handler copies both reports verbatim; the per-axis count and worst issue come from each reviewer's own outputs `findingCount`, `worst`) |

### Sentences the chart moves or leaves out

- "Two-axis review of the diff between `HEAD` and a fixed point" / "Why two axes" (the two bullets, "Reporting them separately stops one axis from masking the other"): rationale, no step; it is why the two children never see each other's report and why `Aggregate` is code that copies, not an agent that merges.
- "Both axes run as **parallel sub-agents** so they don't pollute each other's context … Start every sub-agent with a fresh context window": each child is its own process instance with its own agent run: the engine gives every agent state a fresh folder and a fresh session. No state of its own.
- "Issue both sub-agent calls together, in the foreground": who starts helpers and how is the source's runtime (patterns.md, Out of scope): `out of scope` beyond "spawned at once by one leaf".
- "Capture the diff command once": `Pin` returns `diffCommand`; every later state reads that variable, nobody re-derives it.
- "(the sub-agent has no other access to it)": the smell baseline is pasted into `StandardsReview/prompts/ReviewStandards.md`; the child gets nothing else of the parent but its parameters.
- "fetched via the workflow in the tracker doc": the tracker doc is the start parameter `tracker` (a path to a document saying how to fetch an issue); local equivalent: `fixtures/docs/tracker.md` describing the fake `tracker` command in `fixtures/bin/`.
- "GitLab `!67`": an issue reference form the `FindSpec` prompt names; the fake has only `#n` references.
- "Under 400 words" (both briefs): soft rule, no consequence: stays in the prompts, not checked.
- "Skip anything tooling enforces": prompt only (reviewer judgement), not checked.
- "verbatim or lightly cleaned": `Aggregate` copies verbatim (the stricter reading).
- "Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to 'review since X'": the start request; the fixed point is the parameter `fixedPoint`, the repository under review the parameter `repo` (in the source the current working tree; an agent works in an empty folder, rule 3).

### Lists of required contents

- Standards sub-agent prompt contents → `StandardsReview` parameters: "the full diff command" → `diffCommand`; "commit list" → `commitList`; "the list of standards-source files" → `standardsFiles` (from `FindStandards`); "the smell baseline … pasted in full" → in the child's prompt; "the brief" → the prompt; also `repo` (the agent runs the diff command in it).
- Spec sub-agent prompt contents → `SpecReview` parameters: "the diff command and commit list" → `diffCommand`, `commitList`; "the path or fetched contents of the spec" → `spec` (the text of `spec.md` written by `FindSpec`), `specSource` (where it came from); `repo`.
- Standards report: "(a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell … name it and quote the hunk. Distinguish hard violations from judgement calls" → `standards.md`, one finding per line tagged `[hard]` or `[judgement]`, smells as `[judgement] possible <Smell>`; `findingCount`, `worst`.
- Spec report: "(a) missing or partial; (b) scope creep; (c) implemented but wrong … Quote the spec line for each finding" → `spec-review.md` with the three headings, one finding per line, each carrying a quoted spec line; `findingCount`, `worst`.
- Final report: "`## Standards` and `## Spec` headings" + "one-line summary: total findings per axis, and the worst issue within each axis" → `review.md` (`Aggregate`), `summaryLine` variable.

### "Done when" / checks

- Fixed point "resolves" and "the diff is non-empty" → `Pin` trigger: `pinStatus` `ok` needs a 40-hex `baseSha`, a non-empty `commitList` and a `diffCommand` naming the fixed point with three dots; `badRef` and `emptyDiff` are ends.
- Spec found → `FindSpec` trigger: `specKind` one of `issue`, `path`, `file`, `none`; anything but `none` needs a non-empty `spec.md` and a `specRef`; `issue` needs a tracker.
- "When CODING_STANDARDS.md or CONTRIBUTING.md exists, it must be on the list" → `FindStandards` trigger, from the evidence the agent returns (`requiredPresent`: where each of the two was found, `""` when absent): each present one must be in `standardsFiles`.
- "Each smell is a labelled heuristic ('possible Feature Envy'), never a hard violation" → `ReviewStandards` trigger: every finding line is tagged `[hard]` or `[judgement]`; no `[hard]` line names a baseline smell; `findingCount` equals the finding lines.
- "Quote the spec line for each finding" → `ReviewSpec` trigger: the three headings (a), (b), (c) exist; every finding line holds a quoted text; `findingCount` equals the finding lines.
- Final report → `Aggregate` writes `review.md` with `## Standards`, `## Spec` and the summary line; its trigger fires on the variable `aggregated`.

### "Otherwise" / "if not"

- "If they didn't specify one, ask for it." → `FixedPointGiven:missing` → `AskFixedPoint`.
- "A bad ref or empty diff should fail here" → `Pin:badRef` → end `badRef`; `Pin:emptyDiff` → end `emptyDiff`.
- "If not, tell the user to run `/setup-matt-pocock-skills`" → `TrackerGiven:missing` → `AskTracker` (message names the command); answer → `FindSpec` with the tracker; decline → `FindSpec` without it (`trackerStatus: "declined"`).
- "If nothing is found, ask the user" → `FindSpec:notFound` → `AskSpec`.
- "If they say there isn't one, the Spec sub-agent will skip" → `AskSpec:noSpec` → `FindStandards`, `specStatus: "none"`; `Review` spawns no `spec` child.
- "If the spec is missing, skip the Spec sub-agent and note this" → same branch; `Aggregate` writes "no spec available".
- Implied: the user gives a path → `AskSpec:pathGiven` → `FindSpec` with `specHint`.

### Ends

| End (root event) | Source | Required of it |
|---|---|---|
| `reported` | step 5 | `review.md` with `## Standards` (the standards report verbatim) and `## Spec` (the spec report verbatim, or "no spec available"), ending with the one-line summary |
| `badRef` | "A bad ref … should fail here" | `pinStatus: "badRef"`; no child spawned |
| `emptyDiff` | "… or empty diff should fail here" | `pinStatus: "emptyDiff"`; no child spawned |
| `cancelled` (engine-added, patterns.md "Declines") | — | the user declined to give a fixed point; nothing outside done |
| `checkFailed` (engine) | — | an agent's output failed its check three times (bounded loop) |
| `failed`, `timedOut`, `childFailed` (engine) | — | an agent crashed or hung; a sub-agent failed |

### Loops

- `AskSpec ↔ FindSpec`: the user names a path, the search does not find a spec there, the user is asked again (a person drives it: unbounded).
- `AskSpec:unusable → AskSpec`: asked until given (neither a path nor "there isn't one").
- `Pin:retry`, `FindSpec:retry`, `FindStandards:retry`, `ReviewStandards:retry`, `ReviewSpec:retry`: an agent's output failed its check, sent back with the reason; bounded: `checkFailed` on the third failed check (patterns.md, a loop with no person).

### People

- `user` (the person asking for the review): `AskFixedPoint`, `AskTracker`, `AskSpec`. Reads `review.md` after the end (out of run).

### Cast

Roles: `user` (asks for the review, answers the questions), `reviewer` (the skill's main agent: pins, searches, aggregates), `standardsReviewer` (the Standards sub-agent), `specReviewer` (the Spec sub-agent), `engine`.

| State | Participants | Event → initiator |
|---|---|---|
| FixedPointGiven | reviewer | given, missing → reviewer |
| AskFixedPoint | user | given, cancelled → user |
| Pin | reviewer | pinned, badRef, emptyDiff → reviewer; retry, checkFailed, failed, timedOut → engine |
| TrackerGiven | reviewer | given, missing → reviewer |
| AskTracker | user | given, declined → user |
| FindSpec | reviewer | found, notFound → reviewer; retry, checkFailed, failed, timedOut → engine |
| AskSpec | user | pathGiven, noSpec, declined → user; unusable → engine (the trigger) |
| FindStandards | reviewer | listed → reviewer; retry, checkFailed, failed, timedOut → engine |
| Review | reviewer, standardsReviewer, specReviewer | reviewed → engine (the join); checkFailed, childFailed → engine |
| Aggregate | reviewer | reported → reviewer |
| StandardsReview/ReviewStandards | standardsReviewer | reviewed → standardsReviewer; retry, checkFailed, failed, timedOut → engine |
| SpecReview/ReviewSpec | specReviewer | reviewed → specReviewer; retry, checkFailed, failed, timedOut → engine |
| Publish*, TimedOut* | engine | published, failed → engine |

### Outside resources

- The repository under review (git, with the commits since the fixed point): start parameter `repo`; fake `fixtures/repos/<case>` built by `fixtures/setup.sh`.
- The issue tracker and its tracker doc: start parameter `tracker` (path to the doc); fake `fixtures/docs/tracker.md` + `fixtures/bin/tracker` (reads `fixtures/tracker/issues/<n>.md`, logs calls to `fixtures/tracker/log.jsonl`).
- A spec path the user passes: start parameter `specPath`; fake `fixtures/docs/tidy-spec.md`.
- `/setup-matt-pocock-skills`: a skill of the source's world, only named in the `AskTracker` message (`out of run`).

### Engine rows

- `(engine)` `Review` join on `job:*` ("aggregate the reports they return"); `PublishStandards`/`PublishSpec` code states copying each report to shared data (rule 4: a child gives its parent only how it ended).
- `(engine)` `TimedOutStandards`/`TimedOutSpec`: a child agent's `timedOut` made a failure so the join never reads it as done.
- `(engine)` `cancelled` end for a declined `AskFixedPoint` (patterns.md, Declines: no non-success end of the source hands the work on).

## Goals

Root outcome: "review.md holds the Standards report under `## Standards` and the Spec report (or 'no spec available') under `## Spec`, each verbatim, and ends with a one-line summary giving each axis's finding count and worst issue; or the run ended on a bad fixed point, an empty diff, or a cancel, without a review."

- The fixed point is known → `FixedPointGiven` / `AskFixedPoint` (user).
- It resolves and the diff is non-empty; the diff command and commit list are captured → `Pin` (reviewer).
- The tracker doc is known or declined, the user told to run `/setup-matt-pocock-skills` → `TrackerGiven` / `AskTracker` (user).
- The spec is found in the source's order, or the user says there is none → `FindSpec` (reviewer), `AskSpec` (user).
- The standards sources are listed, CODING_STANDARDS.md / CONTRIBUTING.md included when present → `FindStandards` (reviewer).
- The Standards report, with the smell baseline as judgement calls → `StandardsReview` (standardsReviewer), started by `Review`.
- The Spec report, or skipped with no spec → `SpecReview` (specReviewer), spawned by `Review` only with a spec.
- Both side by side, verbatim, not merged; summary per axis → `Aggregate` (reviewer).

Actions the source assigns: "fetched via the workflow in the tracker doc" → `FindSpec` (reviewer); "tell the user to run" → `AskTracker` message (reviewer to user); "ask the user where the spec is" → `AskSpec`; "spawn both sub-agents" → `Review`; "aggregate" → `Aggregate`. None left to nobody.
