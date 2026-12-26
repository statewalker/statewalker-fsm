# MAPPING: code-review skill → CodeReview, StandardsReview, SpecReview

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill). Its one agent is the role `reviewer`; its two sub-agents are the roles `standardsReviewer` and `specReviewer` (the source names them as separate actors, each "with a fresh context window"); "the user" is the role `user`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/Tracker` | a decision from data on the start parameter `trackerDoc` (people.md, notice: a setup asked first ends on `unconfigured`, `todo` saying what to run) |
| "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | start parameter `fixedPoint`; `FixedPoint` | a decision from data: `given`, `missing` |
| "If they didn't specify one, ask for it." | `AskFixedPoint` | a person's step, re-asked until not blank |
| "Capture the diff command once: `git diff <fixed-point>...HEAD`" , "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`", "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `Pin` | agent work (`reviewer`, Bash on `repo`), checked, bounded; one state's checklist |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `Pin` events `badRef`, `emptyDiff` → `Unpinned` | (engine) a pass-through to one end `unpinned`, `status` naming the cause |
| "Look for the originating spec, in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` | agent work (`reviewer`), an ordered search; `specSource` names the alternative found (`issue`, `argument`, `file`) |
| "4. If nothing is found, ask the user where the spec is." | `AskSpec` | a person's step; a path goes back to `FindSpec` as `userSpecPath` (`specSource` `answer`) |
| "If they say there isn't one, the **Spec** sub-agent will skip and report \"no spec available\"." | `AskSpec` event `noSpec` (`specStatus`) | the Spec child is not spawned; `Aggregate` writes "No spec available" |
| "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` | agent work (`reviewer`), checked through the evidence `checked`, bounded |
| "the Standards axis always carries the **smell baseline** below" (the twelve smells, "The repo overrides", "Always a judgement call") | `StandardsReview/prompts/Review.md` (pasted in full) | carried by the prompt; "judgement call" checked by the `Review` trigger (a `possible <Smell>` line must be `- judgement:`, its smell one of the twelve) |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." "Both axes run as **parallel sub-agents** so they don't pollute each other's context" "Start every sub-agent with a fresh context window." | `Reviews` (spawns), children `StandardsReview` and `SpecReview` | parallel children, a join on `job:*`; a child is a fresh instance seeing only its parameters |
| Standards prompt: "The full diff command and commit list." "The list of standards-source files … plus the smell baseline … pasted in full" | `Reviews` handler → `StandardsReview` parameters `diffCommand`, `commits`, `standardsFiles`; baseline in `Review.md` | carried by spawn parameters and the prompt |
| Standards brief: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls … Skip anything tooling enforces. Under 400 words." | `StandardsReview/Review` | agent work (`standardsReviewer`), checked, bounded; the format `- hard:` / `- judgement:` fixed by the prompt; "under 400 words" and "skip anything tooling enforces" stay in the prompt (soft rules, chart.md) |
| Spec prompt: "The diff command and commit list." "The path or fetched contents of the spec." | `Reviews` handler → `SpecReview` parameters `diffCommand`, `commits`, `spec` (the text of `spec.md`) | carried by spawn parameters |
| Spec brief: "Report: (a) requirements … missing or partial; (b) behaviour … that wasn't asked for (scope creep); (c) … the implementation looks wrong. Quote the spec line for each finding. Under 400 words." | `SpecReview/Review` | agent work (`specReviewer`), checked (each quote must be in the spec), bounded; tags `missing`, `unasked`, `wrong` |
| (engine) a child's result to the parent | `StandardsReview/Publish`, `SpecReview/Publish` | code: shared `reports/<axis>.md` and `reports/<axis>.json` (count, worst) |
| (engine) a child whose check failed three times must fail its parent | `StandardsReview/GiveUp`, `SpecReview/GiveUp` | code, returns `failed` |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` | code (a handler writes `review.md` verbatim) |
| "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Aggregate` (counts), each child's `Review` (`worst`) | the count is code; the worst within an axis is picked by that axis' reviewer (moved: the source has the aggregating agent pick it; the sub-agent judging the axis knows it best, and the aggregate stays code that cannot rerank) |
| "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Reviews` (no `spec` key in `pending`), `Aggregate` ("No spec available") | code |

## Sentences moved or left out

