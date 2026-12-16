# MAPPING — code-review skill → `CodeReview` (+ children `StandardsReview`, `SpecReview`)

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill, SKILL.md).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker should have been provided to you." | `CheckTracker` (parameter `tracker` given / missing) | decision (data) |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker`: a form whose message is the notice and asks for the tracker doc; decline → end `notConfigured` (patterns.md, "A notice that does not stop the work") | person's step |
| 3 | "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | parameter `fixedPoint`; `CheckFixedPoint` (given / missing) | decision (data) |
| 4 | "If they didn't specify one, ask for it." | `AskFixedPoint` (form); decline → end `cancelled` | person's step |
| 5 | "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot …). Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `Pin` checklist → variables `diffCommand`, `commits` | agent work (git on `repo`) |
| 6 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin` → variable `pinStatus` (`resolved` / `badRef` / `emptyDiff`), `baseSha`; ends `badRef`, `emptyDiff` | agent work + decision in its trigger |
| 7 | "Look for the originating spec, in this order:" | `FindSpec` (the order is its checklist, not states) | agent work |
| 7.1 | "Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched via the workflow in the tracker doc." | `FindSpec` reads `commits`, fetches through `tracker` → `spec.md`, `specSource: "issue"` | agent work |
| 7.2 | "A path the user passed as an argument." | parameter `specPath` → `specSource: "path"` | agent work |
| 7.3 | "A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` → `specSource: "file"` | agent work |
| 7.4 | "If nothing is found, ask the user where the spec is." | `AskSpec` (form: a path, or "there is none"); a path goes back to `FindSpec` | person's step, loop |
| 7.5 | "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." | `AskSpec` event `noSpec` → `FindStandards`; `Review` spawns no `SpecReview`; `Aggregate` writes "no spec available" | decision |
| 8 | "Search the repo for every file that documents how code should be written." | `FindStandards` → variable `standardsFiles` | agent work |
| 8.1 | "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` → variable `conventionFiles`; its trigger checks each is in `standardsFiles`, else sends it back (bounded: 3 tries, then `failed`) | agent work + check (engine: bounded loop) |
| 9 | "the Standards axis always carries the **smell baseline** below … The repo overrides … Always a judgement call … skip anything tooling already enforces" + the 12 smells | `StandardsReview/CheckStandards` prompt (pasted in full) | agent prompt content |
| 10 | "Spawn both sub-agents in parallel … Issue both sub-agent calls together … aggregate the reports they return." / "Start every sub-agent with a fresh context window." | `Review` spawns children `StandardsReview` (key `standards`) and `SpecReview` (key `spec`) at once; each child is its own agent, so its own context | parallel group |
| 10.1 | Standards prompt: "The full diff command and commit list." / "The list of standards-source files … plus the smell baseline" / the brief "Report, per file/hunk … Under 400 words." | `StandardsReview` parameters `repo`, `diffCommand`, `commits`, `standardsFiles`; `CheckStandards` → `standards.md`, `findings`, `worst` | agent work |
| 10.2 | Spec prompt: "The diff command and commit list." / "The path or fetched contents of the spec." / the brief "(a) missing or partial; (b) scope creep; (c) … looks wrong. Quote the spec line … Under 400 words." | `SpecReview` parameters `repo`, `diffCommand`, `commits`, `spec`; `CheckSpec` → `spec-review.md`, `findings`, `worst` | agent work |
| 10.3 | "Under 400 words." (both briefs) | triggers of `CheckStandards` / `CheckSpec` count the words; over → sent back (3 tries, then `failed`) | check (engine: bounded loop) |
| 10.4 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Review` handler spawns `spec` only when `specSource` is not `none`; `Aggregate` notes it | decision (data) |
| 10.5 | (engine) results come back through the shared data | `PublishStandards` / `PublishSpec`: `shared/reports/<axis>.md` + `.json` (findings, worst) | code |
| 10.6 | (engine) "aggregate the reports they return" needs a join | `Review` trigger: every spawned key `done` | join |
| 11 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` → `review.md` | code |
| 11.1 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Aggregate` last line, from each child's `findings` / `worst` | code |
| 12 | "## Why two axes" | none: rationale, no work (it fixes why 11 does not merge) | out of scope |
| — | "Runs both reviews in parallel sub-agents" (description) | same as 10 | — |

### Required contents (one row per item)

| Item | Carried by | Written by |
| --- | --- | --- |
| diff command (three-dot) | `diffCommand` | `Pin` |
| commit list | `commits` | `Pin` |
| standards-source files (CODING_STANDARDS.md / CONTRIBUTING.md when present) | `standardsFiles` (checked against `conventionFiles`) | `FindStandards` |
| smell baseline | `prompts/CheckStandards.md` | (fixed text) |
| spec path or contents | `spec.md` → parameter `spec` | `FindSpec` |
| Standards report | `shared/reports/standards.md` → `review.md` `## Standards` | `CheckStandards`, `Aggregate` |
| Spec report or "no spec available" | `shared/reports/spec.md` → `review.md` `## Spec` | `CheckSpec`, `Aggregate` |
| findings per axis, worst per axis | `findings`, `worst` → `shared/reports/<axis>.json` → summary line | child agents, `Aggregate` |

