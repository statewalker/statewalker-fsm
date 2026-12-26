# MAPPING: code-review skill → CodeReview

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill). Processes: `CodeReview` (root), children `StandardsReview`, `SpecReview` (one per axis, run at once).

Parameters of `CodeReview`: `repo` (the repository under review, an outside resource), `fixedPoint` (what the user said, optional), `specPath` ("a path the user passed as an argument", optional), `trackerDoc` (the tracker doc "provided to you", optional).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you." | `CodeReview/Tracker` | a decision from data (`given`, `missing`) on `trackerDoc` |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/AskTracker` | a person's step: the notice as the form's message, asking for the tracker doc (`provided`); a decline goes on without the tracker (`trackerSkipped`): only the issue alternative of step 2 uses it |
| "### 1. Pin the fixed point" | `Pin` | composite: one goal (a resolved base and a non-empty diff) |
| "Whatever the user said is the fixed point" | `Pin/FixedPoint` | a decision from data (`given`, `missing`) on `fixedPoint` |
| "If they didn't specify one, ask for it." | `Pin/AskFixedPoint` | a person's step, asked until given (`answered`, `unusable`, `cancelled`) |
| "Capture the diff command once: `git diff <fixed-point>...HEAD` … Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." + "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `Pin/Resolve` | agent work (git in `repo`), checked, bounded; its checklist: rev-parse, the commit list, the changed files; `pinned`, `badRef`, `emptyDiff`, `revise`, `checkFailed` |
| "### 2. Identify the spec source" | `Spec` | composite: one goal (spec.md, or no spec) |
| "Look for the originating spec, in this order: 1. Issue references … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `Spec/FindSpec` | agent work, checked, bounded; the order is its prompt's order; `specFound`, `notFound`, `revise`, `checkFailed` |
| "4. If nothing is found, ask the user where the spec is." | `Spec/AskSpec` | a person's step: a path (`specGiven`, back to `FindSpec`, which reads `specAnswer`), or "there isn't one" (`noSpec`); a blank path is `unusable` |
| "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." | `Spec/NoSpec` | pass-through (`specSkipped`), `specStatus` `none` (or `declined`) read by `Reviews` and `Aggregate` |
| "### 3. Identify the standards sources … Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `CodeReview/FindStandards` | agent work, checked by evidence it returns (`mandatoryFound`), bounded; `standardsListed`, `revise`, `checkFailed` |
| "On top of whatever the repo documents, the Standards axis always carries the **smell baseline** below" (the 12 smells, the two rules) | `StandardsReview/Review` prompt | pasted in full in `processes/StandardsReview/prompts/Review.md` (fixed text: no state) |
| "### 4. Spawn both sub-agents in parallel … Issue both sub-agent calls together … aggregate the reports they return." | `CodeReview/Reviews` | parallel group: spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`, only with a spec), joins on `job:*`; `reviewed`, `childFailed` |
| "Start every sub-agent with a fresh context window." | `StandardsReview`, `SpecReview` | each a child process: its agent starts in an empty folder with only its parameters |
| "**Standards sub-agent prompt** should include: …" | `StandardsReview/Review` | agent work, checked, bounded (`written`, `revise`, `checkFailed`) |
| "**Spec sub-agent prompt** should include: …" | `SpecReview/Review` | agent work, checked, bounded (`written`, `revise`, `checkFailed`) |
| (engine) the child's result to the parent | `StandardsReview/Publish`, `SpecReview/Publish` | code: report and counts to shared `reviews/<axis>.md`, `reviews/<axis>.json` (`published`) |
| (engine) a child's check failing a third time must fail its parent | `StandardsReview/CheckFailed`, `SpecReview/CheckFailed` | code returning `failed` at once |
| "### 5. Aggregate … Present the two reports under `## Standards` and `## Spec` headings, verbatim … End with a one-line summary" | `CodeReview/Aggregate` | code: writes `review.md` (`reported`) |

## Sentences moved or left out

