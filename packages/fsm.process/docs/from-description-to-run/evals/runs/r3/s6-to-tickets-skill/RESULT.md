# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1582 lines) into 51 files (8406 lines). 24 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 44 pairs, 19 covering routes; 15 ms)
cases: ok (15 table leaves, 4918 cases, 22 from cases.json; 1611 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 2 of 25 paths: as-given, real-as-given
  branches: 9 decision branches, 9 taken by a path
PASS       as-given (published)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       explore-revised (published)
PASS       failed (failed)
PASS       fetch-source-check-failed (noSource)
PASS       fetch-source-document-read (published)
PASS       fetch-source-failed (noSource)
PASS       fetch-source-revised (published)
PASS       fetch-source-source-missing (noSource)
PASS       fetch-source-tracker-down (noSource)
PASS       no-source (noSource)
PASS       not-published (notPublished)
PASS       publish-files-check-failed (notPublished)
PASS       publish-files-failed (notPublished)
PASS       publish-files-revised (published)
PASS       publish-issues-check-failed (notPublished)
PASS       publish-issues-failed (notPublished)
PASS       publish-issues-issues-held-back (notPublished)
PASS       publish-issues-tracker-down (notPublished)
PASS       published (published)
PASS       quiz-changes-asked-asked-again (published)
PASS       quiz-changes-asked (published)
PASS       setup-needed (setupNeeded)
  unproved  ToTickets: 2 of 44 pair(s) no path's trace takes, each on a covering route: Breakdown/DraftTickets:failed, Breakdown/DraftTickets:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/Configured: setupMissing → the end setupNeeded: sent as setupNeeded
EVENT   ToTickets/SourceGiven: nothingGiven → the end noSource: sent as noSource
EVENT   ToTickets/PublishFiles: filesHeldBack → the end notPublished: sent as notPublished
EVENT   ToTickets/FetchSourceStopped: fetchSourceStopped → the end noSource: sent as noSource
EVENT   ToTickets/PublishFilesStopped: publishFilesStopped → the end notPublished: sent as notPublished
EVENT   ToTickets/PublishIssuesStopped: publishIssuesStopped → the end notPublished: sent as notPublished
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `no-source` | `noSource` | the shortest route to the end `noSource` |
| `not-published` | `notPublished` | the shortest route to the end `notPublished` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `DraftTickets` twice, the second round with the same answers |
| `fetch-source-revised` | `published` | the check sends a malformed answer back once: `FetchSource`, `DraftTickets`, `PublishIssues` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `publish-files-revised` | `published` | the check sends a malformed answer back once: `PublishFiles` |
| `fetch-source-document-read` | `published` | `FetchSource` sends `documentRead` |
| `fetch-source-source-missing` | `noSource` | `FetchSource` sends `sourceMissing` |
| `fetch-source-tracker-down` | `noSource` | `FetchSource` sends `trackerDown` |
| `fetch-source-check-failed` | `noSource` | `FetchSource` sends `checkFailed` |
| `fetch-source-failed` | `noSource` | `FetchSource` sends `failed` |
| `publish-files-check-failed` | `notPublished` | `PublishFiles` sends `checkFailed` |
| `publish-files-failed` | `notPublished` | `PublishFiles` sends `failed` |
| `publish-issues-issues-held-back` | `notPublished` | `PublishIssues` sends `issuesHeldBack` |
| `publish-issues-tracker-down` | `notPublished` | `PublishIssues` sends `trackerDown` |
| `publish-issues-check-failed` | `notPublished` | `PublishIssues` sends `checkFailed` |
| `publish-issues-failed` | `notPublished` | `PublishIssues` sends `failed` |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `quiz-changes-asked-asked-again` | `published` | `Quiz` sends `changesAsked` back to `DraftTickets` twice, the second round with the same answers; asked again first (a needed answer left blank): `Quiz` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `unreadableReference` | What happens when the reference the user passed cannot be found or read? | Stop and tell the user why. The user pointed at that source, so tickets drafted from the conversation alone could break down the wrong plan; they can fix the reference and run it again. The text says to fetch it but not what to do if that fails. | assume | FetchSource: sourceMissing, trackerDown and its stops rule set notice and go to the end noSource |
| `end-merges:ToTickets.ends.noSource` | 3 different results all end ToTickets as noSource ("There is no readable plan to break down; notice says why."): nothingGiven (SourceGiven), sourceMissing (FetchSource), trackerDown (FetchSource). Does whoever started it do something else after some of them, so that they need ends of their own? | No separate ends are needed. In all three cases there is no readable plan, nothing has been drafted or published, and the user fixes the cause named in the notice and runs it again. This is common practice, not stated in the text. | fact | The one end noSource, whose output notice names the cause |
| `userDrops` | What happens when the user neither approves the breakdown nor asks for changes? | The run ends cancelled and nothing is published. The text publishes only what was approved ("Iterate until the user approves the breakdown", "Publish the approved tickets") and asks for no drafts to be kept. | assume | Quiz: declining goes to the end cancelled, which has no outputs |
| `end-merges:ToTickets.ends.notPublished` | 3 different results all end ToTickets as notPublished ("Approved tickets are missing from the tracker; notice says what is known of them."): filesHeldBack (PublishFiles), issuesHeldBack (PublishIssues), trackerDown (PublishIssues). Does whoever started it do something else after some of them, so that they need ends of their own? | No separate ends are needed. In every case the user reads the notice, which says what was and was not published and why, deals with the cause and finishes publishing. The notice must be accurate about what already exists so nothing is published twice. This is practice, not text. | fact | The one end notPublished; the checks on notice in PublishFiles and PublishIssues require it to account for every ticket, and the stops rule lists the tickets to look for when no record was accepted |
| `publishingFails` | What happens when only some of the tickets could be published? | Stop, leave what is published, and tell the user which tickets are published (with their identifiers), which are missing, and why. Publishing is in dependency order, so what is already there has its blockers in place; removing it or switching to local files would depart from the approved, configured route. | assume | PublishFiles.filesHeldBack, PublishIssues.issuesHeldBack and trackerDown: notice names every ticket, published or missing, and why; they go to notPublished |

## Outside systems and their fakes

- codebase: The project's repository: its code, glossary, ADRs and tracker doc, and the local ticket files. Fake: a git repository in `fixtures/shop`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- tracker: The configured issue tracker holding the source issue and the published tickets. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- Whether a slice is a complete path, demoable alone and small enough for one context window is asked in the brief and judged by the user, not checked: No rule over the ticket data can tell it. (source: "Each slice cuts a narrow but COMPLETE path through every layer")
- That the parent issue is neither closed nor modified is an instruction to the publishing agent, not a check: The run sees the tracker only through what the agent returns. (source: "Do NOT close or modify any parent issue.")

## Assumptions and ambiguities

- With no reference and an empty conversation the run stops and asks for a plan: There is nothing to break down. (source: "Work from whatever is already in the conversation context")
- The local ticket files are written by an agent: They belong in the project's repository, which the run's own file writes do not reach. (source: "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`")
- An integrate-and-verify ticket is blocked by the contract ticket as well as by every batch: The source calls it final and keeps the expand-contract sequence. (source: "all block a final integrate-and-verify ticket")

## Out of scope

- Working the frontier: taking any ticket whose blockers are all done: It says how the tickets are worked after they are published; the skill's own work ends with publishing. (source: "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.")
- The skill's front matter (name, disable-model-invocation): It configures the source's own runtime. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/FetchSource` | planner | small | low | `issueRead`, `documentRead`, `sourceMissing`, `trackerDown` |
| `ToTickets/Explore` | planner | normal | medium | `explored` |
| `ToTickets/DraftTickets` | planner | big | high | `drafted` |
| `ToTickets/PublishFiles` | planner | small | low | `published`, `filesHeldBack` |
| `ToTickets/PublishIssues` | planner | normal | medium | `published`, `issuesHeldBack`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1582 lines of JSON; 1 process(es), 15 leaves (5 agent), 17 states with composites;
- library: 51 generated files, 8406 lines; 24 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: FetchSource (source.md, reference, repo, tracker, trackerProject)
  ToTickets_agent-->>ToTickets: source.md, FetchSource_rounds, issueRef, notice, parentIssue
  ToTickets->>ToTickets_agent: Explore (codebase.md, source.md, conversation, repo)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: DraftTickets (codebase.md, source.md, codebaseNotes, conversation, feedback, repo, sentDraftTickets, tickets)
  ToTickets_agent-->>ToTickets: DraftTickets_rounds, feature, sentDraftTickets, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesAsked→ DraftTickets
  ToTickets->>ToTickets_agent: PublishIssues (label, parentIssue, repo, tickets, tracker, trackerProject, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, notice, published
  ToTickets->>ToTickets_agent: PublishFiles (feature, repo, tickets)
  ToTickets_agent-->>ToTickets: PublishFiles_rounds, notice, published
  Note over ToTickets: again: FetchSource —issueRead→ Explored
  Note over ToTickets: again: FetchSource —documentRead→ Explored
  Note over ToTickets: again: FetchSource —trackerDown→ EndNoSource
  Note over ToTickets: again: FetchSource —failed→ FetchSourceStopped
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: PublishIssues —trackerDown→ EndNotPublished
  Note over ToTickets: again: PublishIssues —failed→ PublishIssuesStopped
  Note over ToTickets: again: PublishFiles —failed→ PublishFilesStopped
```