## Ends

| End (root event) | What the source requires | Routes into it |
| --- | --- | --- |
| `reported` | `review.md` with `## Standards`, `## Spec` (or "no spec available"), and a last summary line with findings per axis and the worst per axis | `Aggregate` (from both spec routes: found, or skipped) |
| `badRef` | "fail here": the fixed point did not resolve; no sub-agent ran | `Pin` |
| `emptyDiff` | "fail here": the diff is empty; no sub-agent ran | `Pin` |
| `notConfigured` | the user was told to run `/setup-matt-pocock-skills` (in the form message) and gave no tracker | `AskTracker` decline |
| `cancelled` | (added) the user declined to name a fixed point | `AskFixedPoint` decline |
| `failed` | (engine) an agent could not do the work (repo missing) or a bounded check ran out | `Pin`, `FindSpec`, `FindStandards` |
| `timedOut` | (engine) an agent ran over 30 minutes | `Pin`, `FindSpec`, `FindStandards` |
| `childFailed` | (engine) a review sub-agent failed | `Review` |

## Loops

1. `AskSpec` → `FindSpec` → `AskSpec`: the user gives a path that holds no spec (a person drives it; unbounded; same-answer path).
2. `AskSpec` → `AskSpec` (`unusable`): "path" chosen with no path (asked until given).
3. `FindStandards` → `FindStandards` (`incomplete`): CONTRIBUTING.md / CODING_STANDARDS.md exists but is not listed (no person: 3 tries).
4. `CheckStandards` / `CheckSpec` → itself (`tooLong`): a report over 400 words (no person: 3 tries).

## People

| Person | Asking states |
| --- | --- |
| the user (who invoked the skill) | `AskTracker`, `AskFixedPoint`, `AskSpec` |

## Outside resources

| Resource | How | Fake |
| --- | --- | --- |
| the repository under review (git) | parameter `repo`; agents run git with `Bash` | `fixtures/setup.sh` builds `fixtures/repo` from `scripted/repo.json` |
| the issue tracker + its doc ("the workflow in the tracker doc") | parameter `tracker` (path of the tracker doc) | `fixtures/tracker/TRACKER.md` + `issues/<n>.md`, from the same JSON |
| `/setup-matt-pocock-skills` (another skill, run by the user) | named in `AskTracker`'s message only | none |

## Order (not states)

- "in this order" (7.1 → 7.4): the order of `FindSpec`'s search, written in its prompt.
- "Issue both sub-agent calls together": one handler spawns both.

## Goals (root outcome: "review.md reports the Standards axis and the Spec axis side by side, ending with one summary line, or the run stopped before any review because the fixed point is bad, the diff empty, or the tracker / fixed point was not given")

- the fixed point resolves and the diff is non-empty, or the run ends `badRef` / `emptyDiff` → `Pin` (with `CheckFixedPoint`, `AskFixedPoint` supplying the ref)
- the tracker is known, or the run ends `notConfigured` → `CheckTracker`, `AskTracker`
- the spec is found in the source's order, or known to be absent → `FindSpec`, `AskSpec`
- the standards sources are listed, conventions files included → `FindStandards`
- a Standards report exists (under 400 words) → `Review` → `StandardsReview` (`CheckStandards`, `PublishStandards`)
- a Spec report exists, or "no spec available" → `Review` → `SpecReview` (`CheckSpec`, `PublishSpec`)
- `review.md` holds both under `## Standards` / `## Spec`, unmerged, and the summary line → `Aggregate`
