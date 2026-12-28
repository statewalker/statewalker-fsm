# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2624 lines) into 60 files (17087 lines). 35 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 51 pairs, 18 covering routes; 20 ms)
cases: ok (19 table leaves, 18914 cases, 23 from cases.json; 4303 ms)
  paths-needed: 29 crossings, 29 covered, 0 no path checks; keep 5 of 36 paths: as-given, ask-rounds-bound, gather-failed, real-as-given, retry-issue-again-where-issue-tracker
  branches: 9 decision branches, 9 taken by a path
PASS       as-given (published)
PASS       ask-rounds-bound (nothingToBreakDown)
PASS       ask-source-supplied-sets (published)
PASS       called-off (calledOff)
PASS       draft-failed (workStopped)
PASS       draft-stopped (workStopped)
PASS       explore-check-failed (published)
PASS       explore-failed (published)
PASS       explore-revised (published)
PASS       file-retries-bound (published)
PASS       file-retries-twice (published)
PASS       gather-failed (workStopped)
PASS       gather-gathered-plan (published)
PASS       gather-revised (published)
PASS       issue-retries-twice (published)
PASS       not-configured (notConfigured)
PASS       nothing-to-break-down (nothingToBreakDown)
PASS       partly-published (partlyPublished)
PASS       publish-issues-check-failed (published)
PASS       publish-issues-failed (published)
PASS       publish-issues-revised (published)
PASS       published (published)
PASS       quiz-approved-sets (published)
PASS       quiz-changes-asked (published)
PASS       resume-left-partly (partlyPublished)
PASS       resume-partly-published-sets (partlyPublished)
PASS       resume-resumed-sets (published)
PASS       retry-issue-again-where-issue-tracker (published)
PASS       retry-issue-again (published)
PASS       setup-unconfigured-arm-1 (notConfigured)
PASS       setup-unconfigured-arm-2 (notConfigured)
PASS       setup-unconfigured-arm-3 (notConfigured)
PASS       work-stopped (workStopped)
PASS       write-files-check-failed (published)
PASS       write-files-failed (published)
  unproved  ToTickets: 3 of 51 pair(s) no path's trace takes, each on a covering route: Gathering/AskSource:reask, Breakdown/Quiz:reask, Resume:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/Advise: advised → the end notConfigured: sent as notConfigured
EVENT   ToTickets/Gather: stillNothing → the end nothingToBreakDown: sent as nothingToBreakDown
EVENT   ToTickets/AskSource: notSupplied → the end nothingToBreakDown: sent as nothingToBreakDown
EVENT   ToTickets/Resume: leftPartly → the end partlyPublished: sent as partlyPublished
EVENT   ToTickets/Tell: told → the end workStopped: sent as workStopped
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 4 | 2 | 0 |
| 1 | results | 7 | 0 | 0 |
| 1 | words | 2 | 1 | 0 |
| 2 | bounds | 1 | 3 | 0 |
| 2 | results | 3 | 1 | 0 |
| 2 | words | 0 | 1 | 0 |

Sent to the writer:

