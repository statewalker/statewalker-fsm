# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2436 lines) into 53 files (14252 lines). 28 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 49 pairs, 18 covering routes; 10 ms)
cases: ok (19 table leaves, 17914 cases, 19 from cases.json; 3964 ms)
  paths-needed: 20 crossings, 20 covered, 0 no path checks; keep 5 of 29 paths: as-given, ask-source-supplied-sets, draft-failed, real-as-given, take-stock-failed
  branches: 6 decision branches, 6 taken by a path
PASS       as-given (published)
PASS       ask-source-supplied-sets (published)
PASS       ask-source-supplied (published)
PASS       cancelled (cancelled)
PASS       create-issues-failed (partlyPublished)
PASS       draft-failed (workStopped)
PASS       draft-stopped (workStopped)
PASS       explore-failed (workStopped)
PASS       explore-revised (published)
PASS       explore-stopped (workStopped)
PASS       gather-failed (workStopped)
PASS       gather-plan-gathered (published)
PASS       gather-revised (published)
PASS       no-material (noMaterial)
PASS       partly-published (partlyPublished)
PASS       published (published)
PASS       quiz-changes-asked-asked-again (published)
PASS       quiz-changes-asked (published)
PASS       setup-needed (setupNeeded)
PASS       take-stock-failed (partlyPublished)
PASS       take-stock-revised (partlyPublished)
PASS       take-stock-stock-taken (partlyPublished)
PASS       take-stock-stopped (partlyPublished)
PASS       work-stopped (workStopped)
PASS       write-files-check-failed (partlyPublished)
PASS       write-files-failed (partlyPublished)
PASS       write-files-revised (published)
PASS       write-files-ticket-failed (partlyPublished)
  unproved  ToTickets: 1 of 49 pair(s) no path's trace takes, each on a covering route: Material/AskSource:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/Setup: setupMissing → the end setupNeeded: sent as setupNeeded
