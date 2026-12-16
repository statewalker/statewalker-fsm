# MAPPING: code-review skill → process library

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill, SKILL.md).
Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, one per axis).

## Rows (source sentence → chart)

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "Review the changes since a fixed point (commit, branch, tag, or merge-base)" | root parameter `fixedPoint`; `repo` parameter names the repository (an outside resource) | start parameter |
| 2 | "Use when the user wants to review a branch ... or asks to 'review since X'" | the words become `fixedPoint` (and optionally `specPath`) at start | start parameter |
| 3 | "Whatever the user said is the fixed point" | `HasFixedPoint` (given / missing) | decision (data) |
| 4 | "If they didn't specify one, ask for it." | `AskFixedPoint` (form `fixedPoint`); blank text asked again (`unusable`), decline → end `cancelled` | person's step; loop (asked until given) |
| 5 | "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot ...)" | `PinFixedPoint` output `diffCommand` | agent work (Bash on `repo`) |
| 6 | "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`" | `PinFixedPoint` output `commitList` | agent work |
| 7 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`)" | `PinFixedPoint` output `resolvedSha` (40-hex or `none`); trigger → `badRef` | agent work + check |
| 8 | "and the diff is non-empty" | `PinFixedPoint` output `filesChanged`; trigger → `emptyDiff` | agent work + check |
| 9 | "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | root ends `badRef`, `emptyDiff` (before `Reviews`) | ends |
| 10 | "The issue tracker should have been provided to you." | root parameter `trackerDoc` (a document the source links; fake `fixtures/docs/tracker.md`); `TrackerGiven` (given / missing) | start parameter + decision |
| 11 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker` form, the notice in its message; answer gives `trackerDoc`; decline goes on without issue lookup (the tracker feeds only one of the four spec lookups: patterns.md, "A notice") | person's step |
| 12 | "Look for the originating spec, in this order: 1. Issue references in the commit messages (...), fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` (one agent, the order is its checklist); outputs `specSource` (issue / argument / file / none), `specRef`, `spec.md` | agent work (Bash, Read, Write) |
| 13 | "4. If nothing is found, ask the user where the spec is." | `AskSpec` (form `spec`: decision `path` + `specPath`, or `none`); a path goes back to `FindSpec` as the argument (item 2); blank path asked again | person's step; loop (FindSpec ↔ AskSpec, person-driven) |
| 14 | "If they say there isn't one, the Spec sub-agent will skip and report 'no spec available'." | `AskSpec` event `none` → `FindStandards`; `Reviews` spawns no SpecReview; `Aggregate` writes "No spec available" | decision |
| 15 | "Search the repo for every file that documents how code should be written." | `FindStandards` output `standardsFiles` | agent work (Bash, Read) |
| 16 | "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` output `rootDocs` (evidence); trigger sends back when a root doc is missing from `standardsFiles` (bounded: 3 tries, then `checkFailed`) | check (engine-bounded loop) |
| 17 | "the Standards axis always carries the smell baseline below ... applies even when a repo documents nothing" | `StandardsReview/StandardsCheck` prompt holds the baseline in full | agent prompt |
| 18 | "The repo overrides. A documented repo standard always wins; ... suppress the smell." | `StandardsCheck` prompt checklist | agent prompt |
| 19 | "Always a judgement call. Each smell is a labelled heuristic ('possible Feature Envy'), never a hard violation." | `StandardsCheck` prompt + trigger: a smell tagged `[hard]` is sent back (bounded: 3 tries, then the child fails) | agent prompt + check (loop) |
| 20 | "Like any standard here, skip anything tooling already enforces." | `StandardsCheck` prompt | agent prompt |
| 21 | The 12 smells (Mysterious Name ... Refused Bequest) | `StandardsCheck` prompt, verbatim; trigger's smell-name list | agent prompt |
| 22 | "Runs both reviews in parallel sub-agents"; "Issue both sub-agent calls together" | `Reviews` spawns `StandardsReview` and `SpecReview` at once, joins on `job:*` | parallel group |
| 23 | "Start every sub-agent with a fresh context window." | each axis is its own child process with its own agent state (a fresh agent call) | (engine) |
| 24 | "Standards sub-agent prompt should include: the full diff command and commit list" | `StandardsReview` parameters `diffCommand`, `commitList` | child parameters |
| 25 | "the list of standards-source files you found in step 3, plus the smell baseline" | parameter `standardsFiles`; baseline in prompt | child parameters + prompt |
| 26 | Standards brief: "Report, per file/hunk ... (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell ... name it and quote the hunk. Distinguish hard violations from judgement calls ... Skip anything tooling enforces." | `StandardsCheck` → `standards.md`, each finding `- [hard]` / `- [judgement]` | agent work |
| 27 | "Under 400 words." (both briefs) | prompts only (soft rule, no consequence in the source) | prompt |
| 28 | "Spec sub-agent prompt should include: The diff command and commit list. The path or fetched contents of the spec." | `SpecReview` parameters `diffCommand`, `commitList`, `specText`, `specRef` | child parameters |
| 29 | Spec brief: "(a) requirements ... missing or partial; (b) behaviour ... not asked for (scope creep); (c) ... implementation looks wrong. Quote the spec line for each finding." | `SpecCheck` → `spec-review.md` with three fixed headings; trigger checks the headings (bounded: 3 tries, then the child fails) | agent work + check |
| 30 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Reviews` spawns `spec` only when `specSource` ≠ none; `Aggregate` notes the skip | decision in handler + report |
| 31 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned." | `Aggregate` → `review.md` (copied verbatim from the shared reports) | code |
| 32 | "Do not merge or rerank findings" | `Aggregate` copies each report under its own heading | code |
| 33 | "End with a one-line summary: total findings per axis, and the worst issue within each axis" | children publish `reports/<axis>.json` (`count`, `worst`); `Aggregate` writes the `Summary:` line and variable `summary` | code |
| 34 | "Don't pick a single winner across axes" | `Aggregate` names a worst per axis only | code |
| 35 | "## Why two axes" (whole section) | `out of scope`: rationale, asks for no work | — |
| 36 | "(the sub-agent has no other access to it)" | `out of scope` (source runtime): the baseline lives in the child's prompt | — |
| 37 | "in the foreground, and aggregate the reports they return" | `Reviews` join (engine), then `Aggregate` | (engine) join |
| 38 | Child results back to the parent | `PublishStandards`, `PublishSpec` copy report + counts to shared data | (engine) publish step |
| 39 | A failed axis | `StandardsFailed` / `SpecFailed`: a child's `checkFailed` / `timedOut` turned into `failed`; the parent's `Reviews` routes `childFailed` to the root's end `childFailed` | (engine) |

## "Done when" checks

| Done when (source) | Item | Trigger |
| --- | --- | --- |
| fixed point resolves | the fixed point | `PinFixedPoint`: `resolvedSha` is 40 hex (else `badRef` when `none`, else sent back) |
| diff is non-empty | the diff | `PinFixedPoint`: `filesChanged` > 0 (0 → `emptyDiff`) |
| CODING_STANDARDS.md / CONTRIBUTING.md on the list | standards list | `FindStandards`: every root doc in `rootDocs` is in `standardsFiles` |
| a spec was found (or the user said there is none) | the spec | `FindSpec`: `specSource` in the list; not `none` → `spec.md` non-empty |
| smells are judgement calls | the Standards report | `StandardsCheck`: no smell tagged `[hard]`, every finding tagged |
| (a)(b)(c) report | the Spec report | `SpecCheck`: the three headings exist |
| report under two headings + summary line | final report | `Aggregate` trigger: `review.md` written (paths check `## Standards`, `## Spec`, `Summary:`) |