- high `ToTickets/Gather`: The start reference cannot be fetched and, when asked, the user gives the plan itself. `givenReference` is then "", so the prompt's "else reference" sends Gather back to the broken reference and says to return nothingFound when a reference cannot be fetched; with `askRounds` at 1 the run ends nothingToBreakDown although the user supplied the plan. (it says: "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments.") Suggested: Say in the Gather prompt that when `givenPlan` is set and `givenReference` is empty, the start `reference` is not fetched again and the work is taken from `givenPlan`.
- medium `ToTickets/PublishIssues`: The `refused` event also requires `parentAfter == parentSnapshot`. When the tracker refuses a ticket and the parent cannot be read back either (outage, expired login, rate limit), the refusal is never accepted: no retry is counted, `published` falls back to `acceptedPublished` (empty on a first try), so tickets already created are listed as not published and the tracker's error is replaced by "its answers did not pass the check". (it says: "Four of nine approved tickets are published, then the tracker refuses the fifth.") Suggested: Drop the `parentAfter` condition from the `refused` event and keep it on `published` only.
- low `ToTickets/Partial`: After PublishIssues or WriteFiles stops without an accepted record, `published` is the last accepted list, often empty, and partial.md puts every other ticket under "Not published", although the stopped agent may have created them. The user who chooses to stop is told they are absent, with only the appended "Look on the tracker" line to say otherwise. Suggested: Head that list "Not confirmed as published" in the partial.md template.
- low `ToTickets/PublishIssues`: The label check also passes any `p.label` that is a substring of `triageLabels`, including another label of the vocabulary or an empty string. A run that applies `needs-triage`, or the default although the user chose another label at approval, still ends published; WriteFiles has the same condition. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise; the tickets are agent-grabbable by construction.") Suggested: Require `p.label == vars.label` in both publishing checks, with the tracker's spelling settled into `label` before publishing.
- high `ToTickets/Gather`: The start reference cannot be fetched, the run asks once, and the user gives the plan itself. Gather is told "When givenReference is set use it, else reference" and to return nothingFound if a reference cannot be fetched, so it fetches the dead reference again. With askRounds already 1, the run ends nothingToBreakDown and the supplied plan is never broken down. (it says: "ask once for a working reference or the plan itself. If there is still nothing, end with nothing drafted or published.") Suggested: Tell Gather that once the user has given givenPlan or givenReference, the start reference is no longer fetched, and that a given plan is enough to write plan.md.
- high `ToTickets/PublishIssues`: Any real tracker is `trackerKind == tracker`, yet Gather and PublishIssues are told to reach it with `gh`, refs are to be written as `#41`, and an existing source issue must start with `#`. In a project configured for Linear or another non-GitHub tracker, the source issue cannot be read and the tickets cannot be published there as configured. (it says: "**A real issue tracker (GitHub, Linear, …)** → publish one issue per ticket in dependency order (blockers first)") Suggested: Pass the configured tracker's own operations (its tracker doc) to Gather and PublishIssues instead of fixing `gh`, and accept that tracker's identifier form.
- medium `ToTickets/PublishIssues`: Both `published` and `refused` pass only if parentAfter equals the snapshot taken at Gather. If someone else relabels or renames the parent during the quiz, which may wait for days, or the tracker is down so it cannot be read back, every honest answer fails the check. PublishIssuesStopped then drops the created issues' identifiers, and each resume fails the same way. (it says: "Do NOT close or modify any parent issue.") Suggested: Snapshot the parent again just before publishing, do not require the read-back on `refused`, and report an outside change to the parent instead of refusing the record.
- medium `ToTickets/Partial`: After PublishIssues or WriteFiles gives no accepted answer (a crash, or three refused answers) with issues or files already created, `published` is reset to the last accepted list, often empty. partial.md then says "None confirmed" and lists the created tickets under "Not published". The user who stops there is told tickets are not there when they are; only the error line hints to look. (it says: "listing which tickets are published (with their identifiers), which are not, and the tracker's error") Suggested: On the stopped routes, head that list "Not confirmed, may already exist", or have a step read the tracker or folder and record what is there before partial.md is written.
- medium `ToTickets/PublishIssues`: The shared integration branch exists only in the `sharedBranch` and `kind` fields. Neither the quiz nor the ticket text written by PublishIssues or WriteFiles carries it, and Draft is not told to put it in delivers or criteria. An agent grabbing a migrate batch does not know to work on the shared branch, or that green is promised only at the integrate ticket. (it says: "let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there.") Suggested: Have both publish prompts, and the quiz list, state for each sharedBranch ticket that it lands on the refactor's integration branch and that green is promised only at the integrate ticket.
- medium `ToTickets/PublishIssues`: An issue can be created and then fail at its blocking link, sub-issue link or label. On retry the prompt says to create only those not created, and the check reads only the returned record. The run can end published while that issue lacks its native edge, parent link or label. (it says: "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by" to the blocking issues. If the source was an existing issue, make each ticket its sub-issue") Suggested: Tell PublishIssues to read back every existing ticket issue and add any missing blocking link, sub-issue link or label before recording it as published.
- low `ToTickets/PublishIssues`: The label check is `p.label == vars.label || params.triageLabels.contains(p.label)`, a substring test. An empty label, or another label of the vocabulary such as a needs-triage one, passes, so the run can end published with tickets not marked ready. WriteFiles has the same test. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise") Suggested: Require a non-empty label equal to vars.label, or to the tracker's exact spelling of it taken from the vocabulary as a whole entry.
- high `ToTickets/Gathering/Gather`: The start `reference` cannot be fetched and the user answers AskSource with only the plan, so `givenReference` is "". The Gather prompt then falls back to the broken `reference` ("When givenReference is set use it, else reference") and says to return nothingFound if a reference cannot be fetched. As `askRounds` is already 1, the run ends nothingToBreakDown and the plan the user just gave is thrown away. (it says: "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments.") Suggested: In prompts/Gather.md, say that once givenPlan or givenReference is set, the start `reference` that failed is not fetched or counted, and a given plan alone is enough to write plan.md.
- medium `ToTickets/Breakdown/Quiz`: A user picks `approve` and writes a change beside it, such as "merge 2 and 3" in mergeSplit, or a correction of the shown assumption in note ("Assumed, correct it if wrong"). The `approved` event publishes the unchanged tickets, and the publishers follow `approvalNote` only where it says how to publish, so the change is never made. Neither the message nor the fields say that a correction needs `change`. (it says: "Iterate until the user approves the breakdown.") Suggested: Say in the Quiz message and the verdict field that any correction to the tickets or an assumption needs `change`, and that text sent with `approve` only affects how publishing is done.
- low `ToTickets/Partial`: A ticket whose issue was created but whose blocking edge, sub-issue link or label was then refused is left out of `published`, and because `listConfirmed` is true partial.md lists it under "Not published". A user who stops and creates it by hand then makes a duplicate. Suggested: In partial.md, mark the ticket numbered `failedTicket` as possibly on the tracker but incomplete, to be looked up before it is created.
- high `ToTickets/Gather, ToTickets/PublishIssues`: The tracker finding (results.2) is only half put right: both prompts now say to operate the tracker as trackerDoc says, but both still end with "Reach the tracker with the `gh` command (Bash). The configured issue tracker." In a Linear or other non-GitHub project the agent holds two contradicting orders, and one that follows the last cannot read the source issue or publishes outside the configured tracker. (it says: "**A real issue tracker (GitHub, Linear, …)** → publish one issue per ticket in dependency order (blockers first)") Suggested: Remove the closing `gh` line from both prompts, or make it say that `gh` applies only where trackerDoc is empty.
- medium `ToTickets/PublishIssues`: An issue can be created and then fail at its blocking link, sub-issue link or label. The step records only complete tickets and returns refused, and no instruction asks it to name the half-made issue. After the retries, partial.md has listConfirmed true and lists that ticket under "Not published" without its identifier, so a user who finishes by hand creates a duplicate. Suggested: Tell PublishIssues to name in trackerError the identifier of every issue that exists but is not recorded as published, and what it lacks.
- low `ToTickets/PublishIssues`: parentBefore is now read afresh on every attempt and is not required on a refusal, so a change that an earlier, refused or stopped attempt made to the parent becomes the new baseline and parentNote says `none`. The prompt also orders any note of a difference to say "that it was not you", whether or not that is known, and the check then lets the run end published. (it says: "Do NOT close or modify any parent issue.") Suggested: Keep the first parentBefore across retries and resumes and compare against it, and have parentNote state what changed without asserting who changed it.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `ToTickets/PublishIssues`: `parentSnapshot` is taken once at Gather, but the quiz may wait for days. If someone else then relabels, retitles or closes the parent, both `published` and `refused` fail `parentAfter == parentSnapshot`, so the run lands in Partial with no new ticket confirmed although issues may all exist, and every resume fails the same way because the snapshot is never read again. (it says: "Do NOT close or modify any parent issue.") Suggested: Read the parent's snapshot again when publishing starts and on each resume, before anything is created, and compare `parentAfter` with that reading.
- medium `ToTickets/Draft`: Once any broken rule has been named (`rulesNamed` non-empty), every later revision skips all the prefactor-first and expand–contract checks, including rules the user never asked to break. For example, after the user insisted on an oversized ticket, a later rename round can drop a contract's blocker on a migrate batch with `brokenRules` "none", and the check passes it on to be approved and published. (it says: "Finally contract: delete the old form once no caller remains, in a ticket blocked by every migrate batch.") Suggested: Record which structural rules the user's changes broke and exempt only those checks, keeping the others in force in every round.
- medium `ToTickets/Breakdown/Draft`: `changes` holds only the latest round, and Draft does not read the previous `assumptions`. After the user corrects an assumption in one round and asks for something else in the next, Draft sees plan.md still leaving the decision open and can state or apply the old assumption again. A publishing instruction written in a change round also never reaches PublishIssues or WriteFiles, which read only `approvalNote`. (it says: "Iterate until the user approves the breakdown.") Suggested: Keep an accumulated record of the user's change requests and corrections across rounds, and have Draft (with the previous `assumptions`) and the publishers read it.
- medium `ToTickets/PublishIssues`: `parentBefore` is now read afresh on every visit, so after a refusal, a Resume or an answer the check sent back, the baseline already holds any change an earlier call made to the parent, and the run ends published with `parentNote` none. The prompt also tells the agent to write that a change "was not you", and the check passes any note other than none, so a parent the agent itself closed or relabelled is reported as changed by someone else. (it says: "Do NOT close or modify any parent issue.") Suggested: Keep the first `parentBefore` read before anything was created, carry it across visits and compare against it, and have `parentNote` say truthfully who made the change, the agent included.
- medium `ToTickets/PublishIssues`: `refused` no longer checks or stores anything about the parent, its parent outputs are marked "Only with `published`", and PublishIssuesStopped sets `parentNote` to empty. A parent closed or modified during a publishing that ends partly published is therefore never reported, in `parentNote` or in partial.md. (it says: "Do NOT close or modify any parent issue.") Suggested: Have `refused` return `parentNote` (including "could not be read back") without making acceptance depend on it, and show it, or that the parent was not checked, in partial.md.
- medium `ToTickets/PublishIssues`: Both publishing checks now demand `p.label == vars.label`, but the tracker's spelling is never settled into `label` and an instruction in `approvalNote` cannot change it. If the user types `Ready-For-Agent` where GitHub has `ready-for-agent`, or approves with the note "apply no label", a truthful record fails after the issues exist, the run goes to Partial with them as not confirmed, and Resume fails the same way. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise; the tickets are agent-grabbable by construction.") Suggested: Before publishing, settle `label` to the tracker's own spelling, or to none when the user asked for no label (from the quiz or its note), and check against that settled value.
- medium `ToTickets/PublishIssues`: The label fix removed triageLabels from both publishing steps, so `label` is now only the user's word or readyLabel, whose default is `ready-for-agent`. Where the vocabulary spells the ready label differently and the starter passes triageLabels but not readyLabel, nothing maps one to the other: the agent is told to apply `ready-for-agent` exactly as spelled, and the check demands it. WriteFiles writes the same literal as Status. (it says: "The issue tracker and triage label vocabulary should have been provided to you.") Suggested: Resolve `label` from the vocabulary before publishing (give the step triageLabels and accept only the whole entry that means ready-for-agent), keeping the equality check against that resolved value.
- medium `ToTickets/Resume`: The change dropped `params.triageLabels.contains(p.label)`, so both publishing checks now accept only `p.label == vars.label`, and only the Quiz `label` field sets that. If the tracker refuses the label and the user writes another one in the Resume comment (or in the approve `note`, described as "how to publish"), the publisher follows it, but the honest record fails the check and can end in PublishIssuesStopped or WriteFilesStopped with tickets already created. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise") Suggested: Give the Resume form a `label` field that sets `label` (tickets already published are then relabelled), and say on both forms that a different label is given only in that field.

## Findings

None is open. The compiler dropped 1 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `not-configured` | `notConfigured` | the shortest route to the end `notConfigured` |
| `nothing-to-break-down` | `nothingToBreakDown` | the shortest route to the end `nothingToBreakDown` |
| `called-off` | `calledOff` | the shortest route to the end `calledOff` |
| `partly-published` | `partlyPublished` | the shortest route to the end `partlyPublished` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `ask-rounds-bound` | `nothingToBreakDown` | loop `askRounds` taken 1 time(s), then `nothingToBreakDown` |
| `file-retries-bound` | `published` | loop `fileRetries` taken 2 time(s), then `retriesSpent` |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `retry-issue-again` | `published` | `Retry` sends `issueAgain` back to `PublishIssues` once |
| `draft-stopped` | `workStopped` | `DraftStopped` sends `draftStopped` back to `Tell` once |
| `gather-revised` | `published` | the check sends a malformed answer back once: `Gather`, `Draft`, `WriteFiles` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `publish-issues-revised` | `published` | the check sends a malformed answer back once: `PublishIssues` |
| `gather-gathered-plan` | `published` | `Gather` sends `gatheredPlan` |
| `gather-failed` | `workStopped` | `Gather` sends `failed` |
| `explore-check-failed` | `published` | `Explore` sends `checkFailed` |
| `explore-failed` | `published` | `Explore` sends `failed` |
| `draft-failed` | `workStopped` | `Draft` sends `failed` |
| `publish-issues-check-failed` | `published` | `PublishIssues` sends `checkFailed` |
| `publish-issues-failed` | `published` | `PublishIssues` sends `failed` |
| `write-files-check-failed` | `published` | `WriteFiles` sends `checkFailed` |
| `write-files-failed` | `published` | `WriteFiles` sends `failed` |
| `resume-left-partly` | `partlyPublished` | `Resume` sends `partlyPublished` (`leftPartly`), declined |
| `setup-unconfigured-arm-1` | `notConfigured` | `Setup` sends `unconfigured` by the arm 1 of its condition: `params.trackerKind == "none"` |
| `setup-unconfigured-arm-2` | `notConfigured` | `Setup` sends `unconfigured` by the arm 2 of its condition: `trim(params.triageLabels) == ""` |
| `setup-unconfigured-arm-3` | `notConfigured` | `Setup` sends `unconfigured` by the arm 3 of its condition: `(params.trackerKind == "tracker" && trim(params.trackerRepo) == "")` |
| `ask-source-supplied-sets` | `published` | `AskSource` sets `givenReference` where `has(answer.reference)`, `givenPlan` where `has(answer.plan)` |
| `quiz-approved-sets` | `published` | `Quiz` sets `label` where not `has(answer.label) && trim(answer.label) != ""` |
| `resume-resumed-sets` | `published` | `Resume` sets `resumeNote` where `has(answer.comment)` |
| `resume-partly-published-sets` | `partlyPublished` | `Resume` sets `resumeNote` where `has(answer.comment)` |
| `issue-retries-twice` | `published` | loop `issueRetries` taken twice, then left before its bound |
| `file-retries-twice` | `published` | loop `fileRetries` taken twice, then left before its bound |
| `retry-issue-again-where-issue-tracker` | `published` | `Retry` sends `issueAgain`, then `Where` sends `issueTracker` |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |

Notes:
- path ask-source-supplied-sets-2 dropped: not realizable by the generated data (AskSource sends reask, not supplied)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | All approved tickets are published, and the first two have no blockers. Does the run end there, or does it go on to implement the tickets in frontier order? | The run ends once every approved ticket is published with its blocking edges. Implementing them is not part of this process: its purpose is to break work into tickets "published to the configured tracker", and they are "agent-grabbable" for whoever picks them up. Reading "Work the frontier" as guidance for that later work is practice, since the text does not say who works it. | fact | The end published follows the last ticket; outOfScope holds the frontier. |
| `i2` | A user starts the process in a project where no tracker or triage labels have been configured. After they are told to run the setup, does the run end, or wait and continue once setup is done? | The run ends before any drafting, telling the user to run /setup-matt-pocock-skills. The user starts a new run after setup. The text says "If not, tell the user to run `/setup-matt-pocock-skills`"; ending there rather than waiting is practice, not text. | fact | Setup.unconfigured, Advise, the end notConfigured. |
| `i3` | The user passes an issue URL that cannot be fetched, or passes nothing and the conversation holds no plan to break down. What happens? | Say what could not be fetched, or that there is nothing to break down, and ask once for a working reference or the plan itself. If there is still nothing, end with nothing drafted or published. Never draft from a guess at what an unreadable issue said. This is practice, not text. | fact | Gather.nothingFound, AskSource, the loop askRounds, the end nothingToBreakDown. |
| `i4` | The spec leaves a product decision open that changes how the work splits, for example whether old data is migrated. Does the run stop to ask the user before drafting, or draft on an assumption? | Draft on a clearly stated assumption and show it with the breakdown, so the user settles it in the quiz, with no separate stop before drafting. The quiz already collects the user's corrections before anything is published, so an extra gate adds little. | assume | Draft writes assumptions; Quiz shows them. |
| `i5` | The user has sent the breakdown back several times and still does not approve it. Is there a limit on rounds, and can the user call the whole thing off? | There is no limit on rounds ("Iterate until the user approves the breakdown"). Each round revises the breakdown and shows it again. The user can call it off in any round, and the run then ends with nothing published; calling it off is practice, not text. | fact | Quiz.changesAsked goes to Draft without a bound; Quiz.calledOff ends calledOff. |
| `i6` | The breakdown is presented and the user does not answer for days. Does the run keep waiting, end, or publish? | It keeps waiting. Silence is not approval: "Iterate until the user approves the breakdown" and "Publish the approved tickets". Having no timeout is practice, not text. | fact | Quiz has no deadline. |
| `i7` | In the quiz the user asks for a change that breaks the slice rules, such as merging three tickets into one too large for a single context window, or splitting off a database-only ticket. Who has the last word? | The user has the last word. Name the broken rule once, with its consequence, when showing the revised breakdown; if the user still approves, publish it as approved. This fits the process's purpose because the user's approval is the gate to publishing. | assume | Draft writes brokenRules, Quiz shows it, rulesNamed keeps it from being named again. |
| `i8` | Four of nine approved tickets are published, then the tracker refuses the fifth. What happens to the run and to the four already there? | Keep the four published tickets. Retry the fifth once, first checking that it was not in fact created, so nothing is duplicated. If it fails again, stop publishing and end as partly published, listing which tickets are published (with their identifiers), which are not, and the tracker's error. Do not publish later tickets past the failure, because publishing goes in dependency order. | assume | PublishIssues.refused and WriteFiles.refused, Partial, the end partlyPublished; the later answer on the retry bound replaces its single retry by two. |
| `cycle-unbounded:ToTickets.loops` | Where → PublishIssues → WriteFiles → Retry can repeat with no person in it and no bound: how many times, and what then? | The text sets no retry limit; this is practice, not text. Publishing goes through the approved tickets once each, in dependency order (blockers first), so normal progress is bounded by the number of tickets. Retry a failed publish or file write at most 2 more times (3 attempts in total), first checking that the ticket was not already created, so no duplicate is made. If it still fails, stop publishing and tell the user which tickets were published (with their identifiers or file paths), which were not, and the error. The user decides whether to fix the cause and resume with only the unpublished tickets. | fact | The loops issueRetries and fileRetries (bound 2) on Retry; retriesSpent leads to Partial, then the form Resume; the briefs of PublishIssues and WriteFiles look first whether a ticket exists. |

## Outside systems and their fakes

- tracker: The configured issue tracker, whichever it is. The command named for it here holds only for GitHub: where trackerDoc describes another tracker, use that tracker's own commands and never this one. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's code, with its glossary and ADRs; local tickets are written into it. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `codebase`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The two retries are counted for each refused ticket, not for the whole run; resuming gives a ticket its retries again.: The owner bounds a failed publish or write, and progress by the number of tickets. (source: "publish one issue per ticket in dependency order")

## Out of scope

- Working the frontier: implementing any ticket whose blockers are done.: The owner: the run ends once the tickets are published; this guides whoever picks them up. (source: "Work the **frontier**: any ticket whose blockers are all done.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Gather` | ticket writer | normal | medium | `gatheredIssue`, `gatheredPlan`, `nothingFound` |
| `ToTickets/Explore` | ticket writer | normal | medium | `mapped` |
| `ToTickets/Draft` | ticket writer | big | high | `drafted` |
| `ToTickets/PublishIssues` | ticket writer | normal | medium | `published`, `refused` |
| `ToTickets/WriteFiles` | ticket writer | normal | medium | `published`, `refused` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2624 lines of JSON; 1 process(es), 19 leaves (5 agent), 23 states with composites;
- library: 60 generated files, 17087 lines; 35 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  Note over ToTickets: Gathering
  ToTickets->>ToTickets_agent: Gather (plan.md, askRounds, conversation, givenPlan, givenReference, reference, trackerDoc, trackerRepo, triageLabels)
  ToTickets_agent-->>ToTickets: plan.md, Gather_rounds, acceptedGatherNote, askRounds, gatherNote, parentBefore, sourceIssue
  ToTickets->>role_user: AskSource: asks askSource
  role_user-->>ToTickets: answers askSource
  Note over ToTickets: again: Gather —failed→ GatherStopped
  Note over ToTickets: again: AskSource —supplied→ Gather
  ToTickets->>ToTickets_agent: Explore (codebase.md, plan.md, codebase)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, plan.md, changes, codebase, codebaseNotes, feature, rulesNamed, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, assumptions, brokenRules, feature, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Draft —failed→ DraftStopped
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  Note over ToTickets: Publishing
  ToTickets->>ToTickets_agent: WriteFiles (acceptedPublished, approvalNote, codebase, failedTicket, feature, fileRetries, label, lastRetried, published, resumeNote, tickets, trackerError, unfinished)
  ToTickets_agent-->>ToTickets: WriteFiles_rounds, acceptedFailedTicket, acceptedPublished, failedTicket, fileRetries, listConfirmed, parentNote, published, trackerError, unfinished
  ToTickets->>ToTickets_agent: PublishIssues (acceptedPublished, approvalNote, failedTicket, issueRetries, label, lastRetried, parentBefore, published, resumeNote, sourceIssue, tickets, trackerDoc, trackerError, trackerRepo, unfinished)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, acceptedFailedTicket, acceptedPublished, failedTicket, issueRetries, listConfirmed, parentAfter, parentNote, published, trackerError, unfinished
  Note over ToTickets: again: WriteFiles —failed→ WriteFilesStopped
  Note over ToTickets: again: PublishIssues —refused→ Retry
  Note over ToTickets: again: PublishIssues —failed→ PublishIssuesStopped
  Note over ToTickets: again: Retry —fileAgain→ WriteFiles
  Note over ToTickets: again: Retry —issueAgain→ PublishIssues
  ToTickets->>role_user: Resume: asks resume
  role_user-->>ToTickets: answers resume
  Note over ToTickets: again: Gathering —gatheredPlan→ Look
  Note over ToTickets: again: Explore —mapped→ Breakdown
  Note over ToTickets: again: Explore —checkFailed→ Breakdown
  Note over ToTickets: again: Explore —failed→ Breakdown
  Note over ToTickets: again: Breakdown —draftStopped→ Tell
  Note over ToTickets: again: Publishing —publishIssuesStopped→ Partial
  Note over ToTickets: again: Publishing —writeFilesStopped→ Partial
  Note over ToTickets: again: Resume —resumed→ Publishing
```