| source | where | why |
| --- | --- | --- |
| "Review the changes since a fixed point … Use when the user wants to review a branch, a PR …" (front matter) | out of scope | when to call the skill, not a step |
| "## Why two axes" (whole section) | out of scope | the reason for the split, carried by the two children and an unmerged `Aggregate`; no step |
| "in the foreground" | out of scope | the source's runtime (how its tool spawns sub-agents); the parent leaf `Reviews` waits for both |
| "fetched via the workflow in the tracker doc" | `FindSpec` prompt reads `trackerDoc` | the tracker doc is a linked document I lack: start parameter `trackerDoc`, fake `fixtures/docs/tracker.md` |
| "Before going further" | order: `Pin` before `FindSpec` | the source's order |
| "Like any standard here, skip anything tooling already enforces." | `StandardsReview/prompts/Review.md` | a soft rule no trigger can judge |
| "Under 400 words." (both briefs) | the two `Review.md` prompts | soft rule (chart.md: stays in the prompt) |
| "verbatim or lightly cleaned" | `Aggregate` copies verbatim | the stricter reading of both |

## Required contents

| item | carried by |
| --- | --- |
| Standards prompt: diff command, commit list | `Reviews` → `StandardsReview` parameters `diffCommand`, `commits` → `Review` inputs |
| Standards prompt: standards-source files | `FindStandards` `standardsFiles` → parameter `standardsFiles` |
| Standards prompt: smell baseline in full | `StandardsReview/prompts/Review.md` (pasted verbatim) |
| Standards prompt: the brief | `StandardsReview/prompts/Review.md` (verbatim, plus the line format) |
| Spec prompt: diff command, commit list | parameters `diffCommand`, `commits` |
| Spec prompt: the spec's contents | `FindSpec` `spec.md` → `Reviews` reads it → parameter `spec` |
| Spec prompt: the brief | `SpecReview/prompts/Review.md` |
| Final report: `## Standards`, `## Spec`, one-line summary (findings per axis, worst within each) | `Aggregate` handler, from shared `reports/*.md`, `reports/*.json` |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker doc | `Tracker` `unconfigured` → end `unconfigured`, `todo` "Run /setup-matt-pocock-skills …"; path `unconfigured`, its `vars` |
| fixed point not given | `FixedPoint` `missing` → `AskFixedPoint`; path `ask-fixed-point`, its `route` and `visits` |
| a fixed point of spaces | `AskFixedPoint` `unusable` back to `AskFixedPoint` (loop, unbounded: the user may decline); path `ask-fixed-point` (twice, then usable) |
| the user declines the fixed-point form | `decline` → `Unpinned`, `status` `declined` → end `unpinned` (the source's non-success end: nothing reviewed); path `fixed-point-declined`, its `vars` |
| "confirm the fixed point resolves" otherwise | `Pin` `badRef` → `Unpinned` → `unpinned`, `status` `badRef`; path `bad-ref`, its `vars` |
| "and the diff is non-empty" otherwise | `Pin` `emptyDiff` → `unpinned`, `status` `emptyDiff`; path `empty-diff`, its `vars` |
| the pin breaks its format (no 40-hex base, no commits, a diff command not three-dot) | `Pin` `revise` back (loop, bounded, the shared check helper `bounded`); `checkFailed` on the third → end `checkFailed` |
| the repository is missing | `Pin` `failed` → end `failed`; path `repo-missing` |
| spec alternative 1, an issue in the commit messages | `FindSpec` `found`, `specSource` `issue`; path `main`, its `vars`; with the real agent, path `real-main`, its `files` `fixtures/.server/log.jsonl` (the tracker was called) |
| spec alternative 2, the path passed | `specSource` `argument`; path `spec-argument`, its `vars` |
| spec alternative 3, a file under docs/, specs/, .scratch/ | `specSource` `file`; path `spec-file`, its `vars` |
| "If nothing is found" | `FindSpec` `notFound` → `AskSpec` |
| the user gives a path | `AskSpec` `pathGiven` → `FindSpec` (`userSpecPath`); not found there → `notFound` back to `AskSpec`, the reason naming the path (loop through a person); path `spec-answer` (the same missing path twice, then a good one), its `visits` and `forms` |
| "If they say there isn't one" | `AskSpec` `noSpec` → `FindStandards`, `specStatus` "no spec available"; path `no-spec`, its `files` `review.md` and `children` |
| the user answers neither | `AskSpec` `unusable` back to `AskSpec` with a note (asked until given); path `no-spec` (twice, then none) |
| the user declines the spec form | `decline` → `FindStandards` without a spec (people.md: a form asking for something the work can do without), `specStatus` "no spec available", `status` `declined`; path `spec-declined`, its `vars` |
| the spec search's result breaks its format | `FindSpec` `revise` (loop, bounded, shared helper `bounded`); `checkFailed` → end `checkFailed` |
| "it must be on the list" otherwise | `FindStandards` `revise` back with the missing file named (loop, bounded); path `spec-file` (once wrong, `visits` 2); its bound: path `standards-bound` (`visits` 3), shared by `Pin` and `FindSpec` (one check helper) |
| `FindSpec`, `FindStandards` fail | `failed` → end `failed` (nothing honest makes them fail after `Pin` read the repository: no path) |
| the Standards report breaks its format (a smell marked hard, an unknown smell, a hard line citing no standards file, a worst not in the report) | `StandardsReview/Review` `revise` (loop, bounded); path `spec-file` (`root.1/Review` twice); `checkFailed` → `GiveUp` → `failed` → parent `childFailed`; path `standards-review-bound` |
| the Spec report misquotes the spec or breaks its format | `SpecReview/Review` `revise` (loop, bounded); path `spec-argument` (`root.2/Review` twice); `checkFailed` → `GiveUp` → `childFailed`; path `spec-review-bound` |
| a sub-agent fails | `Reviews` `childFailed` → end `childFailed` (the source keeps no partial report) |
| success | `Aggregate` `reported` → end `reported`; path `main`, its `files` `review.md` |

Ends: `reported` (requires `review.md` with both headings and the summary line on every route in: `main`, `spec-argument`, `spec-file`, `spec-answer`, `no-spec`, `spec-declined`, `ask-fixed-point`), `unconfigured` (`todo`), `unpinned` (`status`), `checkFailed`, `failed`, `childFailed`.

Outside resources: the repository under review (start parameter `repo`, fakes `fixtures/repos/<case>` built by `setup.sh` from `processes/CodeReview/scripted/world.json`, read only: no origin); the issue tracker (start parameter `trackerDoc`, fake `fixtures/docs/tracker.md` and the CLI `fixtures/bin/tracker`, its issues and log under `fixtures/.server/`); the spec files (inside the fake repositories).

## Cast

| role | states | sends |
| --- | --- | --- |
| user | `AskFixedPoint`, `AskSpec` | `answered`, `unusable` (spaces), `decline`, `pathGiven`, `noSpec` |
| reviewer | `Pin`, `FindSpec`, `FindStandards`, `Reviews`, `Aggregate` | `badRef`, `emptyDiff` (`Pin`), `notFound` (`FindSpec`) |
| standardsReviewer | `StandardsReview/Review` | (its report, judged by the check) |
| specReviewer | `SpecReview/Review` | (its report, judged by the check) |
| (check, decision) | `Tracker`, `FixedPoint`, `Pin`, `FindSpec`, `FindStandards`, `Review`, `Unpinned`, `AskSpec` (`unusable`) | `configured`, `unconfigured`, `given`, `missing`, `pinned`, `found`, `listed`, `reviewed`, `revise`, `checkFailed`, `unpinned` |
| (handler, join) | `Reviews`, `Aggregate`, `Publish`, `GiveUp` | `joined`, `reported`, `published`, `failed` (`GiveUp`, engine) |

`unusable` on both forms is the check's reading of the user's answer (sent by the trigger, `(check)`); the user's own answers are `answered`, `pathGiven`, `noSpec`, `decline`.

## Goals

- `CodeReview`'s outcome "review.md holds ## Standards …, ## Spec … and a last line …": `Aggregate` (the file), from `StandardsReview` (`Review`, `Publish`: the Standards report, its count and worst) and `SpecReview` (the Spec report), spawned by `Reviews`; their inputs from `Pin` (`diffCommand`, `commits`), `FindSpec`/`AskSpec` (the spec or "no spec available"), `FindStandards` (`standardsFiles`).
- "or the issue tracker was not set up (todo …)": `Tracker`.
- "or the fixed point was not pinned (status …)": `Pin` (`badRef`, `emptyDiff`), `AskFixedPoint` (`declined`), `Unpinned` (the end).
- "a check failed three times, an agent failed, or a sub-agent failed": the triggers of `Pin`, `FindSpec`, `FindStandards` (`checkFailed`), the engine (`failed`), `Reviews` (`childFailed`).
- `StandardsReview`'s outcome: `Review` (findings.md, worst), `Publish` (shared), `GiveUp` (the failure).
- `SpecReview`'s outcome: `Review`, `Publish`, `GiveUp`.
- Actions the source assigns: "ask for it" (the fixed point): `AskFixedPoint`, user; "confirm the fixed point resolves": `Pin`, reviewer; "ask the user where the spec is": `AskSpec`, user; "Spawn both sub-agents in parallel": `Reviews`, reviewer; "Present the two reports": `Aggregate`, reviewer; "tell the user to run `/setup-matt-pocock-skills`": `Tracker` (`todo`), reviewer.
