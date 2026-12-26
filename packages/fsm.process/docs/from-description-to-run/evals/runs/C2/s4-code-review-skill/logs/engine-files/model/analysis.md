# Analysis: code-review (two-axis review)

Source: `source.md` (an agent skill). Line numbers (`L…`) refer to it.

What the process does: "Two-axis review of the diff between `HEAD` and a fixed point the user supplies" (L6), where "Both axes run as **parallel sub-agents**" and "this skill aggregates their findings" (L11).

## Cast

| Role | What it does | Source's words | Place |
| --- | --- | --- | --- |
| `user` | Starts the run; may give the fixed point and a spec path at the start; gives the fixed point when asked; says where the spec is, or that there is none; receives the report | "a fixed point the user supplies" (L6); "If they didn't specify one, ask for it" (L19); "A path the user passed as an argument" (L30); "ask the user where the spec is" (L32) | starts the run |
| `coordinator` (name assumed; the source says "this skill") | Pins the fixed point, finds the spec, finds the standards sources, starts both reviewers, aggregates | "then this skill aggregates their findings" (L11) | agent, with code for the git checks |
| `standards reviewer` | Reviews the diff against the documented standards and the smell baseline | "**Standards sub-agent**" (L62) | agent, own fresh session |
| `spec reviewer` | Reviews the diff against the spec; not started when there is no spec | "**Spec sub-agent**" (L68); "skip the Spec sub-agent" (L74) | agent, own fresh session |

The issue tracker and the git repository are outside systems, not roles that send events. Nobody outside the run is waited for. The end `trackerMissing` hands the user `/setup-matt-pocock-skills`, which runs outside this process (`out of run`).

## Data

| Value | Content | Written by | Read by |
| --- | --- | --- | --- |
| `repo` (start parameter) | The repository under review ("this repo", L8) | user (caller) | every stage that reads the code |
| `tracker` (start parameter, optional) | The tracker doc: which tracker, and how to fetch an issue: "The issue tracker should have been provided to you" (L13); "the workflow in the tracker doc" (L29) | user (caller) | `CheckTracker`, `FindSpec` |
| `fixedPoint` (start parameter, optional) | "a commit SHA, branch name, tag, `main`, `HEAD~5`, etc." (L19), kept as the user said it | user, at the start or in `AskFixedPoint` | `PinFixedPoint` |
| `specPath` (start parameter, optional) | "A path the user passed as an argument" (L30) | user | `FindSpec` |
| `diffCommand` | `git diff <fixed-point>...HEAD`, three-dot, "Capture the diff command once" (L21) | `PinFixedPoint` | `FindSpec`, both reviewers |
| commit list | "the list of commits via `git log <fixed-point>..HEAD --oneline`" (L21; two-dot) | `PinFixedPoint` | `FindSpec` (issue references), both reviewers |
| pin result | Whether the ref resolves, whether the diff is empty, and the reason to tell the user | `PinFixedPoint` | its own events; the failing ends |
| spec answer | Where the spec is (a path, issue reference or URL), or "there isn't one" (L32) | user in `AskSpec` | `FindSpec`; the choice to skip the Spec axis |
| spec | "The path or fetched contents of the spec" (L71), with which of the lookup sources it came from | `FindSpec` | `spec reviewer`; whether the Spec axis runs |
| standards sources | "every file that documents how code should be written" (L36), as a list of paths; may be empty | `FindStandards` | `standards reviewer` |
| smell baseline | The 12 smells of L45-L56 and their two binding rules (L40-L41): fixed text, not produced by a stage | the process itself | `standards reviewer`, "pasted in full" (L65) |
| axis status | Per axis: reported, failed (its reviewer returned no report) or, for Spec only, skipped (no spec) | `ReviewBothAxes` (join) | `ReviewBothAxes` (its events), `Aggregate` |
| Standards report | Findings (a) and (b) of L66 | `standards reviewer` | `Aggregate` |
| Spec report | Findings (a), (b), (c) of L72, or the note "no spec available" (L32) | `spec reviewer`, or the skip | `Aggregate` |
| final report | "`## Standards` and `## Spec` headings" (L78), then "a one-line summary" (L80) | `Aggregate` | user |

