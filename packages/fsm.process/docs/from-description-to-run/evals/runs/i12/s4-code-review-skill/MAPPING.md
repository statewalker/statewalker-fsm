# MAPPING — code-review skill → `CodeReview` process library

Library: `CodeReview` (root), `StandardsReview` and `SpecReview` (children, one per axis).
Start parameters of `CodeReview`: `repo` (the repository: the source's working copy), `fixedPoint` (what the user said is the fixed point, optional),
`specPath` (a path the user passed as an argument, optional), `trackerDoc` (the issue-tracker doc "provided to you", optional).
The words the user starts with ("review since main") are given as these parameters: the caller knows them (agent-skill rule: `request` → here split into the arguments the skill reads).

## Stages

| # | Source (quoted) | State | Kind | Notes |
|---|---|---|---|---|
| 1 | "Whatever the user said is the fixed point … If they didn't specify one, ask for it." | `CheckFixedPoint` → `AskFixedPoint` | decision on `fixedPoint`, then a person's form | `given` → `Pin`; `missing` → `AskFixedPoint`. Form field `minLength: 1` (no unusable answer possible). Decline → new end `cancelled` (every later step needs the fixed point; the source's non-success ends `unresolved`/`emptyDiff` do not fit and hand nothing on: patterns, Declines). |
| 2 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `Pin` | agent work (`Bash` on `repo`) | outputs `diffCommand`, `commits`; read by both reviews and by `FindSpec`. |
| 3 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin` (same agent: one checklist) | agent work + trigger check | evidence `baseSha` ("" when it does not resolve) and `changedFiles` (count). Trigger: `unresolved` → end `unresolved`; `emptyDiff` → end `emptyDiff`; `pinned` only with a 40-hex sha and `changedFiles > 0`. A malformed sha → `failed` at once (no honest input; untested, RESULT.md). |
| 4 | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckTracker` → `AskTracker` | data decision on `trackerDoc`, then a form whose message carries the notice | patterns "A notice…": the tracker feeds only alternative 1 of the spec search, so a decline goes on without it (`skipped` → `FindSpec`). Placed right before `FindSpec` (first step needing it), after `Pin` (checks that fail without asking). Map of the source's runtime: the "tracker doc" is a document the skill links; here a start parameter with a short fake (`fixtures/docs/issue-tracker.md`). |
| 5 | "Look for the originating spec, in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` | agent work (`Bash`, `Read`, `Write`) — ordered search | the order is the prompt's checklist order. Output `spec.md` (the spec's text) and `specSource` (`issue #N`, `argument <path>`, `file <path>`, `user <path>`, or `none`). Trigger: `found` (kind ≠ none and spec.md non-empty) → `FindStandards`; `notFound` → `AskSpec` (reason names what was looked for). |
| 6 | "4. If nothing is found, ask the user where the spec is." | `AskSpec` | person's form (questions: `decision` enum `path`/`none`, `path` text) | `pathGiven` → back to `FindSpec` with `userSpecPath` as one more place to look (patterns: an answer that feeds an earlier step); a blank path → `unclear` back to `AskSpec` (asked until given, note in `specNote`). LOOP (person-driven, unbounded): `FindSpec` ⇄ `AskSpec` until found or "none". |
| 7 | "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." | `AskSpec` `noSpec` → `FindStandards` | decision in the form | `specStatus: "none"`; `Reviews` does not spawn `SpecReview`; `Aggregate` writes "No spec available". |
| 8 | (decline of `AskSpec`) | `AskSpec` `declined` → `FindStandards` | decline | goes on without the spec (`specStatus: "declined"`): the spec feeds only one of the two axes, the source's own outcome without it is "Spec skipped" (patterns, notice/decline rule). RESULT.md. |
| 9 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` | agent work + trigger check | outputs `standardsSources` (list), evidence `requiredPresent` (every CODING_STANDARDS.md / CONTRIBUTING.md found). Trigger: every `requiredPresent` path in the list → `listed`; else `incomplete` back to itself with the reason (LOOP, no person: bounded, 3 attempts by `state:visit`, `checkFailed` on the 3rd → root end `checkFailed`). |
| 10 | "the Standards axis always carries the **smell baseline** … The repo overrides … Always a judgement call … skip anything tooling already enforces … Each smell reads …" (12 smells) | `prompts/StandardsReview/Review.md` | prompt content | pasted in full into the Standards prompt ("the sub-agent has no other access to it"). |
| 11 | "Both axes run as **parallel sub-agents** … Start every sub-agent with a fresh context window." / "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `Reviews` | parallel group: spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`, only when a spec was found) | join on `job:*` over `pending`. A child instance is a fresh agent context. "in the foreground" is `out of scope` (the source's runtime: how its tool spawns). |
| 12 | Standards sub-agent prompt: "The full diff command and commit list. The list of standards-source files … plus the smell baseline … The brief: Report, per file/hunk … (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell … name it and quote the hunk. Distinguish hard violations from judgement calls … Skip anything tooling enforces. Under 400 words." | `StandardsReview/Review` | agent work (child) | parameters `repo`, `diffCommand`, `commits`, `standardsSources`. Output `report.md` with `### Hard violations` (each bullet cites `(standard: <file> — "<rule>")`) and `### Judgement calls` (each bullet starts `possible `), `findings` (bullet count), `worst`. Check (trigger): every hard bullet cites a file of `standardsSources`, every judgement bullet starts `possible `, `findings` = bullets. LOOP no person: 3 attempts, `checkFailed` → `GiveUp` (→ `failed` → parent `childFailed`). "Under 400 words" stays in the prompt (soft rule). |
| 13 | Spec sub-agent prompt: "The diff command and commit list. The path or fetched contents of the spec. The brief: Report: (a) requirements … missing or partial; (b) behaviour … not asked for (scope creep); (c) … implementation looks wrong. Quote the spec line for each finding. Under 400 words." | `SpecReview/Review` | agent work (child) | parameters `repo`, `diffCommand`, `commits`, `spec` (the text: a parent's file passed as a parameter), `specSource`. Output `report.md` with `### Missing or partial`, `### Not asked for`, `### Looks wrong`; each bullet ends `spec: "<quoted line>"`; `findings`, `worst`. Check: every quote occurs in the spec, `findings` = bullets. LOOP no person: bounded like 12. |
| 14 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Reviews` (spawns only `standards`), `Aggregate` | code | `specStatus` none/declined → only one key pending; `review.md` `## Spec` says "No spec available". |
| 15 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` | code (handler) | copies `shared:reports/standards.md` and `reports/spec.md` verbatim under the two headings: no agent, so no reranking possible. Output `review.md` ("tell the user" → output file). |
| 16 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ … Don't pick a single winner across axes" | `Aggregate` | code | `Summary: Standards: N findings (worst: …). Spec: M findings (worst: …).` from each child's `reports/<axis>.json` (`findings`, `worst`). Per-axis only by construction. |
| 17 | "## Why two axes" (whole section) | — | context | explains 15/16; no work. |
| 18 | `(engine)` children publish their results | `StandardsReview/Publish`, `SpecReview/Publish` | code | a child gives its parent only how it ended (rule 4): report + JSON to `shared:reports/<axis>.*`. Serves 15/16. |
| 19 | `(engine)` a child's failure | `GiveUp` (each child) | code | `checkFailed` and `timedOut` of `Review` → `GiveUp` returns `failed` → parent `childFailed` → root end `childFailed`. Serves 12/13 ("A bad … should fail", common sense: a review without one axis's report is not the two-axis review). |

## Sentences moved or left out

- "Start every sub-agent with a fresh context window." → each axis is its own child process; nothing else to do.
- "Issue both sub-agent calls together, in the foreground" → the two spawns happen in one handler (`Reviews`); "foreground" is the source's runtime: `out of scope`.
- "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." → moved to right before `FindSpec` (row 4), where the tracker is first used; the skill runs no setup itself.
- "fetched via the workflow in the tracker doc" → `FindSpec` reads the doc at `trackerDoc`; the fake doc says issues are files `issues/<n>.md` beside it.
- "Like any standard here, skip anything tooling already enforces." → in both the smell list and the Standards brief: Standards prompt only (not checkable).
- "verbatim or lightly cleaned" → verbatim (code copies).
- "(the sub-agent has no other access to it)" → the baseline is in the child's prompt; the child gets no parent files.
- `## Why two axes` → context only (row 17).

## Lists of required contents

| Required item | Carried by | Written by |
|---|---|---|
| Standards prompt: full diff command | `diffCommand` (param of StandardsReview) | `Pin` |
| Standards prompt: commit list | `commits` | `Pin` |
| Standards prompt: standards-source files | `standardsSources` | `FindStandards` |
| Standards prompt: smell baseline in full | `prompts/Review.md` of StandardsReview | the chart (fixed text) |
| Standards prompt: the brief | `prompts/Review.md` + outcome | the chart |
| Spec prompt: diff command, commit list | `diffCommand`, `commits` | `Pin` |
| Spec prompt: path or fetched contents of the spec | `spec` (text), `specSource` | `FindSpec` (`spec.md`, `specSource`) |
| Final report: `## Standards`, `## Spec` | `review.md` | `Aggregate` |
| Final report: note that Spec was skipped | `review.md` `## Spec` section | `Aggregate` (from `specStatus`) |
| Final report: total findings per axis | `reports/<axis>.json.findings` | each child's `Review` → `Publish` |
| Final report: worst issue within each axis | `reports/<axis>.json.worst` | each child's `Review` → `Publish` |
| Standards findings: cite the standard (file + rule) | `report.md` hard bullets `(standard: <file> — "<rule>")` | `StandardsReview/Review` |
| Standards findings: smell named + hunk quoted, as judgement call | `report.md` judgement bullets `possible <Smell>` | `StandardsReview/Review` |
| Spec findings: (a)(b)(c) + quote the spec line | `report.md` three headings + `spec: "…"` | `SpecReview/Review` |

## "Done when" / binding checks

| Rule | Kind of item | Trigger |
|---|---|---|
| fixed point resolves | the fixed point | `Pin` (`baseSha` 40-hex, else `unresolved`) |
| diff non-empty | the diff | `Pin` (`changedFiles > 0`, else `emptyDiff`) |
| CODING_STANDARDS.md / CONTRIBUTING.md on the list when it exists | the standards list | `FindStandards` (`requiredPresent ⊆ standardsSources`) |
| cite the standard (file + rule); smells are judgement calls | each Standards finding | `StandardsReview/Review` |
| quote the spec line for each finding | each Spec finding | `SpecReview/Review` |
| summary counts per axis | the final report | `StandardsReview/Review`, `SpecReview/Review` (`findings` = bullets); `Aggregate` writes it |
| (soft) under 400 words; skip what tooling enforces | the reports | prompt only |

## Otherwise / if not

- fixed point not specified → `AskFixedPoint` (row 1).
- fixed point does not resolve → end `unresolved`; diff empty → end `emptyDiff` (row 3).
- tracker not provided → `AskTracker` with the notice; declined → search without the tracker (row 4).
- spec alternatives 1–3 not found → `AskSpec` (row 6); user says none → Spec skipped (row 7).
- a required standards file missing from the list → `FindStandards` again, then `checkFailed` (row 9).
- "If the spec is missing, skip the Spec sub-agent" → row 14.
- `(engine)` the repository missing / an agent fails → `failed` (Pin, FindSpec, FindStandards) → root end `failed`; their `timedOut` → root end `timedOut`.

## Ends

| End (root event) | What the source requires | Routes into it |
|---|---|---|
| `reported` | `review.md` with `## Standards` and `## Spec` (or the "no spec" note) and the one-line summary per axis | `Aggregate` |
| `unresolved` | the run stops before any review ("fail here"): no `review.md` | `Pin` |
| `emptyDiff` | same | `Pin` |
| `cancelled` (new) | no review; the user declined to give a fixed point | `AskFixedPoint` decline |
| `checkFailed` | no review; the standards list missed a required file 3 times | `FindStandards` |
| `childFailed` | no review: one axis failed (its agent failed, or its report broke the format 3 times) | `Reviews` |
| `failed` / `timedOut` | engine | `Pin`, `FindSpec`, `FindStandards` |

## Loops

1. `FindSpec` ⇄ `AskSpec` (person-driven, unbounded): until a spec is found, or "none", or the form is declined.
2. `AskSpec` → `AskSpec` (`unclear`: decision `path` with a blank path; asked until given).
3. `FindStandards` → `FindStandards` (`incomplete`; no person: 3 attempts, `checkFailed`).
4. `StandardsReview/Review` → itself (`revise`; 3 attempts, `checkFailed` → `GiveUp`).
5. `SpecReview/Review` → itself (`revise`; 3 attempts, `checkFailed` → `GiveUp`).

## People

- "the user" — the person who asked for the review: forms `fixedPoint` (AskFixedPoint), `tracker` (AskTracker), `spec` (AskSpec), role `requester`. The final report goes to them as `review.md`.

## Outside resources

| Resource | Parameter | Fake |
|---|---|---|
| the git repository under review (HEAD = the work) | `repo` | `fixtures/repos/<case>/` built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repos.json` |
| the issue tracker + "the tracker doc" | `trackerDoc` | `fixtures/docs/issue-tracker.md` + `fixtures/docs/issues/<n>.md` |
| a spec file passed as an argument | `specPath` (relative to the repository) | a file in the case's repo |
| coding-standard docs | (in the repo) | `CONTRIBUTING.md`, `CODING_STANDARDS.md`, `docs/style.md` in the cases |

## Goals

Root outcome: "review.md holds the Standards report under `## Standards`, the Spec report (or the note that no spec was available) under `## Spec`, and a summary line with the findings count and the worst issue of each axis."

- Standards report under `## Standards` → `Reviews` (spawns `StandardsReview`: `Review`, `Publish`) + `Aggregate`.
- Spec report or "no spec" note under `## Spec` → `FindSpec`/`AskSpec` (whether a spec exists), `Reviews` (`SpecReview`), `Aggregate`.
- summary line per axis → children's `Review` (`findings`, `worst`) + `Aggregate`.
- the diff reviewed is `fixedPoint...HEAD` → `CheckFixedPoint`, `AskFixedPoint`, `Pin`.
- the standards sources include every CODING_STANDARDS.md / CONTRIBUTING.md → `FindStandards`.
- issue references are fetched through the tracker → `CheckTracker`, `AskTracker`, `FindSpec`.

Child outcomes:
- `StandardsReview`: "shared reports/standards.md holds the report and reports/standards.json its findings count and worst issue" → `Review` (report), `Publish` (shared copy); `GiveUp` serves the failure end.
- `SpecReview`: same for `spec` → `Review`, `Publish`; `GiveUp`.

Every child serves a fact: `CheckFixedPoint`/`AskFixedPoint`/`Pin` (diff), `CheckTracker`/`AskTracker`/`FindSpec`/`AskSpec` (spec), `FindStandards` (standards), `Reviews` (both reports), `Aggregate` (review.md).
