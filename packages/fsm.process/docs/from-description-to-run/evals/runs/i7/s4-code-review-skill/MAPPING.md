# MAPPING — code-review skill → CodeReview process library

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill, SKILL.md).

Library: `processes/CodeReview` (root), `processes/StandardsReview` and `processes/SpecReview` (the two parallel sub-agents, one child process each).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker should have been provided to you." | `CodeReview/CheckTracker` | decision (data: start parameter `tracker`) |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/AskTracker` | person's step: form whose message carries the notice (patterns.md, "A notice": a later step needs the tracker, so it is a parameter asked for when missing); decline → end `notConfigured` |
| 3 | "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | start parameter `fixedPoint`; `CodeReview/CheckFixedPoint` | decision (data) |
| 4 | "If they didn't specify one, ask for it." | `CodeReview/AskFixedPoint` | person's step (form); decline → end `notPinned` (`pinStatus: "declined"`) |
| 5 | "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot …)" | `CodeReview/Pin` → variable `diffCommand` | agent work (Bash on `repo`) |
| 6 | "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `CodeReview/Pin` → variable `commits` | agent work (same checklist) |
| 7 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`)" | `CodeReview/Pin` → `pinStatus: "badRef"`; variable `baseSha` | agent work (same checklist) |
| 8 | "and the diff is non-empty" | `CodeReview/Pin` → `pinStatus: "emptyDiff"` | agent work (same checklist) |
| 9 | "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `Pin` event `notPinned` → end `notPinned` | decision (trigger on `pinStatus`) |
| 10 | "Look for the originating spec, in this order:" | `CodeReview/FindSpec` (its order) | agent work (Bash, Read, Write) |
| 11 | "1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched via the workflow in the tracker doc." | `FindSpec` checklist item 1; inputs `commits`, `tracker`; `specSource: "issue"` | agent work |
| 12 | "2. A path the user passed as an argument." | start parameter `specPath`; `FindSpec` item 2; `specSource: "path"` | agent work |
| 13 | "3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` item 3; input `branch` (from `Pin`); `specSource: "file"` | agent work |
| 14 | "4. If nothing is found, ask the user where the spec is." | `FindSpec` event `notFound` → `CodeReview/AskSpec` | person's step (form, asked until given: a path or "none") |
| 15 | "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." | `AskSpec` event `noSpec` (`specStatus: "none"`) → `Reviews` spawns no `SpecReview`; `Aggregate` writes "no spec available" | decision (trigger) + code |
| 16 | "Search the repo for every file that documents how code should be written." | `CodeReview/FindStandards` → variable `standardsFiles` | agent work (Bash, Read) |
| 17 | "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` checklist; prompt | agent work |
| 18 | "the Standards axis always carries the **smell baseline** below … The repo overrides … Always a judgement call … skip anything tooling already enforces … (12 smells)" | `StandardsReview/StandardsCheck` prompt (pasted in full) | agent work (its checklist) |
| 19 | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." / "Runs both reviews in parallel sub-agents" / "Start every sub-agent with a fresh context window." | `CodeReview/Reviews` spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`); join on `job:*` | parallel group (different steps at once); each child is a new agent: fresh context |
| 20 | "Standards sub-agent prompt should include: the full diff command and commit list" | `StandardsReview` parameters `diffCommand`, `commits` | (engine) data to the child |
| 21 | "The list of standards-source files you found in step 3, plus the smell baseline … pasted in full" | parameter `standardsFiles`; baseline in `prompts/StandardsCheck.md` | (engine) data to the child |
| 22 | Standards brief: "Report, per file/hunk … (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell … Distinguish hard violations from judgement calls … Under 400 words." | `StandardsReview/StandardsCheck` → `report.md` (sections `### Violations`, `### Smells`), `findingCount`, `worst` | agent work (Bash, Read, Write) |
| 23 | "Spec sub-agent prompt should include: The diff command and commit list. The path or fetched contents of the spec." | `SpecReview` parameters `diffCommand`, `commits`, `spec` (text), `specRef` | (engine) data to the child |
| 24 | Spec brief: "Report: (a) requirements … missing or partial; (b) … scope creep; (c) … implementation looks wrong. Quote the spec line for each finding. Under 400 words." | `SpecReview/SpecCheck` → `report.md` (sections `### Missing or partial`, `### Scope creep`, `### Implemented wrong`), `findingCount`, `worst` | agent work |
| 25 | "Under 400 words" (both briefs) | `StandardsCheck` / `SpecCheck` triggers: over 400 words or a section missing → sent back (bounded: 3 tries, then `failed`) | (engine) check the source implies |
| 26 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Reviews` handler spawns `spec` only when `specStatus` is `found`; `Aggregate` writes "no spec available" | code |
| 27 | sub-agent "reports they return" | `StandardsPublish` / `SpecPublish` → `shared/reviews/<axis>.md` + `<axis>.json` | (engine) a child gives back only how it ended (rule 4) |
| 28 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned." | `CodeReview/Aggregate` → `review.md` | code |
| 29 | "Do **not** merge or rerank findings" | `Aggregate` copies each axis report as is, in its own section | code (its order) |
| 30 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Aggregate` → last line of `review.md` from `findingCount` and `worst` of each axis | code |
| 31 | "## Why two axes" (rationale) | — | out of scope: explanation, no work |
| 32 | "the sub-agent has no other access to it" | — | out of scope: a fact about the source's runtime (the baseline is in the child's prompt) |