## Outside

| System | What the process does with it | Source's words |
| --- | --- | --- |
| git repository | Reads only: `git rev-parse <fixed-point>`, `git diff <fixed-point>...HEAD`, `git log <fixed-point>..HEAD --oneline`; the reviewers run the diff command | L21, L23 |
| repository files | Reads only: spec files "under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature" (L31); standards files, with `CODING_STANDARDS.md` and `CONTRIBUTING.md` when they exist (L36); tooling configuration, to "skip anything tooling already enforces" (L41) | L31, L36, L41 |
| issue tracker | Reads only: fetches the issues the commit messages refer to ("`#123`, `Closes #45`, GitLab `!67`, etc., fetched via the workflow in the tracker doc") | L29 |

The process writes nothing outside: no comment on the tracker or PR, no change to the code.

## States

| State | Kind | Role | Source's words | Events → where |
| --- | --- | --- | --- | --- |
| `CheckTracker` | decision (is `tracker` given?) | coordinator (decision) | "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." (L13) | `trackerProvided` → `CheckFixedPoint`; `trackerMissing` → end `trackerMissing`, before any review work (q1) |
| `CheckFixedPoint` | decision (is `fixedPoint` given?) | coordinator (decision) | "Whatever the user said is the fixed point" / "If they didn't specify one" (L19) | `specified` → `PinFixedPoint`; `notSpecified` → `AskFixedPoint` |
| `AskFixedPoint` | person's step | user | "If they didn't specify one, ask for it." (L19) | `supplied` → `PinFixedPoint`; `cancelled` (decline) → end `cancelled` |
| `PinFixedPoint` | code (git commands) | coordinator | "Capture the diff command once" (L21); "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" (L23) | `pinned` → `FindSpec`; `badRef` → end `badRef`; `emptyDiff` → end `emptyDiff` |
| `FindSpec` | agent work | coordinator | "Look for the originating spec, in this order" (L27), sources 1 to 3; on a later visit, reads what the user named in `AskSpec` | `specFound` → `FindStandards`; `nothingFound` → `AskSpec` |
| `AskSpec` | person's step | user | "If nothing is found, ask the user where the spec is." (L32) | `specNamed` → `FindSpec`; `noSpec` ("they say there isn't one") → `FindStandards`; `cancelled` (decline) → end `cancelled` (q3) |
| `FindStandards` | agent work | coordinator | "Search the repo for every file that documents how code should be written." (L36) | `standardsListed` → `ReviewBothAxes` (also with an empty list: the baseline "applies even when a repo documents nothing", L38) |
| `ReviewBothAxes` | parallel group of `ReviewStandards` and `ReviewSpec`, joined | (join) | "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." (L60) | `reviewed` (both axes over, at least one report in; the other axis reported, skipped or failed) → `Aggregate`; no axis returned a report → the run fails, end `childFailed` (q4) |
| `ReviewStandards` (in the group) | agent work, fresh session | standards reviewer | brief of L66 | `standardsReported` → join; its failure → join, axis marked failed (q4) |
| `ReviewSpec` (in the group) | agent work, fresh session; skipped when there is no spec | spec reviewer | brief of L72; "If the spec is missing, skip the Spec sub-agent and note this in the final report." (L74) | `specReported` → join; its failure → join, axis marked failed (q4); `specSkipped` (decision: no spec) → join, with the note "no spec available" |
| `Aggregate` | agent work | coordinator | "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned." (L78) | `reported` → end `reported` |

What each stage must hold or carry:

