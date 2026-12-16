# MAPPING: code-review skill → CodeReview process

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill, `code-review`).
Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, siblings).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "Review the changes since a fixed point (commit, branch, tag, or merge-base)" / "the diff between `HEAD` and a fixed point the user supplies" | start parameters `repo` (the repository the skill runs in: its runtime's cwd) and `fixedPoint` | parameter |
| 2 | "The issue tracker should have been provided to you." | start parameter `tracker` (path of the tracker doc); `CheckTracker` | decision (`given`, `missing`) |
| 3 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker`: a form whose message is that notice and asks for the tracker doc's path; a later step (2.1, issue references "fetched via the workflow in the tracker doc") needs it, so it is not a plain notice (patterns.md); declined → end `unconfigured` | person's step |
| 4 | "Whatever the user said is the fixed point (...)" | `CheckFixedPoint` | decision (`given`, `missing`) |
| 5 | "If they didn't specify one, ask for it." | `AskFixedPoint` (asked until given: blank text is `unusable` and asked again); declined → new end `cancelled` | person's step, loop |
| 6 | "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot ...)" | `Pin` → variable `diffCommand` | agent work (Bash on `repo`) |
| 7 | "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`." | `Pin` → variable `commits` | agent work |
| 8 | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here" | `Pin` → variable `pinResult` (`ok`, `badRef`, `emptyDiff`); its trigger routes `badRef`, `emptyDiff` to ends of the same names | agent work + decision |
| 9 | "Look for the originating spec, in this order:" (an order of the step's work, not a step) | `FindSpec`'s checklist order | order |
| 9.1 | "Issue references in the commit messages (...), fetched via the workflow in the tracker doc." | `FindSpec` (reads full commit messages, follows `tracker`) → `spec.md`, `specSource: "issue"` | agent work |
| 9.2 | "A path the user passed as an argument." | start parameter `specPath`; `FindSpec` → `specSource: "path"` | parameter + agent work |
| 9.3 | "A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `FindSpec` → `specSource: "file"` | agent work |
| 9.4 | "If nothing is found, ask the user where the spec is." | `FindSpec` → `specSource: "none"` (event `notFound`) → `AskSpec` (questions: `decision` path/none, `path`); a path goes back to `FindSpec` with `specPath` set (a loop driven by the person); `path` blank → `unusable`, asked again | person's step, loop |
| 9.5 | "If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." | `AskSpec` `none` (and a declined form, the outcome the source gives for going without it) → `FindStandards`, `Review` spawns no SpecReview, `Aggregate` writes "no spec available" under `## Spec` | decision |
| 10 | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `FindStandards` → variable `standardsFiles` (list, may be empty) | agent work |
| 11 | "the Standards axis always carries the **smell baseline** below" + the two rules + the 12 smells | pasted in full in `StandardsReview/prompts/StandardsCheck.md` (the source: "pasted in full (the sub-agent has no other access to it)") | prompt content |
| 12 | "Spawn both sub-agents in parallel" / "Start every sub-agent with a fresh context window" / "Issue both sub-agent calls together" | `Review`: spawns `StandardsReview` (key `standards`) and `SpecReview` (key `spec`) at once; each child is its own instance with its own agent, which is the fresh context; join on `job:*` | parallel group |
| 13 | "**Standards sub-agent prompt** should include: the full diff command and commit list; the standards-source files (...) plus the smell baseline; the brief (...)" | `StandardsReview/StandardsCheck` (agent, inputs `repo`, `diffCommand`, `commits`, `standardsFiles`) → `standards.md`, `findings`, `worst` | agent work (child) |
| 13.1 | "(a) every place the diff violates a documented standard: cite the standard (file + the rule)" | `StandardsCheck` checklist item, in `standards.md` | agent checklist |
| 13.2 | "(b) any baseline smell you spot: name it and quote the hunk" | `StandardsCheck` checklist item | agent checklist |
| 13.3 | "Distinguish hard violations from judgement calls (...) Skip anything tooling enforces." | `StandardsCheck` checklist item (each finding labelled `hard` or `judgement call`) | agent checklist |
| 13.4 | "Under 400 words." | prompt only (a soft rule with no consequence: patterns.md) | prompt |
| 14 | "**Spec sub-agent prompt** should include: the diff command and commit list; the path or fetched contents of the spec; the brief" | `SpecReview/SpecCheck` (agent, inputs `repo`, `diffCommand`, `commits`, `specText`) → `spec-review.md`, `findings`, `worst` | agent work (child) |
| 14.1 | "(a) requirements the spec asked for that are missing or partial" | `SpecCheck` checklist item | agent checklist |
| 14.2 | "(b) behaviour in the diff that wasn't asked for (scope creep)" | `SpecCheck` checklist item | agent checklist |
| 14.3 | "(c) requirements that look implemented but where the implementation looks wrong" | `SpecCheck` checklist item | agent checklist |
| 14.4 | "Quote the spec line for each finding. Under 400 words." | prompt only (soft) | prompt |
| 15 | "If the spec is missing, skip the Spec sub-agent and note this in the final report." | `Review` spawns only `standards` when `specSource` is `none`; `Aggregate` notes "no spec available" | decision inside a handler |
| 16 | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings" | `Aggregate` (code): `report.md` copies each child's report verbatim from shared data | code |
| 17 | "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes" | `Aggregate` → last line of `report.md` and variable `summary`, from each child's `findings` and `worst` | code |
| 18 | "## Why two axes" | context only (explains 12/16), no work | none |
| E1 | (engine) children write their results where the parent reads them (rule 4) | `StandardsPublish`, `SpecPublish`: code states copying the report to `shared/reviews/<axis>.md` + `.json` | code (engine) |
| E2 | (engine) each sub-agent's count and worst issue are read by step 17, so they are checked | `StandardsCheck`/`SpecCheck` triggers: `findings` a whole number ≥ 0, `worst` non-blank when `findings` > 0, report file non-empty; otherwise sent back (bounded: 3 tries, then `checkFailed`) | check loop (engine) |
| E3 | (engine) "A bad ref or empty diff should fail here": `pinResult` outside the three values | `Pin` trigger → `failed` | check (engine) |

Content requirements of the final report (one row per item, with what carries it):

| Item | Carried by | Written by |
| --- | --- | --- |
| `## Standards` section, the standards report verbatim | `shared/reviews/standards.md` | `StandardsCheck` → `StandardsPublish` → `Aggregate` |
| `## Spec` section, the spec report verbatim, or "no spec available" | `shared/reviews/spec.md` or `specSource: "none"` | `SpecCheck` → `SpecPublish` → `Aggregate` |
| total findings per axis | `shared/reviews/<axis>.json` `findings` | the child's check agent |
| the worst issue within each axis (if any) | `shared/reviews/<axis>.json` `worst` | the child's check agent |

## Done-when checks

| Done when (source) | Applies to | Checked by |
| --- | --- | --- |
| the fixed point resolves | the fixed point | `Pin` trigger: `pinResult` `ok` vs `badRef` |
| the diff is non-empty | the diff | `Pin` trigger: `pinResult` `ok` vs `emptyDiff` |
| a spec was found (issue, path, file) or the user said there is none | the spec | `FindSpec` trigger: `specSource` in the four values, and `spec.md` non-empty unless `none` |
| CODING_STANDARDS.md / CONTRIBUTING.md on the list when they exist | the standards list | prompt of `FindStandards`; trigger checks only that the list is a list of strings (the trigger cannot see the repository: listed in RESULT.md) |
| each sub-agent's report exists with a count and a worst issue | each axis | `StandardsCheck` / `SpecCheck` triggers |
| the report holds both headings and the one-line summary | the final report | `Aggregate` trigger: `report.md` has `## Standards`, `## Spec`, `Summary:` |

## Ends

| End (root event) | Source | Required of it | Routes into it |
| --- | --- | --- | --- |
| `reported` | step 5: the two reports side by side and the summary line | `report.md` with `## Standards`, `## Spec` (or "no spec available"), the summary line | `Aggregate` |
| `badRef` | "A bad ref ... should fail here" | no sub-agent runs (`children` 0) | `Pin` |
| `emptyDiff` | "or empty diff should fail here" | no sub-agent runs | `Pin` |
| `unconfigured` | "If not [tracker provided], tell the user to run `/setup-matt-pocock-skills`" (decline of `AskTracker`; patterns.md "A notice ...") | the form showed the notice | `AskTracker` declined |
| `cancelled` | (added) the user declines to give the fixed point: no end in the source fits (patterns.md) | `status: "withdrawn"` | `AskFixedPoint` declined |
| `failed` | (engine) an agent state that cannot do its work (repository missing) | no report | `Pin`, `FindSpec`, `FindStandards` `failed`/`timedOut` |
| `childFailed` | (engine) a sub-agent that fails | no report | `Review` `childFailed` |
| `checkFailed` | (engine) a sub-agent's count/worst still unusable after 3 tries | no report; `failedAxis` names the axis | `Review` (a child ended `checkFailed`) |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `AskTracker` → `AskTracker` (blank path) | person | none (person's loop; declinable) |
| `AskFixedPoint` → `AskFixedPoint` (blank ref) | person | none |
| `FindSpec` → `AskSpec` → `FindSpec` (a path that holds no spec) | person | none |
| `AskSpec` → `AskSpec` (decision `path` with a blank path) | person | none |
| `StandardsCheck` → `StandardsCheck` (count/worst unusable) | check, no person | 3 tries → `checkFailed` |
| `SpecCheck` → `SpecCheck` | check, no person | 3 tries → `checkFailed` |

## People

| Person | Asking state |
| --- | --- |
| the user (who invoked the skill) | `AskTracker`, `AskFixedPoint`, `AskSpec` |

## Outside resources

| Resource | In the run | Fake |
| --- | --- | --- |
| the git repository under review (the skill's cwd) | parameter `repo` (a path) | `fixtures/repos/<case>`, built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repos.json` |
| the issue tracker and its doc ("the workflow in the tracker doc") | parameter `tracker` (path of the doc) | `fixtures/tracker/TRACKER.md` + `fixtures/tracker/issues/<n>.md` |
| the user-passed spec path | parameter `specPath` (repo-relative) | a file in the `path` case repo |
| `/setup-matt-pocock-skills` (another skill) | named in the `AskTracker` message only; never run (the run cannot) | none |
| sub-agents with fresh context | child processes, one agent each | none |

## Out of scope

- "Use when the user wants to review a branch, a PR, ..." (when to start: the caller's choice).
- "Start every sub-agent with a fresh context window": the source's runtime; in the engine each child's agent already runs in its own session.
- "in the foreground": the source's runtime (how its Agent tool is called).

## Goals

Root `CodeReview` outcome: "report.md shows the Standards review and the Spec review (or "no spec available") side by side, unmerged, and ends with a one-line summary of the findings per axis and the worst within each; or the run stopped on a bad ref, an empty diff, a missing tracker or fixed point."

- fixed point known → `CheckFixedPoint`, `AskFixedPoint`
- tracker doc known (to fetch issues) → `CheckTracker`, `AskTracker`
- diff command and commit list captured, ref resolves, diff non-empty → `Pin`
- spec found or known absent → `FindSpec`, `AskSpec`
- standards sources listed → `FindStandards`
- the Standards review and the Spec review, run separately → `Review` (children `StandardsReview`, `SpecReview`)
- report side by side + summary line → `Aggregate`

Child `StandardsReview` outcome: "shared/reviews/standards.md holds the standards review and standards.json its count and worst finding."
- the review with its count and worst → `StandardsCheck`
- published to shared data → `StandardsPublish`

Child `SpecReview` outcome: same for the spec axis.
- the review → `SpecCheck`
- published → `SpecPublish`
