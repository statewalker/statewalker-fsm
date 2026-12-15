# MAPPING: code-review skill → CodeReview process library

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill). Library: `processes/CodeReview` (root),
`processes/StandardsReview`, `processes/SpecReview` (children, one per axis).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "Whatever the user said is the fixed point" | parameter `fixedPoint` of CodeReview | start parameter |
| 2 | "If they didn't specify one, ask for it." | `HasFixedPoint` (decision on `fixedPoint`) → `AskFixedPoint` | decision + person's step (form `fixedPoint`) |
| 3 | "Capture the diff command once: `git diff <fixed-point>...HEAD` … note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `Pin` → outputs `diffCommand`, `commits` | agent work (Bash, git on `repo`) |
| 4 | "confirm the fixed point resolves (`git rev-parse`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin` → events `badRef`, `emptyDiff` (ends) | agent work + data decision in its trigger |
| 5 | "The issue tracker should have been provided to you." | parameter `tracker` (path of the tracker doc) | start parameter |
| 6 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `Report` writes the notice as the first line of `review.md` | output (a notice in the report file) |
| 7 | "Look for the originating spec, in this order: 1. Issue references in the commit messages … fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` → file `spec.md`, var `specSource`; events `found` / `notFound` | agent work (the order is the step's order) |
| 8 | "If nothing is found, ask the user where the spec is." | `AskSpec` (form `spec`: decision `path` / `none` + `path`) → back to `FindSpec` with `specPath` | person's step; a loop (asked until given) |
| 9 | "If they say there isn't one, the Spec sub-agent will skip and report \"no spec available\"." | `AskSpec` → `noSpec`; `Review` spawns no SpecReview; `Report` writes "no spec available" | person's choice + data |
| 10 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` → var `standardsSources` | agent work |
| 11 | "the Standards axis always carries the smell baseline … The repo overrides … Always a judgement call … Each smell reads…" (12 smells) | text of `StandardsReview/prompts/StandardsCheck.md` (pasted in full) | prompt content of 13 |
| 12 | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." / "Start every sub-agent with a fresh context window." | `Review` spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`) and joins on both | parallel group (different children) |
| 13 | "Standards sub-agent prompt should include: the full diff command and commit list; the list of standards-source files … plus the smell baseline …; the brief: \"Report, per file/hunk … Under 400 words.\"" | `StandardsReview/StandardsCheck` (inputs `repo`, `diffCommand`, `commits`, `standardsSources`) → `report.md`, `findings`, `worst` | agent work (child) |
| 14 | "Spec sub-agent prompt should include: the diff command and commit list; the path or fetched contents of the spec; the brief: \"Report: (a) … (b) … (c) … Quote the spec line … Under 400 words.\"" | `SpecReview/SpecCheck` (inputs `repo`, `diffCommand`, `commits`, `spec`, `specSource`) → `report.md`, `findings`, `worst` | agent work (child) |
| 15 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Review` handler (no spawn when `hasSpec` is not true); `Report` | data decision in code |
| 16 | (engine) a child gives its parent only how it ended (rule 4) | `PublishStandards` / `PublishSpec`: copy `report.md` + `{findings, worst}` to shared `reviews/<axis>.md`, `reviews/<axis>.json` | code (engine) |
| 17 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Report` → `review.md` | code |
| 18 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Report` → last line of `review.md`, var `summary` | code (from each child's `findings`, `worst`) |
| 19 | "Why two axes" section | none: rationale, already encoded by 12–18 | out of scope (explanation, no work) |
| 20 | (engine) a reviewer that fails: the source does not say; its axis still has to appear in the report | child `SpecCheck`/`StandardsCheck` `failed` → `Publish*` writes "The <axis> review failed: no report." | code (engine), decision recorded in RESULT.md |

### Required contents of the final report (`review.md`)

| Item | Carried by | Written by |
| --- | --- | --- |
| `## Standards` section, the Standards report verbatim | shared `reviews/standards.md` | StandardsReview/StandardsCheck → PublishStandards → Report |
| `## Spec` section, the Spec report verbatim, or "no spec available" | shared `reviews/spec.md`, var `hasSpec` | SpecReview/SpecCheck → PublishSpec → Report |
| one-line summary: findings per axis + worst within each | shared `reviews/<axis>.json` (`findings`, `worst`) | children → Report (`summary`) |
| tracker notice "/setup-matt-pocock-skills" when no tracker | var `tracker` | Report |

## Ends

| End (event of CodeReview) | Where |
| --- | --- |
| `reported` | Report wrote `review.md` (with or without a Spec axis, with failed axes noted) |
| `cancelled` | the fixed-point form declined (AskFixedPoint), or the spec form declined (AskSpec) |
| `badRef` | Pin: the fixed point does not resolve |
| `emptyDiff` | Pin: the diff is empty |
| `childFailed` | a child process failed (not expected: each child routes its agent's `failed` to its Publish step) |
| `failed` | Pin or FindStandards agent failed (repository unreadable): unrouted, the run fails |

## Loops

| Loop | Repeats |
| --- | --- |
| AskSpec → FindSpec → AskSpec | the user names a path where no spec is found (asked until given, or "none", or declined). Unbounded: a person drives it. |

FindSpec failing (`failed`, e.g. the tracker doc named is unreadable) or writing nothing (`timedOut`, leaf timeout 10m) leads to AskSpec too.

## Outside resources

| Resource | In the process | Fake |
| --- | --- | --- |
| the git repository under review | parameter `repo` (path); agents run git on it with Bash | `fixtures/` built by `fixtures/setup.sh` from `processes/CodeReview/scripted/fake.json`: `repo` (with issue ref `#12`, tag `checkpoint`, a docs spec) and `repo-nospec` (no refs, no docs spec) |
| the issue tracker + its workflow doc | parameter `tracker` (path of the tracker doc) | `fixtures/tracker/TRACKER.md` + `fixtures/tracker/issues/12.md` |
| a spec path the user passed | parameter `specPath` | files in the fake repos |
| `/setup-matt-pocock-skills` (another skill) | named in the notice only (not run) | — |

## Goals

CodeReview outcome: "review.md holds the Standards and the Spec reports side by side, unmerged, and a one-line summary per axis; or the run stopped on a bad fixed point or a cancel."
- the fixed point is known → HasFixedPoint, AskFixedPoint
- the fixed point resolves and the diff is non-empty (else the run stops) → Pin
- the diff command and commit list are captured once → Pin
- the spec is found, or the user said there is none → FindSpec, AskSpec
- the standards sources are listed → FindStandards
- the Standards report and the Spec report exist, made independently → Review (StandardsReview, SpecReview)
- review.md presents both under their headings with the summary line → Report

StandardsReview outcome: "shared reviews/standards.md holds the report and reviews/standards.json its count and worst finding."
- report written → StandardsCheck; published → PublishStandards

SpecReview outcome: same for spec → SpecCheck; PublishSpec.
