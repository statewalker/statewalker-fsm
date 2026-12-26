# Model of `code-review`

The process: "Two-axis review of the diff between `HEAD` and a fixed point the user supplies". It pins the fixed point, finds the spec and the standards, runs the two reviews in parallel, and reports them side by side. `(implied)` marks an item the source does not name itself; it quotes the sentence it serves.

## Cast

| role | what it does | the source's words | note |
|---|---|---|---|
| User | asks for the review, gives the fixed point, says where the spec is or that there is none, reads the report | "a fixed point the user supplies"; "ask the user where the spec is" | starts the run |
| Review Lead | the agent running the skill: pins, searches, starts both reviewers, aggregates | "this skill aggregates their findings" | name (assumed) |
| Standards Reviewer | sub-agent that reviews the diff against the documented standards and the smell baseline | "**Standards sub-agent**" | separate actor, fresh context |
| Spec Reviewer | sub-agent that reviews the diff against the spec; not started when there is no spec | "**Spec sub-agent**" | separate actor, fresh context |

The reviewers are two roles because the source separates them: "Both axes run as **parallel sub-agents** so they don't pollute each other's context". The repository and the issue tracker are resources (see Outside), not roles. Nobody is `out of run`: the run waits only for the User.

## Data

| value | content, in the source's words | written by | read by |
|---|---|---|---|
| fixed point | "a commit SHA, branch name, tag, `main`, `HEAD~5`, etc." | User: at the start (optional) or in AskFixedPoint | CheckFixedPoint, PinFixedPoint |
| spec path | "A path the user passed as an argument" (optional) | User, at the start | FindSpec |
| tracker doc | "The issue tracker should have been provided to you"; "the workflow in the tracker doc" | given at the start | CheckTracker, FindSpec, ReadSpec |
| diff command | "`git diff <fixed-point>...HEAD` (three-dot, so the comparison is against the merge-base)"; "Capture the diff command once" | PinFixedPoint | both reviewers |
| commit list | "`git log <fixed-point>..HEAD --oneline`" (two-dot) | PinFixedPoint | FindSpec (issue references), both reviewers |
| pin failure reason | "A bad ref or empty diff" | PinFixedPoint | User |
| spec place | the User's answer to "where the spec is" | User, in AskSpec | ReadSpec |
| spec | "The path or fetched contents of the spec", or the fact that there is none: "no spec available" | FindSpec, ReadSpec, or AskSpec (none) | ReviewAxes (start the Spec Reviewer or not), Spec Reviewer, Aggregate |
| standards sources | "every file that documents how code should be written"; may be empty: the baseline "applies even when a repo documents nothing" | FindStandards | Standards Reviewer |
| smell baseline | the 12 smells and two binding rules of step 3, fixed text (listed below) | the process itself | Standards Reviewer, "pasted in full (the sub-agent has no other access to it)" |
| standards report | findings (a) and (b) of the Standards brief, "Under 400 words" | Standards Reviewer | Aggregate |
| unfetched issues | each referenced issue that could not be fetched; may be empty | FindSpec | AskSpec (named in the form), Aggregate (named in the final report) |
| failed axis | which reviewer, if any, failed and gave no report | ReviewAxes | Aggregate |
| spec report | findings (a), (b), (c) of the Spec brief, "Under 400 words" | Spec Reviewer | Aggregate |
| final report | "`## Standards` and `## Spec` headings", then "a one-line summary" | Aggregate | User |

### What the Standards Reviewer must be given

- "The full diff command and commit list."
- "The list of standards-source files you found in step 3".
- The smell baseline in full: its two rules and all 12 smells, each with *what it is* → *how to fix*, copied from source lines 38-56. The smells: Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest.
  - Rule 1: "**The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell."
  - Rule 2: "**Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Like any standard here, skip anything tooling already enforces."
- The brief, word for word: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Under 400 words."

### What the Spec Reviewer must be given

- "The diff command and commit list."
- "The path or fetched contents of the spec."
- The brief, word for word: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words."

## Outside

| resource | what the process does with it |
|---|---|
| Git repository under review | reads only: "`git rev-parse <fixed-point>`", "`git diff <fixed-point>...HEAD`", "`git log <fixed-point>..HEAD --oneline`"; searches "`docs/`, `specs/`, or `.scratch/`" for a spec; "Search the repo for every file that documents how code should be written"; both reviewers read the diff in it. Nothing is changed in it. |
| Issue tracker | reads only: "Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched via the workflow in the tracker doc". Nothing is posted to it. |

## States