EVENT   ToTickets/AskSource: nothingGiven → the end noMaterial: sent as noMaterial
EVENT   ToTickets/Quiz: dropped → the end cancelled: sent as cancelled
EVENT   ToTickets/Remainder: reported → the end partlyPublished: sent as partlyPublished
EVENT   ToTickets/Stopped: told → the end workStopped: sent as workStopped
```

## Acceptance criteria nothing proves

- `ToTickets`: No parent issue was closed or modified.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 4 | 1 | 0 |
| 1 | results | 3 | 1 | 0 |
| 1 | words | 3 | 1 | 0 |
| 2 | bounds | 2 | 0 | 0 |
| 2 | results | 1 | 1 | 0 |
| 2 | words | 2 | 0 | 0 |

Sent to the writer:

- medium `ToTickets/Draft`: After `changesAsked`, `drafted` is refused while `tickets` equals `sentDraft`. A change request that rightly leaves the tickets as they are (a doubt such as "check that 3 really needs 2", or a different feature slug) is refused until the rounds run out. The run then ends `workStopped` and the breakdown under discussion is never shown again. (it says: "Iterate until the user approves the breakdown.") Suggested: Accept an unchanged breakdown after the user's change request and show it at Quiz again with a note saying why nothing changed.
- medium `ToTickets/CreateIssues`: An issue can be created while its sub-issue link or blocking edge fails on every attempt. The `ticketFailed` check forbids listing it in `published`, so partial.md puts it under "Not published" with no identifier. It stays on the tracker, possibly labelled ready-for-agent and without its blockers, and nothing requires the report to say so. Suggested: Require in the CreateIssues prompt that `publishFailure` name the identifier of a half-made issue and what it still lacks.
- medium `ToTickets/Remainder`: When CreateIssues or WriteFiles stops without a result, for example after its records were refused three times with every issue already created, `published` is set to [] and every approved ticket is listed under "## Not published". The report states as fact something the run does not know, although a closing line advises checking the tracker. Suggested: When `failedTicket` is 0, head the list as "Publication unknown: check the tracker or the files" instead of "Not published".
- low `ToTickets/Draft`: The `integrate` ticket is required to be blocked only by the migrate batches, not by the contract ticket. The "final" integrate-and-verify can therefore be done before the old form is deleted, leaving the contract step after the only point where green is promised. (it says: "let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there") Suggested: Require, in the prompt and the check, that `integrate` is also blocked by the contract ticket of the same refactor and is numbered after it.
- high `ToTickets/CreateIssuesStopped`: If CreateIssues or WriteFiles ends with `failed` or `checkFailed` after creating some or all tickets (a crash mid-list, or records the check refuses three times), this state or WriteFilesStopped sets `published` to []. Remainder then writes "Published: None confirmed" and lists every approved ticket under "Not published", although they may be on the tracker, and their identifiers are reported nowhere. (it says: "tell the user which tickets were published, with their identifiers or paths, which were not, and the error.") Suggested: On these routes, have a step look up the tracker or the files and record what is out before Remainder; at the least, when failedTicket is 0, partial.md should list the tickets as "publication unknown" rather than "Not published".
- medium `ToTickets/Remainder`: partial.md gives each unpublished ticket only its number and title, and the approved `tickets` variable is not among the run's results. After a partial publication, what the user approved for the remainder (what it delivers, criteria, blockers, snippet) is lost, so a later attempt would have to draft it again. (it says: "so that a later attempt publishes only the remainder.") Suggested: Have partial.md write each unpublished ticket in full (delivers, acceptance criteria, blockers, snippet), with the feature slug and parent issue.
- low `ToTickets/DraftStopped`: When Draft gives no result after the user has been through quiz rounds, stopped.md holds only the reason and "No breakdown was approved and no ticket was published". The last proposed breakdown and the user's requested changes are dropped, although DraftStopped receives `tickets` and the run promises to say where the work stands. Suggested: Have DraftStopped put the last breakdown and the changes asked for into `stopped`, so stopped.md keeps them.
- high `ToTickets/Draft`: `Quiz.changesAsked` sends a reason, so `drafted` requires `outputs.tickets != vars.sentDraft`. A change the user asks for that leaves the ticket list identical (another feature slug or folder name, another label, a request the tickets already meet) is refused every time. The rounds run out, and the run ends `workStopped` without showing the breakdown again, even if the writer carried out the change in `feature`. (it says: "Iterate until the user approves the breakdown.") Suggested: Drop the `outputs.tickets != vars.sentDraft` condition for rounds that come from the user's changes (keep it only for check send-backs), so that the breakdown is shown again for the user to judge.
- medium `ToTickets/Gather`: When a reference is given, Gather is told to put the fetched body and comments in material.md, but not what the user said in the conversation about the work (constraints, decisions, how to split it). Draft reads material.md and not `conversation`, so those statements can be lost before the tickets are drafted. (it says: "Work from whatever is already in the conversation context.") Suggested: Tell Gather to record under Request every decision, constraint and instruction in `conversation`, also when a reference is fetched.
- low `ToTickets/Quiz`: A verdict of `approve` with granularity `too coarse` or `too fine` and no change text passes `approved`. The granularity answer is then read by nobody and the tickets are published, although the same contradiction with change text is refused. (it says: "Does the granularity feel right? (too coarse / too fine)") Suggested: Let `approved` also require granularity to be absent or `right`, and say so in its message.
- medium `ToTickets/TakeStock`: CreateIssues applies `label` under the name `triageLabels` gives it, but the new TakeStock state neither reads `triageLabels` nor is told of that mapping, yet counts a ticket as complete only if it carries `label`. Where the tracker's name differs and CreateIssues stops without a result, correctly made issues are reported as incomplete and listed under "Not published". (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise") Suggested: Give TakeStock `triageLabels` as an input and tell it to look for `label` under the name it gives (no label when `none`).
- low `ToTickets/TakeStock`: The `stockTaken` check verifies only identifier, number and title, unlike the CreateIssues and WriteFiles checks. After publishing stops, an issue missing its blocking edges, label or parent link can be accepted into `published`, and partial.md then lists it as done, so a later attempt does not complete it. (it says: "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by" to the blocking issues.") Suggested: Also require in `stockTaken` that each record's label equals `vars.label`, its number of blockers equals that of the ticket's `blockedBy`, and its parent equals `parentIssue` when that is set on a remote tracker.
- medium `ToTickets/TakeStock`: CreateIssues applies `label` under the name `triageLabels` gives it, but TakeStock does not read `triageLabels` and is told to count a ticket complete only when it carries `label`. Where the tracker's name differs, a stock take after a stopped publication finds the created issues incomplete for lacking the label: they are left out of `published`, and partial.md lists them as not published and to be completed. (it says: "so that a later attempt publishes only the remainder.") Suggested: Give TakeStock `triageLabels` as an input and tell it to look for `label` under the name that gives it (no label when it is `none`).
- medium `ToTickets/TakeStock`: CreateIssues applies `label` under the name `triageLabels` gives it, but the new TakeStock is not given `triageLabels` and looks for `label` itself. When publishing stops without a result and the vocabulary maps the label to another name, complete issues are judged to lack it, so partial.md lists them as incomplete and not published. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise") Suggested: Give TakeStock `triageLabels` as an input and tell it to look for `label` under the name the vocabulary gives it (no label when it is `none`).
- low `ToTickets/Quiz`: `changesAsked` appends the user's text with its line breaks to `changes`, which is read as one round per line, and Draft is now told that the last line is the latest request. When a user writes several changes on several lines, Draft takes only the last one as the latest request, so `reply` can leave the others unanswered at the next quiz. Suggested: Replace line breaks in the user's text with spaces or "; " before appending it to `changes`, or mark where each round starts and tell Draft to read the whole last round.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `ToTickets/Breakdown`: A label instruction given at Quiz ("label them needs-triage" or "no label") has nowhere to go. Draft cannot set the label, and CreateIssues and WriteFiles require `p.label == params.ticketLabel`. The tickets either go out with `ready-for-agent` against the instruction, or Draft returns them unchanged, is refused and the run stops. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise") Suggested: Let Draft record a label the user asks for in a variable that defaults to `ticketLabel`, and have the publishing states apply and check that variable.
- medium `ToTickets/Breakdown`: A user who says at the quiz, or earlier in the conversation, to use another label or none is not obeyed: publishing and its checks use only the start parameter `ticketLabel`. An approval then publishes with `ready-for-agent`; a quiz change that asks only about the label leaves `tickets` unchanged, which Draft's check refuses until the run ends as workStopped. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise") Suggested: Keep the label as a run variable, defaulting to ticketLabel, that Gather or Draft can set from the user's instruction, show it at Quiz, publish and check against it, and do not require changed tickets when only the label changed.
- medium `ToTickets/Quiz`: An instruction about the triage label given at the quiz ("label them needs-triage", "no label") is kept only in `changes`, which only Draft reads and which Draft cannot turn into a label. CreateIssues and WriteFiles apply `params.ticketLabel`, and their `published` check enforces it, so the tickets go out with the label the user rejected. (it says: "Apply the `ready-for-agent` triage label unless instructed otherwise") Suggested: Keep the label in a cell that starts from `ticketLabel`, let Draft change it when the user instructs so, show it in the quiz, and have both publishers and their checks use that cell.
- medium `ToTickets/Publish`: When CreateIssues or WriteFiles gives no usable result after every ticket is out, TakeStock can record them all with halfMade "none", yet `stockTaken` always goes to Remainder. The run then ends as partlyPublished, a failure, and partial.md is headed "Partly published" with an empty "Not published" list, although every approved ticket is on the tracker or in its file. (it says: "It ends once every approved ticket is published") Suggested: When the stock take records every approved ticket as complete and halfMade is "none", end the run as published; otherwise go to Remainder.

## Findings

None is open. The compiler dropped 1 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `no-material` | `noMaterial` | the shortest route to the end `noMaterial` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `partly-published` | `partlyPublished` | the shortest route to the end `partlyPublished` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `ask-source-supplied` | `published` | `AskSource` sends `supplied` back to `Gather` twice, the second round with the same answers |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `take-stock-stock-taken` | `partlyPublished` | `TakeStock` sends `stockTaken` back to `Remainder` once |
| `explore-stopped` | `workStopped` | `ExploreStopped` sends `exploreStopped` back to `Stopped` once |
| `draft-stopped` | `workStopped` | `DraftStopped` sends `draftStopped` back to `Stopped` once |
| `take-stock-stopped` | `partlyPublished` | `TakeStockStopped` sends `takeStockStopped` back to `Remainder` once |
| `gather-revised` | `published` | the check sends a malformed answer back once: `Gather`, `Draft`, `CreateIssues` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `write-files-revised` | `published` | the check sends a malformed answer back once: `WriteFiles` |
| `take-stock-revised` | `partlyPublished` | the check sends a malformed answer back once: `CreateIssues`, `TakeStock` |
| `gather-plan-gathered` | `published` | `Gather` sends `planGathered` |
| `gather-failed` | `workStopped` | `Gather` sends `failed` |
| `explore-failed` | `workStopped` | `Explore` sends `failed` |
| `draft-failed` | `workStopped` | `Draft` sends `failed` |
| `create-issues-failed` | `partlyPublished` | `CreateIssues` sends `failed` |
| `write-files-ticket-failed` | `partlyPublished` | `WriteFiles` sends `ticketFailed` |
| `write-files-check-failed` | `partlyPublished` | `WriteFiles` sends `checkFailed` |
| `write-files-failed` | `partlyPublished` | `WriteFiles` sends `failed` |
| `take-stock-failed` | `partlyPublished` | `TakeStock` sends `failed` |
| `ask-source-supplied-sets` | `published` | `AskSource` sets `newReference` where `has(answer.reference)`, `newPlan` where `has(answer.plan)` |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `quiz-changes-asked-asked-again` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers; asked again first (a needed answer left blank): `Quiz` (speculative) |

Notes:
- path ask-source-supplied-sets-2 dropped: not realizable by the generated data (AskSource sends reask, not supplied)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The tickets are published and the first one has no blockers. Does this process go on to implement tickets as they become unblocked, or does it end at publication and leave the work to other agents? | It ends once every approved ticket is published; it does not implement them. The text describes the process as breaking a plan into tickets "published to the configured tracker", and marks them `ready-for-agent` because "the tickets are agent-grabbable by construction". I read the "Work the frontier" line as guidance for whoever picks the tickets up later, not as a further step of this run. | fact | The end published follows CreateIssues.published and WriteFiles.published; the frontier line is in outOfScope. |
| `i2` | A run starts and no issue tracker or triage labels have been configured. After telling the user to run the setup, does the run end there, or wait and continue once setup is done? | It ends there, before any drafting, reporting that setup is needed. The user runs the setup and starts a new run. The text says only to "tell the user to run `/setup-matt-pocock-skills`"; ending there is common practice, not stated in the text. | fact | Setup.setupMissing leads to the end setupNeeded, before any other step. |
| `i3` | The user passes an issue URL that cannot be fetched, or passes nothing and the conversation holds no plan to break down. Does the run stop, or ask the user for the material? | Ask the user for a working reference or the plan itself, saying what could not be fetched, and continue once it arrives. Never draft tickets from a guess at the content. If the user has nothing to give, end with nothing published. This is practice, not text. | fact | Gather.notFound opens AskSource; supplied returns to Gather, nothingGiven ends noMaterial. |
| `i4` | The user has asked for changes to the breakdown five times and still has not approved it. Is there a limit on rounds, and what happens when it is reached? | There is no limit. Each round of changes produces a revised breakdown that is shown again, until the user approves or calls it off: "Iterate until the user approves the breakdown." | fact | Quiz.changesAsked returns to Draft with no bound. |
| `i5` | On seeing the breakdown, the user says to drop the whole thing, or never answers. How does the run end? | If the user drops it, the run ends as cancelled with nothing published. If the user does not answer, the run stays waiting and publishes nothing, because silence is not approval and only "the approved tickets" are published. The cancel path is practice, not text. | fact | Quiz.dropped ends cancelled; Quiz has no deadline. |
| `i6` | The user asks for a change that breaks the slicing rules, such as one ticket for all the schema work and another for all the UI. Who has the last word? | The user. The agent says once, in the next round, which slicing rule the change breaks and what it costs, and then publishes the user's version if they approve it. The process exists to produce a breakdown the user approves ("Iterate until the user approves the breakdown"), so their informed choice stands. | assume | Draft's brief and check: brokenRules and warning; Quiz shows the warning. |
| `i7` | Four of seven tickets are published to the tracker and the fifth fails. What happens to the four, and how does the run end? | Keep the four; do not delete or close them. Before retrying the fifth, check the tracker to see whether it was in fact created, so that no duplicate is made, then retry once. If it still fails, stop publishing, since later tickets may depend on it. End as partly published, listing the published tickets with their identifiers and the unpublished ones, so that a later attempt publishes only the remainder. | assume | CreateIssues and WriteFiles look for the ticket before trying it again and stop at the one that keeps failing; Remainder writes partial.md and ends partlyPublished. The single retry is replaced by the later answer cycle-unbounded:ToTickets.loops: three attempts in all. |
| `cycle-unbounded:ToTickets.loops` | Where → CreateIssues → WriteFiles → Retry can repeat with no person in it and no bound: how many times, and what then? | This is practice, not text: the text sets no retry limit. Publishing goes through the approved tickets once each, in dependency order, so that repetition ends when the list is done. Retry a failed write or issue creation at most twice more (3 attempts in total), first checking whether the ticket already exists so no duplicate is made. If it still fails, stop publishing (later tickets may be blocked by the failed one) and tell the user which tickets were published, with their identifiers or paths, which were not, and the error. | fact | The loop through Retry is gone: CreateIssues and WriteFiles go through the tickets once, each tried up to publishAttempts (3) times; their check on ticketFailed asks for that count; it leads to Remainder, whose partial.md lists published, unpublished and the error. Where publishing stops without a result, TakeStock looks up what is out first. |

## Outside systems and their fakes

- tracker: The configured issue tracker (GitHub, Linear, …). Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The repository the tickets are about, with its glossary and ADRs. Fake: a git repository in `fixtures/shop`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- When an agent gives no usable result before publishing, the run ends workStopped with a note: The source does not say; the user is waiting for the breakdown. (source: "(engine) an agent that gives no usable answer")
- The three attempts are counted for each ticket, not for the whole run: The owner speaks of retrying a failed write or issue creation; this later answer replaces the single retry of answer i7. (source: "(assumed) owner's answer cycle-unbounded:ToTickets.loops")

## Out of scope

- Working the frontier of published tickets: The owner says the run ends at publication; the line guides whoever picks the tickets up. (source: "Work the **frontier**: any ticket whose blockers are all done.")
- Running the setup itself: It is another skill; this run only tells the user to run it. (source: "/setup-matt-pocock-skills")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Gather` | ticket writer | normal | medium | `issueGathered`, `planGathered`, `notFound` |
| `ToTickets/Explore` | ticket writer | normal | medium | `explored` |
| `ToTickets/Draft` | ticket writer | big | high | `drafted` |
| `ToTickets/CreateIssues` | ticket writer | normal | medium | `published`, `ticketFailed` |
| `ToTickets/WriteFiles` | ticket writer | normal | medium | `published`, `ticketFailed` |
| `ToTickets/TakeStock` | ticket writer | small | low | `stockTaken` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2436 lines of JSON; 1 process(es), 19 leaves (6 agent), 23 states with composites;
- library: 53 generated files, 14252 lines; 28 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  Note over ToTickets: Material
  ToTickets->>ToTickets_agent: Gather (material.md, conversation, newPlan, newReference, reference, repo, trackerGuide)
  ToTickets_agent-->>ToTickets: material.md, Gather_rounds, missingNote, parentIssue
  ToTickets->>role_user: AskSource: asks askSource
  role_user-->>ToTickets: answers askSource
  Note over ToTickets: again: Gather —failed→ GatherStopped
  Note over ToTickets: again: AskSource —supplied→ Gather
  ToTickets->>ToTickets_agent: Explore (code.md, material.md, repo)
  ToTickets_agent-->>ToTickets: code.md, Explore_rounds
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (code.md, material.md, brokenRules, changes, codebaseNotes, ticketLabel, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, acceptedTickets, brokenRules, feature, label, reply, tickets, warning
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Draft —failed→ DraftStopped
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  Note over ToTickets: Publish
  ToTickets->>ToTickets_agent: CreateIssues (feature, label, parentIssue, publishAttempts, repo, tickets, trackerGuide, triageLabels)
  ToTickets_agent-->>ToTickets: CreateIssues_rounds, attempts, failedTicket, halfMade, publishFailure, published
  ToTickets->>ToTickets_agent: WriteFiles (feature, label, parentIssue, publishAttempts, repo, tickets)
  ToTickets_agent-->>ToTickets: WriteFiles_rounds, attempts, failedTicket, halfMade, publishFailure, published
  ToTickets->>ToTickets_agent: TakeStock (feature, label, parentIssue, repo, tickets, tracker, trackerGuide, triageLabels)
  ToTickets_agent-->>ToTickets: TakeStock_rounds, halfMade, published
  Note over ToTickets: again: CreateIssues —failed→ CreateIssuesStopped
  Note over ToTickets: again: WriteFiles —failed→ WriteFilesStopped
  Note over ToTickets: again: WriteFilesStopped —writeFilesStopped→ TakeStock
  Note over ToTickets: again: TakeStock —failed→ TakeStockStopped
  Note over ToTickets: again: Material —planGathered→ Explored
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: Explore —failed→ ExploreStopped
  Note over ToTickets: again: Breakdown —draftStopped→ Stopped
  Note over ToTickets: again: ExploreStopped —exploreStopped→ Stopped
  Note over ToTickets: again: Publish —stockTaken→ Remainder
  Note over ToTickets: again: Publish —takeStockStopped→ Remainder
```

