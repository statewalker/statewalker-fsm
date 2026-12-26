# Analysis: code-review

Purpose: "Two-axis review of the diff between `HEAD` and a fixed point the user supplies". The source is an agent skill, so the "you" and "this skill" in it are the main agent.

## Cast

| Role | What it does | Source |
| --- | --- | --- |
| `user` | **Starts the run**; may give the fixed point and a spec path; answers the two asks; receives the report, or word of why there is none | "a fixed point the user supplies"; "If they didn't specify one, ask for it"; "ask the user where the spec is" |
| `reviewer` (the skill's main agent; name assumed) | Finds the spec, lists the standards sources, aggregates the two reports | "this skill aggregates their findings" |
| `standards sub-agent` | Reviews the diff against documented standards and the smell baseline | "**Standards sub-agent prompt** should include" |
| `spec sub-agent` | Reviews the diff against the spec; not started when there is no spec | "**Spec sub-agent prompt** should include" |

The two sub-agents are separate actors: "Both axes run as **parallel sub-agents** so they don't pollute each other's context". The issue tracker and the git repository are outside systems, not roles. Nobody is `out of run`: the run waits for no one but the `user`, and hands its ends to the `user`.

## Data

| Value | Content | Written by | Read by |
| --- | --- | --- | --- |
| `fixedPoint` (optional start parameter) | "a commit SHA, branch name, tag, `main`, `HEAD~5`, etc."; taken as said: "Whatever the user said is the fixed point" | `user`, at the start or in `AskFixedPoint` | `CheckFixedPointGiven`, `PinFixedPoint` |
| `specPath` (optional start parameter) | "A path the user passed as an argument" | `user`, at the start | `FindSpec` |
| `repo` (start parameter) | The repository under review | caller | `PinFixedPoint`, `FindSpec`, `ListStandards`, both sub-agents |
| `trackerDoc` (optional start parameter) | How to use the tracker: "The issue tracker should have been provided to you"; "fetched via the workflow in the tracker doc" | caller | `CheckTracker`, `FindSpec` |
| diff command | "Capture the diff command once: `git diff <fixed-point>...HEAD` (three-dot, so the comparison is against the merge-base)" | `PinFixedPoint` | both sub-agents (the same command) |
| commit list | "the list of commits via `git log <fixed-point>..HEAD --oneline`" (two-dot) | `PinFixedPoint` | `FindSpec` (issue references), both sub-agents |
| spec answer | Where the spec is, or that "there isn't one" | `user`, in `AskSpec` | `FindSpec`; the route |
| spec | "The path or fetched contents of the spec", with which of the four sources it came from; or the fact that there is none | `FindSpec` | `ReviewSpec`, `Aggregate` |
| standards sources | "every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list"; may be empty | `ListStandards` | `ReviewStandards` |
| smell baseline | The fixed text below, "pasted in full (the sub-agent has no other access to it)" | constant of the process | `ReviewStandards` |
| Standards report | See the brief in `ReviewStandards`; or the fact that the review failed | `standards sub-agent` | `Aggregate` |
| Spec report | See the brief in `ReviewSpec`; or the fact that the review failed; without a spec, "no spec available" | `spec sub-agent` | `Aggregate` |
| final report | `## Standards`, `## Spec`, one-line summary | `Aggregate` | `user` |

### Smell baseline, verbatim (goes whole into the Standards prompt)

"a fixed set of Fowler code smells (_Refactoring_, ch.3) that applies even when a repo documents nothing. Two rules bind it:"

- **The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Like any standard here, skip anything tooling already enforces.

Each smell reads *what it is* → *how to fix*; match it against the diff:

- **Mysterious Name**: a function, variable, or type whose name doesn't reveal what it does or holds. → rename it; if no honest name comes, the design's murky.
- **Duplicated Code**: the same logic shape appears in more than one hunk or file in the change. → extract the shared shape, call it from both.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move the method onto the data it envies.
- **Data Clumps**: the same few fields or params keep travelling together (a type wanting to be born). → bundle them into one type, pass that.
- **Primitive Obsession**: a primitive or string standing in for a domain concept that deserves its own type. → give the concept its own small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs across the change. → replace with polymorphism, or one map both sites share.
- **Shotgun Surgery**: one logical change forces scattered edits across many files in the diff. → gather what changes together into one module.
- **Divergent Change**: one file or module is edited for several unrelated reasons. → split so each module changes for one reason.
- **Speculative Generality**: abstraction, parameters, or hooks added for needs the spec doesn't have. → delete it; inline back until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation the caller shouldn't depend on. → hide the walk behind one method on the first object.
- **Middle Man**: a class or function that mostly just delegates onward. → cut it, call the real target direct.
- **Refused Bequest**: a subclass or implementer that ignores or overrides most of what it inherits. → drop the inheritance, use composition.

## Outside

| System | What the process does with it | Source |
| --- | --- | --- |
| git repository (`repo`) | Read only: `git rev-parse <fixed-point>`, `git diff <fixed-point>...HEAD`, `git log <fixed-point>..HEAD --oneline`; its branch name | "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" |
| files of the repository | Read only: spec files "under `docs/`, `specs/`, or `.scratch/`", standards documents, the changed code | steps 2 and 3 |
| issue tracker (through `trackerDoc`) | Read only: fetches the issues the commit messages name ("`#123`, `Closes #45`, GitLab `!67`, etc.") | "fetched via the workflow in the tracker doc" |

Nothing is written outside: no comment is posted, no issue opened, no code changed. The smells' "how to fix" is advice in the report.

## States

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| `CheckTracker` | decision (is `trackerDoc` given?) | (decision) | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `trackerProvided` → `CheckFixedPointGiven`; `trackerMissing` → end `setupNeeded`. Reads only whether a tracker was provided: commits that name no issue are not this case (`FindSpec` goes on to the next source) |
| `CheckFixedPointGiven` | decision (is `fixedPoint` given and not blank?) | (decision) | "If they didn't specify one, ask for it" | `fixedPointGiven` → `PinFixedPoint`; `fixedPointMissing` → `AskFixedPoint` |
| `AskFixedPoint` | person's step (form: one required text) | `user` | "ask for it" | `fixedPointSupplied` → `PinFixedPoint`; `declined` → end `cancelled` |
| `PinFixedPoint` | code (git commands) | (check) | "Capture the diff command once"; "Also note the list of commits"; "confirm the fixed point resolves … and the diff is non-empty" | `pinned` → `FindSpec`; `badRef` → end `badRef`; `emptyDiff` → end `emptyDiff` |
| `FindSpec` | agent work | `reviewer` | "Look for the originating spec, in this order": issue references in the commit messages, the path passed, a spec file "matching the branch name or feature". On a visit after `AskSpec`, reads or fetches the spec at the place the user named | `specFound` → `ListStandards`; `specNotFound` → `AskSpec` |
| `AskSpec` | person's step (form: where the spec is, or "there isn't one") | `user` | "If nothing is found, ask the user where the spec is. If they say there isn't one …" | `specLocated` → `FindSpec`; `noSpec` → `ListStandards`; `declined` (the question dismissed, no statement either way) → end `cancelled` |
| `ListStandards` | agent work | `reviewer` | "Search the repo for every file that documents how code should be written" | `standardsListed` → `Review` (also with an empty list) |
| `Review` | parallel group (join on every started review) | (join) | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return" | `reviewed` → `Aggregate`, when every started review has ended, with a report or failed, and at least one returned a report; when none did (without a spec: when `ReviewStandards` failed) → end `failed` |
| ↳ `ReviewStandards` | agent work, fresh context, always started | `standards sub-agent` | The brief below | `standardsReported` → its branch is done; its failure (engine) → its branch is done, marked failed without a report |
| ↳ `ReviewSpec` | agent work, fresh context, started only when there is a spec | `spec sub-agent` | The brief below; "If the spec is missing, skip the Spec sub-agent" | `specReported` → its branch is done; its failure (engine) → its branch is done, marked failed without a report |
| `Aggregate` | agent work | `reviewer` | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned" | `reported` → end `reported` |

Contents the prompts must carry:

- **`ReviewStandards`**: "The full diff command and commit list"; the standards-source files; the smell baseline in full with its two rules; the brief, word for word: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Under 400 words."
- **`ReviewSpec`**: "The diff command and commit list"; "The path or fetched contents of the spec"; the brief, word for word: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words."
- **Both**: "Start every sub-agent with a fresh context window"; neither sees the other's prompt or report.
- **`Aggregate`**: "Do **not** merge or rerank findings"; "End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes". Without a spec, `## Spec` says "no spec available". For a failed review, its heading holds a clear note that the review failed and returned no report, and the summary line says that axis was not reviewed; never shown as passed, as zero findings or as "no spec available". Its reason, from "Why two axes": "Reporting them separately stops one axis from masking the other."

## Ends

| End | What must hold | Source |
| --- | --- | --- |
| `reported` | The final report holds `## Standards` then `## Spec`, unmerged, and as its last line the summary per axis. At least one axis holds its sub-agent's report. An axis whose review failed says under its heading that it failed and returned no report, and the summary says it was not reviewed. When there was no spec, `## Spec` says "no spec available" | step 5; "note this in the final report"; Answers q2 |
| `badRef` | The fixed point does not resolve; the user is told which one; no sub-agent started | "A bad ref or empty diff should fail here, not inside two parallel sub-agents" |
| `emptyDiff` | The fixed point resolves, the diff is empty; the user is told so; no sub-agent started | same sentence |
| `setupNeeded` | No tracker was provided (checked before anything else); the user is told to run `/setup-matt-pocock-skills`; nothing was reviewed | "If not, tell the user to run `/setup-matt-pocock-skills`" |
| `cancelled` | The user declined to give the fixed point, or dismissed the spec question; no report | not in the source: every form can be declined; Answers q3 |
| `failed` (engine) | `FindSpec`, `ListStandards` or `Aggregate` failed, or no started review returned a report; no final report | engine; Answers q2 |
| `childFailed` (engine) | Not an end when a single review fails. If the reviews are drawn as child processes, a failed child is handled by the join of `Review`; only when none returned a report does the run fail | engine; Answers q2 |

No `timedOut`: the source sets no time limit. `badRef` and `emptyDiff` are failures in the story, not engine failures, so they keep their own names.

## Loops

| Loop | Bound |
| --- | --- |
| `AskFixedPoint`: a blank answer is not accepted, the form stays open | Ended by the `user`: supplies one or declines. A supplied ref that does not resolve is not asked again: it ends `badRef` |
| `AskSpec` → `FindSpec` → `AskSpec`: the place the user named holds no readable spec, so nothing is found and the user is asked again, told what was tried | Ended by the `user`: names a readable spec, says there isn't one, or declines |

No send-back of a report and no retry of a sub-agent: the source names none, and the owner wants none (Answers q2).

## Waits

None with a duration. `AskFixedPoint` and `AskSpec` wait for the `user` without a deadline; `Review` waits for every sub-agent it started to end, with a report or failed ("in the foreground").

## Gaps

Nothing is open: the three questions asked are settled in `## Answers`.

Settled here, from the source:

- **No spec: does the Spec sub-agent run?** Decided two ways: step 2, "the **Spec** sub-agent will skip and report "no spec available"", against step 4, "If the spec is missing, skip the Spec sub-agent and note this in the final report". Step 4 wins: it is the step that starts the sub-agents. The sub-agent is not started; `Aggregate` writes step 2's words, "no spec available", under `## Spec`.
- **Bad ref or empty diff: ask again or end?** "should fail here" settles it: the run ends, also when the ref came from the form.
- **Work-in-progress changes.** The description offers to review "work-in-progress changes", but `git diff <fixed-point>...HEAD` leaves uncommitted changes out. The exact command is more specific and wins: only committed work is reviewed.
- **Issue reference against a path the user passed.** "in this order" settles it: the issue comes first even when a path was passed; the first source that yields a spec ends the search.
- **A source that cannot be read** (an issue that cannot be fetched, a passed path that does not exist). Not said. Reading: it yields nothing, the search goes to the next source, and what was tried is noted; the user is asked only when all three yield nothing ("If nothing is found").
- **Several issues referenced.** Not said. Reading: all that can be fetched together are the spec.
- **No standards documented.** The baseline "applies even when a repo documents nothing": `ReviewStandards` runs with an empty list.
- **Speculative Generality needs the spec** ("needs the spec doesn't have"), yet the Standards prompt's list does not include it. Reading: the spec is not passed; the smell is judged from the diff and commit list, keeping the axes apart.
- **"Under 400 words".** The source gives no route for a longer report. Reading: a rule of each brief and a fact of each report's outcome; no end or loop of its own.
- **Order of steps 2 and 3.** They do not depend on each other; the source's numbered order is kept.
- **No findings on an axis.** "(if any)": the summary gives 0 findings and names no worst issue. With no spec, or a failed review, the summary says so instead of counting 0.

Out of scope:

- "Use when the user wants to review a branch, a PR, …" and the front matter: tell the source's own runtime when to load the skill.
- "in the foreground": how the source's runtime makes the calls; what it is for (both reports in before aggregating) is the join of `Review`.
- Running `/setup-matt-pocock-skills`: another skill, run by the user after the end; this process only names it.
- The example outcomes under "Why two axes" ("**Standards pass, Spec fail.**"): explanation; no step gives a pass or fail verdict.

## Answers

The owner marked all three as assumptions (`assume`): their reading of a text that does not say it outright.

- **q1** (`owner`): stop. The tracker is checked first; when none was provided, the user is told to run `/setup-matt-pocock-skills` and the run ends without a review. "setup is a one-time fix, and going on could silently miss the issue the commits refer to". A tracker provided but no issue referenced is not this case: carry on with the other spec sources. Decides `CheckTracker` → `setupNeeded`, and the search order of `FindSpec`.
- **q2** (`owner`, against the recommended answer): "Still report the other axis, with a clear note under the failed axis's heading that its review failed and returned no report; do not present it as passed, as zero findings, or as "no spec available"". The summary line says that axis was not reviewed. No automatic retry. "If no sub-agent returns a report, the run fails." Decides the join of `Review`, the contents of `Aggregate`, and the ends `reported` and `failed`.
- **q3** (`owner`): the review is cancelled; only the explicit statement that there isn't a spec goes on without one. Decides `AskSpec`: `declined` → `cancelled`, `noSpec` → `ListStandards`.