| state | kind | role | the source's words | events → where |
|---|---|---|---|---|
| CheckTracker | decision | Review Lead | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `provided` → CheckFixedPoint; `trackerMissing` → end `setupNeeded`, the User told to run the command |
| CheckFixedPoint | decision | Review Lead | "If they didn't specify one, ask for it." | `given` → PinFixedPoint; `notGiven` → AskFixedPoint |
| AskFixedPoint | person's step | User | "Whatever the user said is the fixed point"; "ask for it" | `answered` (non-empty) → PinFixedPoint; `declined` → end `cancelled` |
| PinFixedPoint | code | Review Lead | "Capture the diff command once"; "note the list of commits"; "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `pinned` → FindSpec; `badRef` → end `badRef`; `emptyDiff` → end `emptyDiff`, the User told which reason applies |
| FindSpec | agent work | Review Lead | "Look for the originating spec, in this order": issue references in the commits, the path the user passed, "A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature" | `specFound` → FindStandards; `specNotFound` → AskSpec. An issue that cannot be fetched is no event: the search goes on to the next place and the issue is noted |
| AskSpec | person's step | User | "If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip" | `placeGiven` → ReadSpec; `noSpec` → FindStandards; `declined` → FindStandards, as no spec. The form names each issue that could not be fetched and, on a repeat, the place that could not be read |
| ReadSpec | agent work (implied) | Review Lead | serves "The path or fetched contents of the spec": the User's place may be a path, a URL or an issue | `specFound` → FindStandards; `specUnreadable` → AskSpec, naming what could not be read; never treated as no spec |
| FindStandards | agent work | Review Lead | "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `standardsListed` (an empty list is valid) → ReviewAxes |
| ReviewAxes | parallel work, one or two children | Standards Reviewer, Spec Reviewer | "Issue both sub-agent calls together"; "If the spec is missing, skip the Spec sub-agent" | `reviewed` (every started reviewer has returned or failed, and at least one returned a report) → Aggregate; no reviewer returned a report → end `failed` |
| ↳ ReviewStandards | agent work, fresh session | Standards Reviewer | "every place the diff violates a documented standard"; "any baseline smell you spot" | `standardsReported` → join; its failure → join, noted as the failed axis |
| ↳ ReviewSpec | agent work, fresh session, only when there is a spec | Spec Reviewer | "missing or partial"; "scope creep"; "the implementation looks wrong" | `specReported` → join; its failure → join, noted as the failed axis |
| Aggregate | agent work | Review Lead | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned" | `reported` → end `reported` |

What must hold when a stage is left:

- **PinFixedPoint**, `pinned`: the ref resolves, the diff is non-empty, the diff command is three-dot, the commit list is kept. The checks come "Before going further": no reviewer and no search starts on a bad ref or an empty diff.
- **FindSpec**, `specFound`: the spec's path or fetched contents, and which of the places it came from. An earlier place wins over a later one. On both events, every issue that could not be fetched is listed.
- **FindStandards**: `CODING_STANDARDS.md` and `CONTRIBUTING.md` are on the list whenever they exist in the repository (checkable against the repository).
- **ReviewStandards**: each documented breach cites "file + the rule"; each smell is named and quotes the hunk; every finding is marked hard violation or judgement call, a smell never hard; nothing tooling enforces; under 400 words.
- **ReviewSpec**: each finding is of kind (a), (b) or (c) and quotes the spec line; under 400 words.
- **Aggregate**: both headings present; findings not merged and not reranked ("Do **not** merge or rerank findings"); with no spec, `## Spec` says "no spec available"; for a failed axis, its heading says plainly that its review failed and gave no result (never a pass, never "no spec available") and the summary line says the same; every issue that could not be fetched is named; the last line is a one-line summary: "total findings per axis, and the worst issue _within each axis_ (if any)"; no overall winner ("Don't pick a single winner across axes").

A review with findings and one without end the same way: findings are the report's content, not a route.

## Ends

| end | what must hold |
|---|---|
| `reported` | the final report stands as Aggregate requires. At least one reviewer returned a report. With a spec: both reviewers' reports are in it, or one report and, under the other heading and in the summary line, that the other review failed and gave no result. Without: the Standards report, and the note "no spec available" ("note this in the final report"). Each issue that could not be fetched is named. |
| `setupNeeded` | no tracker was provided; the User has been told to run `/setup-matt-pocock-skills`; nothing was reviewed |
| `badRef` | the fixed point does not resolve; the User is told which one; no reviewer started ("should fail here, not inside two parallel sub-agents") |
| `emptyDiff` | the fixed point resolves but the diff is empty; the User is told; no reviewer started |
| `cancelled` | (implied) the User declined to give a fixed point; nothing was reviewed |
| `failed` / `childFailed` | engine failures: an agent state (FindSpec, ReadSpec, FindStandards, Aggregate) failed, or no reviewer returned a report (both failed, or the Standards Reviewer failed when there is no spec); no report is presented. One failed reviewer beside one report is not this end but `reported` |

