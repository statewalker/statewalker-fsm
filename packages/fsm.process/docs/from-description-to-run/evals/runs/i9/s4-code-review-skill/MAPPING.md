# MAPPING: code-review skill → CodeReview process

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill, `code-review`).
Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, spawned together).

## Rows (source sentence → state)

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "Review the changes since a fixed point … (commit, branch, tag, or merge-base)" | parameters `repo` (the repository the skill runs in), `fixedPoint` | start parameters (outside resource: the repository) |
| 2 | "The issue tracker should have been provided to you." | parameter `tracker` (path of the tracker doc) + `CheckTracker` (`given` / `missing`) | decision from data |
| 3 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker`: a form whose message carries the notice and asks for the tracker doc; decline → end `notConfigured` (patterns.md, "A notice that does not stop the work": a later step, row 9, needs the tracker) | person's step |
| 4 | "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)" | parameter `fixedPoint` + `CheckFixedPoint` (`given` / `missing`) | decision from data |
| 5 | "If they didn't specify one, ask for it." | `AskFixedPoint` (asked until given: blank → `unclear` back to itself; decline → end `badRef`, `pinError: "withdrawn"`) | person's step |
| 6 | "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot …)" | `Pin` trigger assigns `diffCommand` once, from `fixedPoint` | code (in Pin's trigger) |
| 7 | "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `Pin` output `commits` (agent runs git in `repo`); trigger assigns `logCommand` | agent work |
| 8 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin` output `pinStatus` (`ok` / `badRef` / `emptyDiff`) → events `pinned`, `badRef` (end), `emptyDiff` (end) | agent work + decision |
| 9 | "Look for the originating spec, in this order: 1. Issue references in the commit messages …, fetched via the workflow in the tracker doc. 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` (agent, one checklist in this order; parameter `specPath` for 2); outputs `spec.md`, `specSource` (`issue` / `argument` / `file` / `none`), `searched` | agent work (ordered search) |
| 10 | "4. If nothing is found, ask the user where the spec is." | `AskSpec` (form: `path` + a path, or `none`); `path` → back to `FindSpec` with `specPath` (loop, person-driven); blank path → `unclear` back to itself | person's step, loop |
| 11 | "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." | `AskSpec` → `noSpec` (decline too, `specAnswer: "declined"`) → `FindStandards`; `Review` does not spawn SpecReview; `Aggregate` writes "no spec available" under `## Spec` | decision |
| 12 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` (agent) → `standards` (one relative path per line) | agent work |
| 13 | "the Standards axis always carries the **smell baseline** … The repo overrides … Always a judgement call … skip anything tooling already enforces" + the 12 smells | `prompts/ReviewStandards.md` (StandardsReview) holds the baseline pasted in full | agent checklist (prompt) |
| 14 | "Both axes run as **parallel sub-agents** … Start every sub-agent with a fresh context window." / "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `Review` spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`) at once and joins on `job:*`; each child is a new agent run (fresh context) | parallel group |
| 15 | "**Standards sub-agent prompt** should include: the full diff command and commit list; the list of standards-source files …, plus the smell baseline …; the brief: "Report, per file/hunk …" … Under 400 words." | `StandardsReview/ReviewStandards` (agent): params `repo`, `diffCommand`, `commits`, `standards`; outputs `standards-review.md`, `findings`, `worst`; trigger checks ≤ 400 words | agent work (child) |
| 16 | "**Spec sub-agent prompt** should include: the diff command and commit list; the path or fetched contents of the spec; the brief: "Report: (a) … (b) … (c) … Quote the spec line for each finding. Under 400 words."" | `SpecReview/ReviewSpec` (agent): params `repo`, `diffCommand`, `commits`, `spec` (text), `specSource`; outputs `spec-review.md`, `findings`, `worst`; trigger checks ≤ 400 words | agent work (child) |
| 17 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Review` spawns only `standards` when `specSource` is `none`; `Aggregate` notes it | decision (in handler) |
| 18 | (engine) "aggregate the reports they return" | `PublishStandards` / `PublishSpec`: child's last code state copies its report to shared data `reviews/<axis>.md` + `.json` (patterns.md fan-out, item 3) | code (engine) |
| 19 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` (code) writes `review.md`: `## Standards` + the standards report verbatim, `## Spec` + the spec report verbatim (or "no spec available") | code |
| 20 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Aggregate` writes the last line of `review.md` and variable `summary`: `Standards: N findings, worst: …; Spec: M findings, worst: …` (no cross-axis winner) | code |
| 21 | (engine) "Report, per file/hunk …" totals per axis need a count | child agent output `findings` (integer) and `worst` (one line or `none`) | (engine) |
| 22 | (engine) "Under 400 words" | child triggers count words; over 400 → `revise` back to the agent (bounded: `tries`, `failed` on the 3rd failed check) | loop with no person |
| 23 | "## Why two axes" (explanation) | out of scope: rationale, no work | — |
| 24 | "Use when the user wants to review a branch, a PR, work-in-progress changes" (description) | out of scope: when to invoke the skill | — |

## Ends

| End (root event) | Source requirement | Routes into it |
| --- | --- | --- |
| `reported` | `review.md` has `## Standards` and `## Spec` (or "no spec available" under it), ends with the one-line summary, totals per axis, worst per axis | `Aggregate:reported` (with spec / without spec) |
| `notConfigured` | the user was told to run `/setup-matt-pocock-skills` (the AskTracker message) | `AskTracker` declined |
| `badRef` | fails at the pin, before any sub-agent (no `Review` visit) | `Pin:badRef` (`pinError: "badRef"`), `AskFixedPoint` declined (`pinError: "withdrawn"`) |
| `emptyDiff` | fails at the pin, before any sub-agent | `Pin:emptyDiff` |
| `failed` | an agent could not work (repository missing/unreadable) or wrote an output outside its outcome | `Pin`, `FindSpec`, `FindStandards` `failed` |
| `timedOut` | (engine) a slow agent: same place as `failed` | `Pin`, `FindSpec`, `FindStandards` `timedOut` |
| `childFailed` | (engine) a sub-agent could not produce a report within the bound | `Review:childFailed` |