## Ends

| End | What the source requires | Routes into it |
| --- | --- | --- |
| `reported` | `review.md` with `## Standards`, `## Spec` (or "No spec available"), a summary line per axis | `Aggregate` |
| `badRef` | fail before the sub-agents | `PinFixedPoint` |
| `emptyDiff` | fail before the sub-agents | `PinFixedPoint` |
| `cancelled` (new: the source names no end for a user who will not give a fixed point) | nothing | `AskFixedPoint` declined |
| `failed` | (engine) an agent could not work (repo missing) | `PinFixedPoint`, `FindSpec`, `FindStandards` |
| `checkFailed` | (engine) a bounded check failed three times | `PinFixedPoint`, `FindSpec`, `FindStandards` |
| `childFailed` | (engine) an axis failed | `Reviews` |
| `timedOut` | (engine) an agent ran too long | `PinFixedPoint`, `FindSpec`, `FindStandards` |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `AskFixedPoint` ↺ (`unusable`, blank answer) | person | none (decline is the way out) |
| `AskSpec` ↺ (`unusable`, path decision with no path) | person | none |
| `FindSpec` → `AskSpec` → `FindSpec` (a given path holds no spec) | person | none |
| `PinFixedPoint` ↺ (`retry`) | agent check | 3 tries → `checkFailed` |
| `FindSpec` ↺ (`retry`) | agent check | 3 tries → `checkFailed` |
| `FindStandards` ↺ (`retry`) | agent check | 3 tries → `checkFailed` |
| `StandardsCheck` ↺ (`retry`) | agent check | 3 tries → `checkFailed` → `StandardsFailed` → child `failed` |
| `SpecCheck` ↺ (`retry`) | agent check | 3 tries → `checkFailed` → `SpecFailed` → child `failed` |

## People

| Person | Asking state |
| --- | --- |
| the user (fixed point) | `AskFixedPoint` |
| the user (tracker setup) | `AskTracker` |
| the user (where is the spec) | `AskSpec` |

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| the repository under review | `repo` | `fixtures/repos/<case>` built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repos.json` |
| the issue tracker | via `trackerDoc` | `fixtures/tracker/issues/<n>.md` (written by setup.sh from the same JSON) |
| the tracker doc ("the workflow in the tracker doc") | `trackerDoc` | `fixtures/docs/tracker.md` |
| `/setup-matt-pocock-skills` | named in `AskTracker`'s message only | none (the user runs it outside the run) |

## Goals

Root outcome: "review.md holds the Standards report and the Spec report (or a note that no spec was available) under their own headings, ending with a summary line giving each axis's finding count and worst finding; or the run stopped because the fixed point does not resolve, the diff is empty, or the user gave no fixed point."

- review.md holds the Standards report → `Reviews` (spawns `StandardsReview`: `StandardsCheck`, `PublishStandards`) + `Aggregate`
- review.md holds the Spec report or "no spec available" → `FindSpec`/`AskSpec` (find the spec), `Reviews` (spawns `SpecReview`: `SpecCheck`, `PublishSpec`) + `Aggregate`
- summary line with counts and worst per axis → children's Publish states (`reports/<axis>.json`) + `Aggregate`
- the standards list given to the Standards axis → `FindStandards` (+ `TrackerGiven`/`AskTracker` serve the spec lookup)
- the fixed point resolves and the diff is non-empty, else stop → `HasFixedPoint`, `AskFixedPoint`, `PinFixedPoint`

Every child state serves one of these facts: `HasFixedPoint`, `AskFixedPoint`, `PinFixedPoint` (fixed point), `TrackerGiven`, `AskTracker`, `FindSpec`, `AskSpec` (spec), `FindStandards` (standards), `Reviews`, `Aggregate` (report).