- **`PinFixedPoint`**: checks in this order: ref resolves, then diff non-empty. The diff is three-dot ("so the comparison is against the merge-base"), the log two-dot. It precedes every agent: "A bad ref or empty diff should fail here, not inside two parallel sub-agents." (L23)
- **`FindSpec`**: the order is a rule: 1. issue references in the commit messages, 2. the user's path, 3. a spec file matching the branch name or feature. The first source that yields a spec wins. The outcome holds the spec's path or fetched contents, and where it came from.
- **`FindStandards`**: "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." (L36): checkable against the repository.
- **`ReviewStandards`** receives "The full diff command and commit list" (L64) and "The list of standards-source files …, **plus the smell baseline from step 3** pasted in full (the sub-agent has no other access to it)" (L65). Its prompt therefore holds, for all 12 smells, both *what it is* and *how to fix* (L45-L56): Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest. Rules of its report:
  - "per file/hunk where relevant"; "(a) every place the diff violates a documented standard: cite the standard (file + the rule)"; "(b) any baseline smell you spot: name it and quote the hunk";
  - "Distinguish hard violations from judgement calls": "documented-standard breaches can be hard, but baseline smells are always judgement calls";
  - "**The repo overrides.**" "where it endorses something the baseline would flag, suppress the smell" (L40);
  - "Skip anything tooling enforces."; "Under 400 words."
- **`ReviewSpec`** receives "The diff command and commit list" (L70) and "The path or fetched contents of the spec" (L71). Rules of its report: "(a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words." (L72)
- **`ReviewBothAxes`**: one reviewer's failure does not stop the other; the group waits until both axes are over (q4).
- **`AskSpec`**: on a repeated ask, says what was not found at the place the user named (q2).
- **Both reviewers**: "Start every sub-agent with a fresh context window" (L11): neither shares a session with the other or with the coordinator, and neither reads the other's report.
- **`Aggregate`**: the two headings, each with its report "verbatim or lightly cleaned"; "Do **not** merge or rerank findings"; the last line is "a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any)"; "Don't pick a single winner across axes" (L80). Without a spec, `## Spec` stays and says "no spec available". An axis without findings counts 0 and names no worst issue. When one reviewer failed (q4), the finished axis is given in full, the other heading plainly states that its review failed and returned no report, and the summary line says the same: a failed axis is never counted as zero findings nor called "no spec available".

## Ends

| End | What holds | Source's words |
| --- | --- | --- |
| `reported` | The user has the final report: both headings, the reports unmerged and unranked, the one-line summary last; without a spec, the note "no spec available" under `## Spec`; when one reviewer failed, a statement of that failure under its heading and in the summary line (q4) | L74, L78, L80 |
| `trackerMissing` | The user is told to run `/setup-matt-pocock-skills` and start the review again afterwards; nothing was reviewed (q1) | L13 |
| `badRef` | The user is told the fixed point does not resolve, naming it; no agent was started | "A bad ref or empty diff should fail here" (L23) |
| `emptyDiff` | The user is told there is nothing between the fixed point and `HEAD`; no agent was started | same (L23) |
| `cancelled` | The user declined a question (the fixed point, or the spec: q3); no report | not in the source: every form can be declined |
| `failed`, `childFailed` (engine) | `failed`: `FindSpec`, `FindStandards` or `Aggregate` failed. `childFailed`: no reviewer returned a report (both failed, or Standards failed and Spec was skipped). No final report; one failed reviewer beside a finished one does not end here (q4) | not in the source: only the agent states and the parallel group can cause them |

`badRef` and `emptyDiff` are ends of the story, with their own names, not the engine's `failed`. No `timedOut` end follows from the source, which sets no time limit; the Designer routes it only if a timeout is added to an agent.

Review findings are no route: a change that fails an axis still ends `reported` ("Standards pass, Spec fail", L86-L87, are readings of the report).

## Loops

| Loop | Bound |
| --- | --- |
| `AskSpec` → `FindSpec` → `AskSpec`: the place the user named holds no readable spec | No count: the user ends it, by naming a readable spec, saying there is none, or cancelling (q2) |

There is no loop on the fixed point: a bad ref ends the run ("should fail here"). No review loop: each reviewer reports once.

## Waits

None. No deadline, timer or outside reply is named. The two questions wait for the user without limit; the group waits for both reviewers ("in the foreground", L60).