| source | where | why |
| --- | --- | --- |
| "Two-axis review of the diff between `HEAD` and a fixed point the user supplies" (intro, both bullets) | root description/outcome | summary of the whole |
| "Both axes run as parallel sub-agents so they don't pollute each other's context" | `Reviews` (two children) | the reason for the children |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `Resolve` events `badRef`, `emptyDiff` → ends of the root, before `Reviews` | the order: the check sits in `Pin` |
| "The full diff command and commit list." / "The diff command and commit list." | `Reviews` handler → child parameters `diffCommand`, `commits` | what carries it to the writer |
| "The list of standards-source files you found in step 3" | `FindStandards` → `standardsFiles` → child parameter | carrier |
| "**plus the smell baseline from step 3** pasted in full (the sub-agent has no other access to it)" | `StandardsReview/prompts/Review.md` | carrier: the prompt holds it |
| "The path or fetched contents of the spec." | `FindSpec` writes `spec.md`; `Reviews` passes its text as `specText` (and `specFrom`) | carrier (a parent's file as a parameter holding its text) |
| The Standards brief, (a) and (b), hard vs judgement, "Skip anything tooling enforces" | `StandardsReview/prompts/Review.md`; tags `[hard]`, `[judgement]` and the prefix `possible <Smell>` checked by the trigger | items of a required-contents list |
| "Under 400 words." (both briefs) | prompts only | a soft rule (chart.md: stays in the prompt) |
| The Spec brief (a), (b), (c), "Quote the spec line for each finding." | `SpecReview/prompts/Review.md`; tags `[missing]`, `[partial]`, `[creep]`, `[wrong]` and a quoted line checked by the trigger | items of a required-contents list |
| "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Reviews` spawns only `standards`; `Aggregate` writes "No spec available" under `## Spec` | its route |
| "verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` pastes each report as written; the children's reports hold no `#`/`##` heading (their checks) | the reports are pasted under `##` |
| "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | children return `findingCount`, `worst` (checked: count matches the finding lines); `Aggregate` writes one `Summary:` line per both axes | each item, with its carrier |
| "Each smell reads *what it is* → *how to fix*; match it against the diff" | `StandardsReview/prompts/Review.md` | the reviewer's work |
| "## Why two axes" (whole section) | out of scope | rationale; no work, decision or wait |
| "Use when the user wants to review a branch, a PR, …" (frontmatter) | out of scope | when the skill triggers, before the run |
| "in the foreground" ("Issue both sub-agent calls together, in the foreground") | out of scope | the source's runtime (how its tool blocks); the join waits for both |

## Two sentences deciding one case differently

| sentences | order chosen |
| --- | --- |
| "the Standards axis always carries the smell baseline" vs "**The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell." | The repo's rule wins (the more specific, and the source says so). The fakes `issue` and `specfile` endorse index.js re-export modules; the diff adds one: no `possible Middle Man` there, while `plain` (no such rule) gets it. Prompt `StandardsReview/Review.md`, stand-in table, paths `issue` (`!Middle Man`) and `argument` (`Middle Man`). |
| "Issue references in the commit messages … 1." before "A path the user passed as an argument. 2." | The source's order holds (no conflict, but a passed path is outranked by an issue). Path `issue` has no `specPath`; `argument` has no issue reference. |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| tracker doc missing | `Tracker:missing` → `AskTracker` (the notice); `provided` → `Pin`; decline `trackerSkipped` → `Pin` without the tracker (`trackerStatus: "skipped"`) |
| no fixed point given | `FixedPoint:missing` → `AskFixedPoint` |
| a blank fixed point | `AskFixedPoint` `unusable` back to itself (loop, asked until given; the user may decline) |
| the user declines to give a fixed point | `cancelled` end (no source end hands on; nothing outside changed) |
| "confirm the fixed point resolves" — otherwise | `Resolve` `badRef` end |
| "and the diff is non-empty" — otherwise | `Resolve` `emptyDiff` end |
| Resolve's record breaks its form (sha not 40 hex, no changed files on `ok`, an unknown status) | `revise` back to `Resolve`; `checkFailed` on the third (loop, bounded) |
| "Look for the originating spec, in this order" — done when one is found: spec.md non-empty and `specSource` ∈ issue, argument, file, answer | `FindSpec` `specFound` exit |
| FindSpec's record breaks its form (empty spec.md, unknown source) | `revise`; `checkFailed` on the third (loop, bounded) |
| "If nothing is found, ask the user where the spec is" | `FindSpec:notFound` → `AskSpec`; a path → `specGiven` → `FindSpec` (loop, person-driven: until found or "none") |
| a blank path | `AskSpec` `unusable` back to itself (loop, asked until given) |
| "If they say there isn't one" | `AskSpec` `noSpec` → `NoSpec` → `specSkipped` |
| the user declines the spec form | `specDeclined` → `NoSpec` (people.md: a form asking for something the work can do without goes on without it, `specStatus: "declined"`) |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list" — done when every name in `mandatoryFound` is in `standardsFiles` | `FindStandards` `standardsListed`; otherwise `revise`, `checkFailed` on the third (loop, bounded) |
| a reviewer's report breaks its form (a finding without its tag, a baseline smell tagged `[hard]`, a spec finding without a quoted line, a `#`/`##` heading, a count not matching) | child `Review` `revise`; `checkFailed` on the third → `CheckFailed` → `failed` → parent `childFailed` (loop, bounded) |
| "If the spec is missing, skip the Spec sub-agent" | `Reviews` spawns `standards` only (`pending: ["standards"]`) |
| a review child fails | `Reviews:childFailed` → root end |
| an agent fails (repository missing, required output unwritten, past its `agent.timeout`) | `failed` in each agent state's parent, then the root end |
| success | `reported`: review.md with `## Standards`, `## Spec` and the `Summary:` line, on every route in (spec found or skipped) |

Ends of `CodeReview`: `reported`, `badRef`, `emptyDiff`, `cancelled`, `checkFailed`, `failed`, `childFailed`. Ends of each child: `published`, `failed`.

Outside resources: the repository `repo` (read with git by `Resolve`, `FindSpec`, `FindStandards`, both `Review`s; never written); the tracker (`trackerDoc`, read by `FindSpec`); a spec at a path (`specPath`, `specAnswer`, inside `repo`). Fakes: `fixtures/repos/{issue,plain,specfile,legacy}`, `fixtures/tracker/` (README.md + issues built by `setup.sh`).

## Cast

| role | states | sends |
| --- | --- | --- |
| user (the person who asked for the review) | `AskTracker`, `AskFixedPoint`, `AskSpec` | `provided`, `trackerSkipped`, `answered`, `unusable` (the trigger reading the user's blank answer, `(assumed)` the user's), `cancelled`, `specGiven`, `noSpec`, `specDeclined` |
| reviewer (the agent running the skill) | `Resolve`, `FindSpec`, `FindStandards`, `Reviews`, `Aggregate` | `pinned`, `badRef`, `emptyDiff` (its record, passed by the check), `specFound`, `notFound`, `standardsListed`, `reviewed` (the join), `reported` (the handler), `failed` |
| standards reviewer (sub-agent) | `StandardsReview/Review`, `Publish`, `CheckFailed` | `written`, `published` (the handler), `failed` |
| spec reviewer (sub-agent) | `SpecReview/Review`, `Publish`, `CheckFailed` | `written`, `published` (the handler), `failed` |
| (check, decision) | `Tracker`, `FixedPoint`, `NoSpec`, checks of every agent state | `given`, `missing`, `specSkipped`, `revise`, `checkFailed`, `childFailed` (engine) |

## Goals

- `CodeReview`'s outcome "review.md holds the Standards report under `## Standards`": `FindStandards` (the sources), `StandardsReview` (`Review` writes, `Publish` shares), `Aggregate` (the file).
- "and the Spec report, or "No spec available", under `## Spec`": `Spec` (`FindSpec`, `AskSpec`, `NoSpec`), `SpecReview` (`Review`, `Publish`), `Reviews` (spawns it only with a spec), `Aggregate`.
- "ending with one `Summary:` line: findings per axis and each axis's worst": each `Review` (`findingCount`, `worst`), `Aggregate`.
- "of the diff `git diff <fixed point>...HEAD`": `Pin` (`FixedPoint`, `AskFixedPoint`, `Resolve`); its other ends `badRef`, `emptyDiff`, `cancelled`: `Resolve`, `AskFixedPoint`.
- The tracker given or the user told to run `/setup-matt-pocock-skills`: `Tracker`, `AskTracker`.
- `Pin`'s outcome: `FixedPoint`, `AskFixedPoint`, `Resolve`. `Spec`'s outcome: `FindSpec`, `AskSpec`, `NoSpec`.
- Actions the source assigns: "ask for it" (the user: `AskFixedPoint`), "ask the user where the spec is" (`AskSpec`), "tell the user to run" (`AskTracker`'s message), "Spawn both sub-agents" (reviewer: `Reviews`), "Present the two reports" (reviewer: `Aggregate`, review.md is what the user is told).
