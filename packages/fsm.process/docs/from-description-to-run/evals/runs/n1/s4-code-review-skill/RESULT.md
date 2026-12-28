# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2609 lines) into 76 files (15670 lines). 41 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 15 pairs, 6 covering routes; CodeReview 66 pairs, 24 covering routes; 22 ms)
cases: ok (33 table leaves, 13999 cases, 31 from cases.json; 3930 ms)
  paths-needed: 24 crossings, 24 covered, 0 no path checks; keep 4 of 42 paths: ask-point-no-point, check-point-check-failed, real-reviewed, spec-retries-bound-asked-again
  branches: 11 decision branches, 10 taken by a path
  BRANCH      CodeReview/AnyReport:noReport: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       ask-point-named-asked-again (reviewed)
PASS       ask-point-named (reviewed)
PASS       ask-point-no-point (notStarted)
PASS       ask-spec-no-spec-2 (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       axis-review-axis-spec-axis-twice (reviewed)
PASS       axis-review-axis-spent-elsewhere (reviewed)
PASS       axis-review-axis-standards-axis-twice (reviewed)
PASS       axis-review-review-spec-revise (reviewed)
PASS       axis-review-review-spec-stopped-review-spec-stopped-twice-elsewhere (reviewed)
PASS       axis-review-review-standards-revise (reviewed)
PASS       check-point-check-failed (reviewFailed)
PASS       check-point-empty-diff (notStarted)
PASS       check-point-failed (reviewFailed)
PASS       check-point-revised (reviewed)
PASS       fetch-issues-failed (reviewFailed)
PASS       fetch-issues-no-reference (reviewed)
PASS       fetch-issues-none-fetched (reviewed)
PASS       fetch-issues-stopped (reviewFailed)
PASS       find-standards-failed (reviewFailed)
PASS       find-standards-none-documented (reviewed)
PASS       find-standards-stopped (reviewFailed)
PASS       look-in-repo-failed (reviewFailed)
PASS       look-in-repo-file-found (reviewed)
PASS       look-in-repo-revised (reviewed)
PASS       look-in-repo-stopped (reviewFailed)
PASS       not-started (notStarted)
PASS       read-path-failed (reviewFailed)
PASS       read-path-path-read (reviewed)
PASS       read-path-path-unreadable (reviewed)
PASS       read-path-revised (reviewed)
PASS       read-path-stopped (reviewFailed)
PASS       read-spec-failed (reviewFailed)
PASS       read-spec-revised (reviewed)
PASS       read-spec-spec-read (reviewed)
PASS       read-spec-stopped (reviewFailed)
PASS       reviewed (reviewed)
PASS       spec-retries-bound-asked-again (reviewed)
PASS       spec-retries-bound (reviewed)
PASS       summarise-failed (reviewFailed)
PASS       summarise-stopped (reviewFailed)
  unproved  AxisReview: 2 of 15 pair(s) no path's trace takes, each on a covering route: ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 3 of 66 pair(s) no path's trace takes, each on a covering route: Review/Reviewers:childFailed, Review/ReviewersChildFailed:reviewersChildFailed, Review/AnyReport:noReport
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   CodeReview/AnyReport: no generated path sends noReport (a path made for it stops: AnyReport sends reportsIn, not noReport): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   CodeReview/ReviewersChildFailed: no generated path sends reviewersChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   CodeReview/Report: reported → the end reviewed: sent as reviewed
EVENT   CodeReview/NotStarted: causeTold → the end notStarted: sent as notStarted
EVENT   CodeReview/Stopped: stopTold → the end reviewFailed: sent as reviewFailed
EVENT   AxisReview/Publish: published → the end reported: sent as reported
EVENT   AxisReview/PublishFailure: failureTold → the end notReviewed: sent as notReviewed
```

## Acceptance criteria nothing proves

- `AxisReview/ReviewStandards`: Each breach cites the standard's file and rule, and each smell is a judgement call with its hunk quoted.
- `AxisReview/ReviewSpec`: Each finding quotes the spec line it rests on.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 1 | 1 | 0 |
| 1 | results | 3 | 1 | 0 |
| 1 | words | 0 | 0 | 0 |
| 2 | bounds | 0 | 0 | 0 |
| 2 | results | 0 | 0 | 0 |

Sent to the writer:

- medium `AxisReview/ReviewStandards`: The 400-word limit is counted with `split(" ")`, so words separated only by a line break count as one, both here and in ReviewSpec. A multi-line list or quoted-hunk report of 400 words or more can therefore count as under 400, pass `reviewed`, and be published word for word. (it says: "Under 400 words.") Suggested: In both `reviewed` conditions, turn newlines, carriage returns and tabs into spaces before splitting, e.g. `outputs.report.replace("\n", " ").replace("\r", " ").replace("\t", " ").split(" ")`.
- medium `CodeReview/Spec/AskSpec`: On noneFetched or noTracker followed by notFound, the user is asked "No spec was found… Where is the spec?" without issueNote. They decide, and may answer "none", without being told that the commits' issue (say #45) could not be fetched, or that no tracker was provided and they should run the setup; they learn it only from the final report. (it says: "If not, tell the user to run `/setup-matt-pocock-skills`.") Suggested: Give AskSpec issueNote as an input and put it in the question, with the setup command when no tracker was provided.
- medium `CodeReview/Spec/FetchIssues`: The prompt says to fetch each issue the way the tracker document says, then ends with "Reach the issue tracker with the `gh` command". With a GitLab or local-file tracker the agent is sent to the wrong tool, can answer noneFetched for issues that could be fetched, and the Spec axis then uses another spec or none. (it says: "fetched via the workflow in the tracker doc.") Suggested: Drop the fixed `gh` instruction, or say to use `gh` only when the tracker document calls for it.
- low `CodeReview/Stopped`: stopped.md leaves out issueNote and specUnread. When the only axis fails after unreadable spec paths (noReport), or a later step stops after an issue could not be fetched, the closing record says "No spec available." or nothing, without naming the unreadable path or the unfetched issue. Suggested: Add issueNote and the unreadable spec paths to stopped.md when they are set.

Open, each worth an issue:

- medium `CodeReview/Aggregate`: If Summarise fails or its three rounds are refused after one or both axes reported, the route is SummariseStopped, then Stopped: no report.md is written and stopped.md says no review was reported. The sub-agents' reports are left only in the intermediate reviews.md, which is not among the process's results, so the user loses findings that were already obtained. (it says: "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned.") Suggested: On a Summarise failure, still write report.md with both axes' reports under their headings, and a summary line saying that the counts and worst issues could not be made.
- medium `CodeReview/Aggregate`: When Summarise fails or its answers are refused three times, the run goes SummariseStopped → Stopped although at least one axis has already reported. stopped.md holds only why Summarise stopped and says "No review was reported", so the finished reports are never presented (reviews.md is not among the contract's results, and stopped.md does not point to it). (it says: "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned.") Suggested: On a failed Summarise, still write report.md with both reports under their headings and a summary line saying that the counts could not be made.

## Findings

- untested `cover:CodeReview/AnyReport`: no generated path sends noReport (a path made for it stops: AnyReport sends reportsIn, not noReport): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:CodeReview/ReviewersChildFailed`: no generated path sends reviewersChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `not-started` | `notStarted` | the shortest route to the end `notStarted` |
| `spec-retries-bound` | `reviewed` | loop `specRetries` taken 1 time(s), then `stillUnreadable` |
| `ask-point-named` | `reviewed` | `AskPoint` sends `named` back to `CheckPoint` once |
| `read-path-path-read` | `reviewed` | `ReadPath` sends `pathRead` back to `FindStandards` once |
| `look-in-repo-file-found` | `reviewed` | `LookInRepo` sends `fileFound` back to `FindStandards` once |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `read-spec-spec-read` | `reviewed` | `ReadSpec` sends `specRead` back to `FindStandards` once |
| `fetch-issues-stopped` | `reviewFailed` | `FetchIssuesStopped` sends `fetchIssuesStopped` back to `Stopped` once |
| `read-path-stopped` | `reviewFailed` | `ReadPathStopped` sends `readPathStopped` back to `Stopped` once |
| `look-in-repo-stopped` | `reviewFailed` | `LookInRepoStopped` sends `lookInRepoStopped` back to `Stopped` once |
| `read-spec-stopped` | `reviewFailed` | `ReadSpecStopped` sends `readSpecStopped` back to `Stopped` once |
| `find-standards-stopped` | `reviewFailed` | `FindStandardsStopped` sends `findStandardsStopped` back to `Stopped` once |
| `summarise-stopped` | `reviewFailed` | `SummariseStopped` sends `summariseStopped` back to `Stopped` once |
| `check-point-revised` | `reviewed` | the check sends a malformed answer back once: `CheckPoint`, `FetchIssues`, `FindStandards`, `Summarise` |
| `read-path-revised` | `reviewed` | the check sends a malformed answer back once: `ReadPath` |
| `look-in-repo-revised` | `reviewed` | the check sends a malformed answer back once: `LookInRepo` |
| `read-spec-revised` | `reviewed` | the check sends a malformed answer back once: `ReadSpec` |
| `ask-point-no-point` | `notStarted` | `AskPoint` sends `noPoint`, declined |
| `check-point-empty-diff` | `notStarted` | `CheckPoint` sends `emptyDiff` |
| `check-point-check-failed` | `reviewFailed` | `CheckPoint` sends `checkFailed` |
| `check-point-failed` | `reviewFailed` | `CheckPoint` sends `failed` |
| `fetch-issues-no-reference` | `reviewed` | `FetchIssues` sends `noReference` |
| `fetch-issues-none-fetched` | `reviewed` | `FetchIssues` sends `noneFetched` |
| `fetch-issues-failed` | `reviewFailed` | `FetchIssues` sends `failed` |
| `read-path-path-unreadable` | `reviewed` | `ReadPath` sends `pathUnreadable` |
| `read-path-failed` | `reviewFailed` | `ReadPath` sends `failed` |
| `look-in-repo-failed` | `reviewFailed` | `LookInRepo` sends `failed` |
| `ask-spec-no-spec-2` | `reviewed` | `AskSpec` sends `noSpec`, declined |
| `read-spec-failed` | `reviewFailed` | `ReadSpec` sends `failed` |
| `find-standards-none-documented` | `reviewed` | `FindStandards` sends `noneDocumented` |
| `find-standards-failed` | `reviewFailed` | `FindStandards` sends `failed` |
| `summarise-failed` | `reviewFailed` | `Summarise` sends `failed` |
| `axis-review-axis-spent-elsewhere` | `reviewed` | one AxisReview: loop `standardsRuns` spent, `Axis` sends `spent`, on the route of `reviewers-axis-missing` |
| `axis-review-axis-standards-axis-twice` | `reviewed` | one AxisReview: loop `standardsRuns` taken twice, on the route of `reviewed` |
| `axis-review-axis-spec-axis-twice` | `reviewed` | one AxisReview: loop `specRuns` taken twice, on the route of `reviewed` |
| `axis-review-review-spec-stopped-review-spec-stopped-twice-elsewhere` | `reviewed` | one AxisReview: `ReviewSpecStopped` sends `reviewSpecStopped` back to `Axis` twice, on the route of `reviewers-axis-missing` |
| `axis-review-review-standards-revise` | `reviewed` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-review-spec-revise` | `reviewed` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reviewed` |
| `spec-retries-bound-asked-again` | `reviewed` | loop `specRetries` taken 1 time(s), then `stillUnreadable`; asked again first (a needed answer left blank): `AskSpec` (speculative) |
| `ask-point-named-asked-again` | `reviewed` | `AskPoint` sends `named` back to `CheckPoint` once; asked again first (a needed answer left blank): `AskPoint` (speculative) |

Notes:
- no writer of standardsState before it is read
- no writer of specState before it is read
- no writer of standardsReport before it is read
- no writer of specReport before it is read
- path review-failed dropped: not realizable by the generated data (AnyReport sends reportsIn, not noReport)
- path reviewers-axis-missing dropped: not realizable by the generated data (Reviewers: AxisReview has no end outside the join)
- path reviewers-axis-missing-none dropped: not realizable by the generated data (Reviewers: AxisReview has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The user asks to review since `relase-1.2`, a mistyped branch that does not resolve, or since `main` when the branch has no changes against it. Does the review end there as failed, or is the user asked for another fixed point? | The review ends there as failed, naming the cause (ref does not resolve, or empty diff), and no sub-agents are started. The user starts a new review with a corrected fixed point. Text: "A bad ref or empty diff should fail here, not inside two parallel sub-agents." Asking for a fixed point is only for when none was given: "If they didn't specify one, ask for it." | fact | CheckPoint.badRef and CheckPoint.emptyDiff lead to NotStarted and the end notStarted; Given asks only when none was named. |
| `i2` | No issue tracker was provided. After the user is told to run the setup, does the review stop, or does it carry on without the tracker? | Carry on. Tell the user to run `/setup-matt-pocock-skills`, skip fetching issue references, and look for the spec in the remaining places (user's path, spec folders, then ask). The report notes that issues were not fetched. Reason: the Standards axis needs no tracker and the Spec axis has other sources, so stopping would lose a useful review. | assume | Tracker.noTracker leads to PathGiven and sets issueNote; Report, NotStarted and Stopped tell the user to run the setup. |
| `i3` | A commit says `Closes #45`, but issue 45 cannot be fetched (deleted, no access, tracker down). Does the review stop, or does the search move on to the next place? | Practice, not text: move on to the next place in the order, and say in the final report that #45 could not be fetched, so the user knows the spec used may not be the one the commits cite. | fact | FetchIssues.noneFetched leads to PathGiven; issueNote is in report.md. |
| `i4` | The branch's commits refer to three different issues, #12, #45 and #46. Is the diff checked against all of them, or is one chosen as the spec, and by whom? | All referenced issues that can be fetched together form the spec, and nobody is asked to choose. Reason: the branch's commits cite each of them as originating work, so dropping any would miss requirements or wrongly report their implementation as scope creep. | assume | FetchIssues.fetched puts every fetched issue in spec, and its check holds it to that. |
| `i5` | The user explicitly passes `docs/login.md` as the spec, while the commits also refer to issue #45. Does the issue still win because it is first in the order, or does the user's path win? | The written order holds: a fetched issue from the commits is the spec, and the user's path is used only when no issue could be fetched. Text: "Look for the originating spec, in this order:", with issue references first and "A path the user passed as an argument" second. | fact | FetchIssues comes before PathGiven and ReadPath, which FetchIssues.fetched passes by. |
| `i6` | Asked where the spec is, the user names a file that does not exist or cannot be read. Are they asked again, and how many times, or does the review go on without a spec? | Ask once more, saying the file could not be read. If the second answer is also unreadable, or the user says there is no spec, run Standards only and report "no spec available", naming the path that could not be read. Reason: this allows for a typo without looping, and the Standards review is still delivered. | assume | The loop specRetries on ReadSpec.unreadable, bound 1; stillUnreadable leads on without a spec; specUnread is in the form and in report.md. |
| `i7` | The user is asked for the fixed point or for the spec and never answers. Does the review wait indefinitely, end, or go on? | Practice, not text: wait for the answer in both cases, with no time limit. Silence is never taken to mean there is no spec, since the text skips the Spec axis on that ground only "If they say there isn't one". | fact | AskPoint and AskSpec have no deadline. |
| `i8` | The Standards sub-agent returns its report, but the Spec sub-agent crashes or returns nothing (or the other way round). Is it run again, does the whole review fail, or is a one-sided report presented? | Run the failed sub-agent once more with a fresh context. If it fails again, present the other axis's report and mark this one as not reviewed because the sub-agent failed (not as "no spec available" or as having no findings). If both fail, the review ends as failed. Reason: the two axes are deliberately independent, so one failing should not discard the other. | assume | In AxisReview, Axis starts each sub-agent at most twice, then notReviewed; Collect sets standardsState and specState; AnyReport.noReport leads to the end reviewFailed. |
| `child-failure:CodeReview/Reviewers.next.childFailed` | when one AxisReview child fails, what happens to the others and to CodeReview? Today the whole run fails | Do not fail the whole run. Let the other axis finish and report it as usual; under the failed axis's heading (## Standards or ## Spec) state that the review failed, with the reason if known, and say so in the closing summary line instead of giving a finding count (never report it as zero findings or as 'no spec available'). If both axes fail, the run fails. No automatic retry is required. The text does not cover failure; this choice follows its purpose, since the axes are deliberately separate and 'Reporting them separately stops one axis from masking the other'. | assume | Reviewers.childFailed and axisMissing lead to Collect, which takes in the other axis's report and the reason; Report states the failure under the axis's heading and in the summary line; AnyReport.noReport leads to the end reviewFailed. The one retry the owner asked for in i8 stays. |

## Outside systems and their fakes

- repository: The git repository holding the changes, checked out at HEAD. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- issue tracker: The tracker holding the issues the commits refer to. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A user who turns the question for the spec down is taken to name no spec; the review goes on with Standards only.: Turning the form down is an act, not silence, and the Standards review is still of use. (source: "If they say there isn't one")
- A user who turns the question for the fixed point down gets the end notStarted.: Without a fixed point there is nothing to compare, as with a bad ref. (source: "If they didn't specify one, ask for it")
- When there is no spec and the Standards sub-agent fails twice, the review ends as failed.: No axis gave a report, as when both fail. (source: "(owner) i8: If both fail, the review ends as failed")

## Out of scope

- When to use the skill: It is the invoking runtime's trigger, before the process starts. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to "review since X".")
- The section Why two axes: It gives the reason for keeping the reports apart and asks for no work; the separate headings carry it. (source: "A change can pass one axis and fail the other:")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/CheckPoint` | review agent | small | low | `pinned`, `badRef`, `emptyDiff` |
| `CodeReview/FetchIssues` | review agent | normal | medium | `fetched`, `noReference`, `noneFetched` |
| `CodeReview/ReadPath` | review agent | small | low | `pathRead`, `pathUnreadable` |
| `CodeReview/LookInRepo` | review agent | small | low | `fileFound`, `notFound` |
| `CodeReview/ReadSpec` | review agent | small | low | `specRead`, `unreadable` |
| `CodeReview/FindStandards` | review agent | normal | medium | `listed`, `noneDocumented` |
| `CodeReview/Summarise` | review agent | small | low | `summarised` |
| `AxisReview/ReviewStandards` | standards reviewer | big | high | `reviewed` |
| `AxisReview/ReviewSpec` | spec reviewer | big | high | `reviewed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2609 lines of JSON; 2 process(es), 33 leaves (9 agent), 39 states with composites;
- library: 76 generated files, 15670 lines; 41 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant Shared as Run's shared data
  participant AxisReview_agent as AxisReview agent
  Note over CodeReview: Pin
  CodeReview->>CodeReview_agent: CheckPoint (point, repo)
  CodeReview_agent-->>CodeReview: CheckPoint_rounds, cause, changedFiles, commits, diffCommand, gitOutput, pointCommit
  CodeReview->>role_user: AskPoint: asks askPoint
  role_user-->>CodeReview: answers askPoint
  Note over CodeReview: again: CheckPoint —failed→ CheckPointStopped
  Note over CodeReview: again: AskPoint —named→ CheckPoint
  Note over CodeReview: Spec
  CodeReview->>CodeReview_agent: FetchIssues (commits, point, repo, trackerDoc)
  CodeReview_agent-->>CodeReview: FetchIssues_rounds, issueNote, issuesFetched, issuesUnfetched, spec, specSource
  CodeReview->>CodeReview_agent: ReadPath (repo, specPath, specUnread)
  CodeReview_agent-->>CodeReview: ReadPath_rounds, readError, spec, specSource, specTitle, specUnread
  CodeReview->>CodeReview_agent: LookInRepo (commits, repo)
  CodeReview_agent-->>CodeReview: LookInRepo_rounds, foundPath, searched, spec, specSource
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: ReadSpec (askedPath, repo, specRetries, specUnread)
  CodeReview_agent-->>CodeReview: ReadSpec_rounds, readError, spec, specRetries, specSource, specTitle, specUnread
  Note over CodeReview: again: FetchIssues —noReference→ PathGiven
  Note over CodeReview: again: FetchIssues —noneFetched→ PathGiven
  Note over CodeReview: again: FetchIssues —failed→ FetchIssuesStopped
  Note over CodeReview: again: ReadPath —pathUnreadable→ LookInRepo
  Note over CodeReview: again: ReadPath —failed→ ReadPathStopped
  Note over CodeReview: again: LookInRepo —failed→ LookInRepoStopped
  Note over CodeReview: again: ReadSpec —unreadable→ AskSpec
  Note over CodeReview: again: ReadSpec —failed→ ReadSpecStopped
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, standards, standardsFound
  Note over CodeReview: Review
  loop each item of vars.spec == "" ? ["standards"] : ["standards", "spec"]
    CodeReview->>+AxisReview: Reviewers spawns AxisReview (axis, repo, diffCommand, commits, standards, spec)
      AxisReview->>Shared: PublishFailure writes failures/*.md
      AxisReview->>AxisReview_agent: ReviewStandards (axis, commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: ReviewStandards_rounds, report
      AxisReview->>AxisReview_agent: ReviewSpec (axis, commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: ReviewSpec_rounds, report
      AxisReview->>Shared: Publish writes reports/*.md
      Note over AxisReview: again: ReviewStandards —failed→ ReviewStandardsStopped
      Note over AxisReview: again: ReviewSpec —reviewed→ Publish
      Note over AxisReview: again: ReviewSpec —failed→ ReviewSpecStopped
      Note over AxisReview: again: ReviewStandardsStopped —reviewStandardsStopped→ Axis
      Note over AxisReview: again: ReviewSpecStopped —reviewSpecStopped→ Axis
    AxisReview-->>-CodeReview: reported | notReviewed (Reviewers joins)
  end
  Shared-->>CodeReview: Collect reads failures/spec.md
  Shared-->>CodeReview: Collect reads failures/standards.md
  Shared-->>CodeReview: Collect reads reports/spec.md
  Shared-->>CodeReview: Collect reads reports/standards.md
  Note over CodeReview: again: Reviewers —axisMissing→ Collect
  Note over CodeReview: again: ReviewersChildFailed —reviewersChildFailed→ Collect
  Note over CodeReview: Aggregate
  CodeReview->>CodeReview_agent: Summarise (specReport, specState, standardsReport, standardsState)
  CodeReview_agent-->>CodeReview: Summarise_rounds, specCount, specWorst, standardsCount, standardsWorst
  Note over CodeReview: again: Summarise —failed→ SummariseStopped
  Note over CodeReview: again: Pin —badRef→ NotStarted
  Note over CodeReview: again: Pin —emptyDiff→ NotStarted
  Note over CodeReview: again: Spec —pathRead→ FindStandards
  Note over CodeReview: again: Spec —fileFound→ FindStandards
  Note over CodeReview: again: Spec —noSpec→ FindStandards
  Note over CodeReview: again: Spec —specRead→ FindStandards
  Note over CodeReview: again: Spec —stillUnreadable→ FindStandards
  Note over CodeReview: again: Spec —fetchIssuesStopped→ Stopped
  Note over CodeReview: again: Spec —readPathStopped→ Stopped
  Note over CodeReview: again: Spec —lookInRepoStopped→ Stopped
  Note over CodeReview: again: Spec —readSpecStopped→ Stopped
  Note over CodeReview: again: FindStandards —noneDocumented→ Review
  Note over CodeReview: again: FindStandards —failed→ FindStandardsStopped
  Note over CodeReview: again: Review —noReport→ Stopped
  Note over CodeReview: again: FindStandardsStopped —findStandardsStopped→ Stopped
  Note over CodeReview: again: Aggregate —summariseStopped→ Stopped
```