## Gaps

The questions asked of the owner are settled: see `## Answers`.

Settled from the source, not asked:

1. **No spec, said two ways.** "the **Spec** sub-agent will skip and report "no spec available"" (L32) against "skip the Spec sub-agent and note this in the final report" (L74). Reading: the agent is not started, and the final report carries "no spec available" under `## Spec`. L74 is the more specific (it is in the step that starts the agents), and this keeps L32's words.
2. **Work-in-progress changes.** The front matter offers a review of "work-in-progress changes" (L3), but `git diff <fixed-point>...HEAD` (L21) sees commits only. Reading: the exact command wins; uncommitted changes are not reviewed, and when nothing is committed the run ends `emptyDiff`, whose message should say that only commits count.
3. **Issue reference before the user's path.** A path the user passed comes second, after issue references (L27-L30). Surprising, but "in this order" settles it.
4. **An issue reference that cannot be fetched** (unknown number, tracker unreachable). Reading: that source found nothing, so the lookup goes on to the next one. Several fetched issues together form the spec.
5. **Several spec files match, "or feature".** Reading: the coordinator's judgement; it names the file it chose. A file that does not plausibly match counts as not found.
6. **A fixed point typed in `AskFixedPoint` that is bad.** Reading: same as one given at the start: it ends `badRef`; L23 makes no exception.
7. **"verbatim or lightly cleaned".** Either is allowed. Reading: verbatim by preference; cleaning touches layout only, and no finding is dropped, added, moved between axes or reordered.
8. **"Under 400 words"** is part of each brief. Reading: the prompt carries it and the stand-ins respect it; the source gives no route for a longer report, so none is added.
9. **Speculative Generality** refers to "needs the spec doesn't have" (L53), yet the Standards sub-agent is not given the spec (L64-L65). Reading: keep the inputs as listed; it judges from the diff and the commits, as a judgement call.
10. **Order of spec and standards lookup.** They are independent, but numbered steps 2 and 3. Reading: in sequence; only the two reviews are parallel.
11. **Where the smell baseline applies.** It binds the Standards axis only (L38).
12. **Standards reviewer fails while Spec was skipped.** The owner's q4 answer covers one failed axis beside a finished one, and both failed; not this case. Reading: the run fails with no report, as when both fail, since no axis was reviewed. Listed for the final report as our reading.

Out of scope or moved:

- The front matter's `name` and "Use when the user wants to review a branch, a PR, …" (L2-L3): they tell the source's runtime when to start the skill. The purpose is kept in the root description.
- "Issue both sub-agent calls together, in the foreground" (L60): how the source's runtime makes the calls; its meaning is kept as the parallel group and its join.
- Running `/setup-matt-pocock-skills` (L13): another skill, run by the user after this run ended.
- "## Why two axes" (L82-L89): a rationale, no stage; its rule (keep the axes separate) is held by `Aggregate`.

## Answers

- **q1** (owner, as an assumption: the text does not literally say to stop): stop. Without a tracker, tell the user to run `/setup-matt-pocock-skills` and end before any review work; they start the review again afterwards. Decides `CheckTracker` → end `trackerMissing`.
- **q2** (owner, from practice, not from the text): say what was not found and ask again, with no fixed limit; the user ends it by naming a readable spec, saying there is none, or cancelling. Decides the loop `AskSpec` → `FindSpec` → `AskSpec`.
- **q3** (owner, as an assumption): closing the spec question cancels the run; only an explicit "there isn't one" skips the Spec review. Decides `AskSpec` `cancelled` → end `cancelled`, apart from `noSpec`.
- **q4** (owner, as an assumption; differs from the recommended answer): when one reviewer fails, still give the final report, with the finished axis in full and, under the other heading, a plain statement that its review failed and returned no report. The summary line says the same, and does not count the failed axis as zero findings or as "no spec available". If both reviewers fail, the run fails with no report. Decides `ReviewBothAxes`, `Aggregate` and the ends `reported` and `childFailed`.