### Required contents (one row per item)

| Item | Carried by | Written by |
| --- | --- | --- |
| standards prompt: diff command | `diffCommand` (param of StandardsReview) | `Pin` |
| standards prompt: commit list | `commits` | `Pin` |
| standards prompt: standards files | `standardsFiles` | `FindStandards` |
| standards prompt: smell baseline | `prompts/StandardsCheck.md` | (static) |
| spec prompt: diff command, commit list | `diffCommand`, `commits` (params of SpecReview) | `Pin` |
| spec prompt: spec contents | `spec` (text of `spec.md`), `specRef` | `FindSpec` |
| final report: `## Standards` section | `shared/reviews/standards.md` | `StandardsPublish` → `Aggregate` |
| final report: `## Spec` section (or "no spec available") | `shared/reviews/spec.md` / `specStatus` | `SpecPublish` → `Aggregate` |
| final report: findings per axis + worst per axis | `shared/reviews/<axis>.json` (`findingCount`, `worst`) | `StandardsCheck`/`SpecCheck` → `Aggregate` |

## Ends

| End (root event) | What the source requires of it | Routes into it |
| --- | --- | --- |
| `reported` | `review.md` holds `## Standards` and `## Spec` (or "no spec available"), the axis reports unmerged, and a last summary line with findings per axis and the worst per axis | `Aggregate` |
| `notConfigured` | the user was told to run `/setup-matt-pocock-skills` (in the form's message) | `AskTracker` declined |
| `notPinned` | the run stops before any sub-agent; `pinStatus` says why (`badRef`, `emptyDiff`, `declined`) | `Pin` (bad ref, empty diff), `AskFixedPoint` declined |
| `failed` (engine) | no review written | an agent of the root fails (`Pin`: repository missing; `FindSpec`, `FindStandards`: unreadable resource or a value outside the outcome) |
| `childFailed` (engine) | no review written | a sub-agent ends `failed` (its report still over 400 words / malformed after 3 tries, or it wrote nothing) |
| `timedOut` | — | each agent leaf has a timeout; `timedOut` goes where `failed` goes (the source says nothing) |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `FindSpec` → `AskSpec` (path) → `FindSpec`: a path the person gives is searched; not found → asked again | person | unbounded (person drives; way out: "none" or decline) |
| `AskSpec` → `AskSpec` (`unusable`: decision "path" with no path) | person | unbounded (asked until given) |
| `StandardsCheck` → `StandardsCheck` (`sentBack`: over 400 words or a section missing) | no person | 3 tries, then `failed` |
| `SpecCheck` → `SpecCheck` (same) | no person | 3 tries, then `failed` |

## Forms and declines

| Form | Decline goes to |
| --- | --- |
| `AskTracker/tracker` | `notConfigured` (the source's own condition: the tracker was not provided) |
| `AskFixedPoint/fixedPoint` | `notPinned`, `pinStatus: "declined"` (no fixed point = nothing to review; the not-success end) |
| `AskSpec/spec` | treated as "there isn't one": `noSpec` with `specStatus: "declined"`; the Spec axis is skipped and the report says "no spec available" (the source's own outcome for no spec) |

## People

| Person | Asking states |
| --- | --- |
| the user (who invoked the review) | `AskTracker`, `AskFixedPoint`, `AskSpec` |

## Outside resources

| Resource | In the process | Fake |
| --- | --- | --- |
| the git repository under review | start parameter `repo` (path), read by agents with `Bash` (`git`) | `fixtures/repo` built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repo.json` |
| the issue tracker and its doc ("the workflow in the tracker doc") | start parameter `tracker` (path of the tracker doc), read by `FindSpec` | `fixtures/tracker/TRACKER.md` + `fixtures/tracker/issues/<n>.md`, from `scripted/tracker.json` |
| a spec path the user passes | start parameter `specPath` (relative to `repo`) | files inside the fake repo |
| `/setup-matt-pocock-skills` (another skill) | named in `AskTracker`'s message only (the user runs it; not run by the process) | none |

## Goals (step 3)

Root `CodeReview` outcome: "review.md presents the Standards report and the Spec report (or 'no spec available') under their own headings, with a one-line summary of findings and the worst issue per axis; or the run stops with notConfigured / notPinned before any sub-agent runs."

- the tracker is known (or the run stops `notConfigured`) → `CheckTracker`, `AskTracker`
- the fixed point is known → `CheckFixedPoint`, `AskFixedPoint`
- the fixed point resolves and the diff is non-empty, the diff command and commit list are captured (or the run stops `notPinned`) → `Pin`
- the spec is found, or known to be absent → `FindSpec`, `AskSpec`
- the standards sources are listed → `FindStandards`
- each axis has its report, made by its own sub-agent, in parallel → `Reviews` (`StandardsReview`, `SpecReview`)
- review.md presents both, unmerged, with the summary line → `Aggregate`

`StandardsReview` outcome: "shared/reviews/standards.md holds the report (violations, smells), and standards.json its count and worst" → `StandardsCheck` (report), `StandardsPublish` (shared copy).
`SpecReview` outcome: same for the spec → `SpecCheck`, `SpecPublish`.