## Loops

- `AskTracker` ↺ (`unclear`: blank tracker path) — asked until given; way out: an answer or decline.
- `AskFixedPoint` ↺ (`unclear`: blank ref) — asked until given; way out: an answer or decline.
- `AskSpec` ↺ (`unclear`: decision `path` with a blank path) — asked until given.
- `FindSpec` → `AskSpec` → `FindSpec` (a given path that does not hold a spec) — driven by a person, unbounded; way out: `none` or decline.
- `ReviewStandards` ↺ / `ReviewSpec` ↺ (`revise`: report over 400 words) — no person: bounded, `failed` on the 3rd failed check (child fails → parent `childFailed`).

## People

- **user** (the person who invoked the skill): `AskTracker`, `AskFixedPoint`, `AskSpec`; reads `review.md` (the result) — out of run after `reported`.

## Outside resources

- The repository under review → parameter `repo` (a local git repository); fake: `fixtures/repos/<case>` built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repo.json`.
- The issue tracker → parameter `tracker` (path to the tracker doc, which says how to fetch an issue); fake: `fixtures/tracker/TRACKER.md` + `fixtures/tracker/issues/<n>.md`, built from the same JSON.
- `/setup-matt-pocock-skills` (another skill the user runs) → only named in the AskTracker message; out of run.

## Goals (root `CodeReview` outcome: "review.md reports the change on both axes side by side, or the run ends where the source stops it")

- The tracker is known (or the run stops at `notConfigured`) → `CheckTracker`, `AskTracker`.
- A fixed point is known → `CheckFixedPoint`, `AskFixedPoint`.
- The fixed point resolves and the diff is non-empty; diff command and commit list captured → `Pin`.
- The spec is found, or the user said there is none → `FindSpec`, `AskSpec`.
- The standards sources are listed → `FindStandards`.
- Each axis has its own report, written by a separate fresh agent → `Review` (spawning `StandardsReview`, `SpecReview`).
- `review.md` holds both reports under their headings, unmerged, plus the one-line summary → `Aggregate`.

Children:
- `StandardsReview` outcome "reviews/standards.md holds the standards report, ≤ 400 words, with its count and worst finding": `ReviewStandards` (the report), `PublishStandards` (to shared data).
- `SpecReview` outcome "reviews/spec.md holds the spec report …": `ReviewSpec`, `PublishSpec`.
