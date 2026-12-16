# MAPPING: code-review skill → `CodeReview` process library

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill, SKILL.md).
Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, spawned together).

## Stages

| # | Source words (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "Review the changes since a fixed point … Use when the user … asks to 'review since X'" | `CodeReview` (root) | process | Start parameters: `repo` (the repository the skill runs in: an outside resource), `fixedPoint` (what the user said), `specPath` ("a path the user passed as an argument"), `tracker` (the tracker doc), `request` (the user's words, read when matching a spec to "the feature"). |
| 1 | "The issue tracker should have been provided to you." | `HasTracker` | decision (data) | `given` / `missing` on the `tracker` parameter. Placed after `PinPoint` (the check that fails without asking anyone) and right before `FindSpec`, the only step that needs it (patterns.md, setup check). |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker` | person's step (form) | Notice in the form's message; the answer is the tracker doc path. Decline: on without the tracker (`trackerAnswer: "declined"`): the tracker feeds only one of the four spec places (patterns.md, notice). |
| 3 | "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | `HasFixedPoint` | decision (data) | `given` / `missing` on the `fixedPoint` parameter. |
| 4 | "If they didn't specify one, ask for it." | `AskFixedPoint` | person's step (form) | Decline: no fixed point, nothing to review: new end `cancelled` (the source has no non-success end that fits; patterns.md, Declines). |
| 5 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `PinPoint` | agent work (Bash on `repo`) | Outputs `pinStatus`, `baseSha`, `diffCommand`, `commitLog`. Code cannot run git (code.md), so an agent does. |
| 6 | "Before going further, confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty." | `PinPoint` checklist + its trigger | agent work + check | Trigger: `pinStatus` from {ok, badRef, emptyDiff}; `ok` needs a 40-hex `baseSha`, a `diffCommand` naming the fixed point with `...HEAD`, and a non-empty `commitLog` (evidence of a non-empty diff: `diffFiles`). |
| 7 | "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | ends `badRef`, `emptyDiff` | ends | Two root ends, each the fact found. The run stops before any review. |
| 8 | "Look for the originating spec, in this order:" | `FindSpec` | agent work (ordered search) | One agent, checklist in that order; outputs `specSource` (issue/path/file/none), `specRef`, file `spec.md`. |
| 8.1 | "Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched via the workflow in the tracker doc." | `FindSpec` item 1 | agent | Reads `tracker` doc and follows it. Skipped when no tracker was given. |
| 8.2 | "A path the user passed as an argument." | `FindSpec` item 2 | agent | `specPath` start parameter. |
| 8.3 | "A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` item 3 | agent | Branch from `git -C repo rev-parse --abbrev-ref HEAD`; "feature" from `request`. |
| 8.4 | "If nothing is found, ask the user where the spec is." | `AskSpec` | person's step (form), loop | `decision`: `path` (with `path`) or `none`. A path goes back to `FindSpec` as `specHint` (one more place to look; patterns.md, "An answer that feeds an earlier step"). Not found there either → `AskSpec` again with the reason: **loop** (asked until given; person-driven, unbounded). `path` with an empty path → `unclear`, asked again (loop). |
| 8.5 | "If they say there isn't one, the **Spec** sub-agent will skip and report 'no spec available'." | `AskSpec` → `noSpec` | person's step | `specAnswer: "none"`; the Spec child is not spawned and the aggregate's `## Spec` reads "no spec available". Decline of `AskSpec`: the same, `specAnswer: "declined"` (a form asking for something the work can do without). |
| 9 | "Search the repo for every file that documents how code should be written." | `FindStandards` | agent work | Output `standardsFiles` (list of repo paths). |
| 9.1 | "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` trigger | check (done when) | Evidence: `requiredPresent` (which of the two exist at the repo root). Each present one must be in `standardsFiles`, else sent back with `Check: …` (**loop**, no person: bounded, `checkFailed` on the third failed check, via `state:visit`). |
| 10 | "On top of whatever the repo documents, the Standards axis always carries the **smell baseline** below … Fowler code smells … 12 smells" | `prompts/ReviewStandards.md` | prompt text | The baseline is pasted in full in the Standards reviewer's prompt ("the sub-agent has no other access to it"). |
| 10.1 | "**The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell." | `prompts/ReviewStandards.md` | prompt rule | Not checkable from the report alone: prompt only, untested (RESULT.md). |
| 10.2 | "**Always a judgement call.** Each smell is a labelled heuristic ('possible Feature Envy'), never a hard violation." | `ReviewStandards` trigger | check | Report format fixed by prompt: `- hard: …` / `- judgement: possible <Smell>: …`. A `hard:` line naming a baseline smell is sent back (**loop**, bounded, `checkFailed` → `StandardsFailed` → `failed` → parent `childFailed`). |
| 10.3 | "Like any standard here, skip anything tooling already enforces." | prompt rule | prompt | Untested (RESULT.md). |
| 11 | "Both axes run as **parallel sub-agents** so they don't pollute each other's context … Start every sub-agent with a fresh context window." / "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `Review` (root leaf) spawning `StandardsReview` and `SpecReview` | parallel group (fan-out / join) | Two child processes, keys `standards`, `spec`; the join watches `job:*`. Each child's agent state is a fresh agent ("fresh context window" holds by construction). "in the foreground" is the source runtime's (`out of scope`: the engine's join waits). |
| 12 | "**Standards sub-agent prompt** should include: the full diff command and commit list; the list of standards-source files …; plus the smell baseline …; the brief: 'Report, per file/hunk …'" | `StandardsReview/ReviewStandards` | agent work | Parameters `repo`, `diffCommand`, `commitLog`, `standardsFiles`. Output `standards.md` (findings) and `worst`. "Under 400 words": soft rule, prompt only. |
| 13 | "**Spec sub-agent prompt** should include: the diff command and commit list; the path or fetched contents of the spec; the brief: 'Report: (a) missing or partial; (b) scope creep; (c) implemented but wrong. Quote the spec line for each finding. Under 400 words.'" | `SpecReview/ReviewSpec` | agent work | Parameters `repo`, `diffCommand`, `commitLog`, `spec` (the text of `spec.md`). Output `spec-review.md` and `worst`. Check: each finding has a category from the list and quotes a line of the spec (the quote must occur in the spec) (**loop**, bounded). Scope-creep findings have no spec line: they quote `(not in spec)` (ambiguity, RESULT.md). |
| 14 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Review` handler | code | Spawns only `standards` when `specSource` is `none`; `Aggregate` writes "no spec available". |
| 15 | "the sub-agents return reports" (each child's result to the parent) | `PublishStandards`, `PublishSpec` (engine) | code | A child gives its parent only how it ended (rule 4): reports go through shared data `reports/standards.md`, `reports/spec.md` + `reports/<axis>.json` (`worst`). |
| 16 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` | code | Copies the reports verbatim into `review.md` (the skill's final message to the user → an output file). |
| 17 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Aggregate` | code | `Summary: Standards: N findings (worst: …); Spec: M findings (worst: …)`. Counts are the finding lines (`- ` lines) of each report; worst from each child's `worst`. |
| 18 | "## Why two axes" section | — | context | Rationale for the separation; no work. Out of scope (no step). |

## Every "done when", "otherwise", end, loop, person, resource

- Done when "the fixed point resolves and the diff is non-empty": `PinPoint` trigger (`pinStatus: ok`, 40-hex `baseSha`, non-empty `commitLog`, `diffFiles`).
- Done when "CODING_STANDARDS.md or CONTRIBUTING.md exists → on the list": `FindStandards` trigger (per file kind: each of the two checked separately).
- Done when "baseline smells are judgement calls": `ReviewStandards` trigger.
- Done when "Quote the spec line for each finding": `ReviewSpec` trigger.
- Otherwise / if not:
  - "If they didn't specify one, ask for it" → `HasFixedPoint:missing` → `AskFixedPoint`.
  - "A bad ref or empty diff should fail here" → ends `badRef`, `emptyDiff`.
  - "If not [tracker], tell the user…" → `HasTracker:missing` → `AskTracker`.
  - "If nothing is found, ask the user" → `FindSpec:notFound` → `AskSpec`.
  - "If they say there isn't one" → `AskSpec:noSpec` → spec skipped.
  - "If the spec is missing, skip the Spec sub-agent" → `Review` spawns standards only.
- Ends (root): `reported` (review.md with `## Standards`, `## Spec`, `Summary:` line; on the no-spec route `## Spec` says "no spec available"), `cancelled` (fixed point declined: nothing written), `badRef`, `emptyDiff` (nothing reviewed, no children), `checkFailed` (standards sources check failed 3 times: no children), `failed` / `timedOut` (an agent failed or timed out: engine), `childFailed` (a reviewer child failed: no review.md).
- Loops: `AskSpec ⇄ FindSpec` (person-driven, unbounded); `AskSpec` unclear (person); `FindStandards` check (bounded 3); `ReviewStandards` check (bounded 3, in child); `ReviewSpec` check (bounded 3, in child).
- People: "the user" → role `user` on every form (`AskFixedPoint`, `AskTracker`, `AskSpec`).
- Outside resources: the git repository (`repo`, fake: `fixtures/repos/<case>` built by `fixtures/setup.sh`); the issue tracker and its doc (`tracker`, fake: `fixtures/tracker/TRACKER.md` + `issues/<n>.md`); a spec passed by path (`specPath`, fake: `fixtures/specs/*.md`); `/setup-matt-pocock-skills` (named in a notice only).
- `(engine)` rows: `HasFixedPoint`, `HasTracker` (routers serving "if they didn't specify one" / "if not"); `PublishStandards`, `PublishSpec` (children's results to shared data, serving "aggregate the reports they return"); `StandardsFailed`, `SpecFailed` (a child's `checkFailed`/`timedOut` failing its parent, rule 5); `Review` join (serving "aggregate the reports they return").
- Agent-skill mapping: "ask the user" → forms; "tell the user to run …" → notice in `AskTracker`'s message; "report"/"present" → output file `review.md`.

## Goals

Root outcome: "review.md holds the Standards report under `## Standards`, the Spec report (or 'no spec available') under `## Spec`, and a summary line with the finding count and worst issue of each axis; or the run ended on a bad ref, an empty diff, a declined fixed point, or a failed check."

- Standards report under `## Standards` ← `StandardsReview` (child via `Review`), copied by `Aggregate`.
- Spec report under `## Spec` ← `SpecReview` (child via `Review`), or "no spec available" ← `AskSpec:noSpec`/`declined` + `Aggregate`.
- Summary line (count + worst per axis) ← `Aggregate` from children's `reports/<axis>.json`.
- The fixed point resolved and diff non-empty (precondition of every review) ← `PinPoint`; else `badRef`/`emptyDiff`.
- The diff command and commit list given to both reviewers ← `PinPoint`.
- The spec found in the source's order ← `FindSpec` (+ `HasTracker`/`AskTracker`, `AskSpec`).
- Standards sources listed (CODING_STANDARDS.md / CONTRIBUTING.md included when present) ← `FindStandards`.
- Children outcomes: `StandardsReview`: "reports/standards.md lists each finding as `hard:` with a cited standard or `judgement: possible <Smell>`, or says `No findings.`" ← `ReviewStandards` + `PublishStandards`. `SpecReview`: "reports/spec.md lists each finding with a category and a quoted spec line" ← `ReviewSpec` + `PublishSpec`.