`badRef` and `emptyDiff` are ends of the story with their own names, not the engine's `failed`. No `timedOut`: the source sets no time limit.

## Loops

| loop | ends when | bound |
|---|---|---|
| AskSpec → ReadSpec → AskSpec (`specUnreadable`) | the spec is read, or the User says there is none or declines | no limit; the User ends it |

AskFixedPoint is no loop: an answer that does not resolve ends the run at `badRef`. The source has no review send-back and no retry of a reviewer.

## Waits

- For the User in AskFixedPoint ("ask for it") and in AskSpec ("ask the user where the spec is"): no deadline.
- For both reviewers: "aggregate the reports they return". Aggregate starts only when every started reviewer has returned or failed; no deadline.
- No timers and no replies from outside the run.

## Gaps

None open: the six asked of the owner are settled in `## Answers`.

### Settled here

- **Who skips when there is no spec.** Step 2: "the **Spec** sub-agent will skip and report "no spec available""; step 4: "skip the Spec sub-agent and note this in the final report". Taken: step 4, the more specific: the Spec Reviewer is not started, and Aggregate writes step 2's words "no spec available" under `## Spec`. The summary then gives no count for the Spec axis, only that note.
- **"both sub-agents" against one.** "Spawn both sub-agents in parallel" holds when there is a spec; without one only the Standards Reviewer runs. A failed reviewer is a different case from a missing spec, and the report words them differently.
- **The User passed a spec path and the commits reference an issue.** "in this order" decides: the issue wins, though the path is the more explicit. No question, the source settles it.
- **Several issue references.** The source does not choose. Taken: all are fetched and those that state the change's requirements form the spec together.
- **"matching the branch name or feature".** No rule for a match. Taken: the agent's judgement; when unsure it reports nothing found and the User is asked.
- **"Under 400 words".** Part of each brief, with no consequence stated for a longer report. Taken: the reviewer's prompt asks it and leaving the review checks it; no extra route.
- **"verbatim or lightly cleaned".** Taken: formatting only; no finding is dropped, added, merged or reordered.
- **Speculative Generality speaks of "needs the spec doesn't have"**, but the Standards prompt's list has no spec. Taken: the list is followed; the Standards Reviewer gets no spec, keeping the axes separate.
- **Order of steps 2 and 3.** They do not depend on each other; the source's numbered order is kept.
- **Uncommitted work.** The description offers "work-in-progress changes", but "`git diff <fixed-point>...HEAD`" sees only commits. Taken: the given command; uncommitted changes are not reviewed.

### Rules kept that sound like runtime

- "Start every sub-agent with a fresh context window": a rule of the process. Each reviewer starts in a new session, sees neither the other's report nor the Lead's session, and gets everything it needs in its inputs.

### Out of scope

- The front matter `name` and "Use when the user wants to review a branch, a PR…": tells the source's runtime when to load the skill; the run starts when the User starts it.
- "in the foreground": how the source's runtime issues sub-agent calls; its effect, waiting for both reports, is the join of ReviewAxes.
- "## Why two axes": rationale, no work. Its rule (axes reported separately) is carried by Aggregate.
- Running `/setup-matt-pocock-skills`: the User does it after the end `setupNeeded`, outside this run.

## Answers

- **q1** (owner): stop. The tracker is checked first; without one the User is told to run `/setup-matt-pocock-skills` and nothing is reviewed. Decides CheckTracker `trackerMissing` → end `setupNeeded`.
- **q2** (owner): end the run there and tell the User which reason applies; no second ask, the User can start again with another fixed point. Decides PinFixedPoint `badRef` and `emptyDiff` → the ends of the same names.
- **q3** (owner): ask again, naming what could not be read, with no limit; an unreadable spec is never silently treated as no spec. Decides ReadSpec `specUnreadable` → AskSpec and that loop's bound.
- **q4** (owner, against the recommended answer): one failed reviewer does not fail the run. The axis that returned is reported; the other heading and the summary line say its review failed and gave no result, not a pass and not "no spec available". If no reviewer returns a report, the run fails. Decides the join of ReviewAxes, Aggregate, and the ends `reported` and `failed`.
- **q5** (owner): a dismissed spec question goes on without a spec: only the Standards review runs, the report says "no spec available", and the review is not cancelled. Decides AskSpec `declined` → FindStandards.
- **q6** (owner): the search goes on to the next place; the issue that could not be fetched is named in the AskSpec form, if it comes to that, and in the final report. Decides FindSpec, AskSpec and Aggregate.
