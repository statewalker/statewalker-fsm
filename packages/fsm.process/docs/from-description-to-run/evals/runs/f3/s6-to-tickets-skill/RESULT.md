# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1446 lines) into 52 files (7434 lines). 28 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 41 pairs, 17 covering routes; 8 ms)
cases: ok (14 table leaves, 6126 cases, 19 from cases.json; 703 ms)
  unreached ToTickets/Gather: rule 3 (sourceNotFound) holds only where an earlier rule holds first in 1419 cases
  paths-needed: 8 crossings, 8 covered, 0 no path checks; keep 3 of 29 paths: create-issues-check-failed, draft-check-failed, real-as-given
  branches: 6 decision branches, 6 taken by a path
PASS       as-given (published)
PASS       cancelled (cancelled)
PASS       create-issues-check-failed (publishFailed)
PASS       create-issues-failed (publishFailed)
PASS       create-issues-revised (published)
PASS       create-issues-tracker-down (publishFailed)
PASS       draft-check-failed (stopped)
PASS       draft-failed (stopped)
PASS       draft-project-down (stopped)
PASS       explore-check-failed (stopped)
PASS       explore-explored (published)
PASS       explore-failed (stopped)
PASS       explore-project-down (stopped)
PASS       explore-revised (published)
PASS       gather-check-failed (stopped)
PASS       gather-failed (stopped)
PASS       gather-revised (published)
PASS       publish-failed (publishFailed)
PASS       published (published)
PASS       quiz-changes-asked-asked-again (published)
PASS       quiz-changes-asked (published)
PASS       setup-missing (setupMissing)
PASS       setup-not-configured-arm-1 (setupMissing)
PASS       setup-not-configured-arm-2 (setupMissing)
PASS       source-not-found (sourceNotFound)
PASS       stopped (stopped)
PASS       write-tickets-check-failed (publishFailed)
PASS       write-tickets-failed (publishFailed)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/Gather: trackerDown → the end sourceNotFound: sent as sourceNotFound
EVENT   ToTickets/WriteTickets: written → the end published: sent as published
EVENT   ToTickets/CreateIssues: created → the end published: sent as published
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-missing` | `setupMissing` | the shortest route to the end `setupMissing` |
| `source-not-found` | `sourceNotFound` | the shortest route to the end `sourceNotFound` |
| `publish-failed` | `publishFailed` | the shortest route to the end `publishFailed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `explore-explored` | `published` | `Explore` sends `explored` back to `Draft` once |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `gather-revised` | `published` | the check sends a malformed answer back once: `Gather`, `Draft`, `WriteTickets` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `create-issues-revised` | `published` | the check sends a malformed answer back once: `CreateIssues` |
| `gather-check-failed` | `stopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `stopped` | `Gather` sends `failed` |
| `explore-project-down` | `stopped` | `Explore` sends `projectDown` |
| `explore-check-failed` | `stopped` | `Explore` sends `checkFailed` |
| `explore-failed` | `stopped` | `Explore` sends `failed` |
| `draft-project-down` | `stopped` | `Draft` sends `projectDown` |
| `draft-check-failed` | `stopped` | `Draft` sends `checkFailed` |
| `draft-failed` | `stopped` | `Draft` sends `failed` |
| `write-tickets-check-failed` | `publishFailed` | `WriteTickets` sends `checkFailed` |
| `write-tickets-failed` | `publishFailed` | `WriteTickets` sends `failed` |
| `create-issues-tracker-down` | `publishFailed` | `CreateIssues` sends `trackerDown` |
| `create-issues-check-failed` | `publishFailed` | `CreateIssues` sends `checkFailed` |
| `create-issues-failed` | `publishFailed` | `CreateIssues` sends `failed` |
| `setup-not-configured-arm-1` | `setupMissing` | `Setup` sends `notConfigured` by the arm 1 of its condition: `params.trackerKind == "none"` |
| `setup-not-configured-arm-2` | `setupMissing` | `Setup` sends `notConfigured` by the arm 2 of its condition: `trim(params.triageLabels) == ""` |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `quiz-changes-asked-asked-again` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Quiz` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `reference-unreadable` | What happens when the reference the user passed cannot be found or read? | Stop and say where the agent looked and why it could not read the reference, so the user can run it again with a working one. Do not go on from the conversation alone: the text says to "fetch it and read its full body and comments", and tickets drafted without the named source could break down the wrong thing. | assume | Gather's outcomes sourceNotFound and trackerDown, which require sourceNote (where it looked and why it could not read it); end sourceNotFound |
| `agent-failure:ToTickets.steps[Gather,Explore,Draft].next.failed` | when an agent step of ToTickets fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Gather (after acting on tracker, repository); Explore (after acting on repository); Draft (after acting on repository) | Yes, ending the run failed is right for all three, saying which step failed and why. These steps only read the tracker and repository, and nothing has been approved or published yet, so no hand-off is needed and the user can run it again. Skipping the optional exploration (for example, because the codebase was already explored) is not a failure. | assume | Gather, Explore and Draft: projectDown, failed and checkFailed go to NoteGather, NoteExplore and NoteDraft, which write stopped.md (the step and why); end stopped. Explored skips Explore without a failure |
| `tracker-refuses` | What happens when the tracker refuses or is down while the tickets are published? | Stop, handing back the approved tickets and what was already created, with identifiers and any tickets or blocking links still missing. This keeps the approved breakdown and lets publishing be finished without duplicate issues, whereas writing local files would bypass the configured tracker. This is common practice, not stated in the text. | assume | CreateIssues' outcome trackerDown, whose publishNote accounts for every approved ticket; NoteUnpublished; end publishFailed |
| `user-stops` | What happens when the user neither approves the breakdown nor asks for changes? | End cancelled, publishing nothing. The text says "Iterate until the user approves the breakdown" and "Publish the approved tickets", so an unapproved breakdown is not published. | fact | Quiz's declined answer; end cancelled |

## Outside systems and their fakes

- tracker: The configured issue tracker (GitHub, Linear, …), reached as trackerGuide says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's working copy: its code, domain glossary and ADRs, and the local ticket files under .scratch/. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `projectDir`.

## Departures (what the model cannot express)

- The checks hold a contract ticket to at least one migrate batch among its blockers, not to every batch of its refactor: A breakdown may hold several wide refactors and the tickets do not say which one a batch belongs to; the drafting brief asks for every batch. (source: "in a ticket blocked by every migrate batch")

## Assumptions and ambiguities

- The conversation reaches the run as the request parameter, and an earlier exploration as codebaseNotes: A run does not see the conversation it is started from. (source: "Work from whatever is already in the conversation context")
- The acceptance criteria are drafted with the tickets, though the user is shown only title, blockers and what each delivers: The templates need them and the source lists what the user is shown. (source: "Acceptance criterion 1")
- readyLabel also fills the Status line of local ticket files: The template's status is the same word as the default label. (source: "**Status:** ready-for-agent")

## Out of scope

- Working the tickets, frontier first: Building the tickets follows this process's end; the published blocking edges show which tickets are ready. (source: "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.")
- The setup skill itself and the rule that only a user calls this skill: They belong to the source's own runtime; the run only tells the user to run the setup. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Gather` | planner | normal | medium | `gathered`, `sourceNotFound`, `trackerDown`, `projectDown` |
| `ToTickets/Explore` | planner | normal | medium | `explored`, `projectDown` |
| `ToTickets/Draft` | planner | big | high | `drafted`, `projectDown` |
| `ToTickets/WriteTickets` | planner | small | low | `written`, `projectDown` |
| `ToTickets/CreateIssues` | planner | normal | medium | `created`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1446 lines of JSON; 1 process(es), 14 leaves (5 agent), 16 states with composites;
- library: 52 generated files, 7434 lines; 28 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: Gather (context.md, projectDir, reference, request, trackerGuide)
  ToTickets_agent-->>ToTickets: context.md, Gather_rounds, sourceIssue, sourceNote, stopNote
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, context.md, codebaseNotes, feedback, projectDir, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, stopNote, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  ToTickets->>ToTickets_agent: Explore (codebase.md, context.md, projectDir)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds, stopNote
  ToTickets->>ToTickets_agent: WriteTickets (featureSlug, projectDir, readyLabel, tickets)
  ToTickets_agent-->>ToTickets: WriteTickets_rounds, publishNote, published
  ToTickets->>ToTickets_agent: CreateIssues (readyLabel, sourceIssue, tickets, trackerGuide)
  ToTickets_agent-->>ToTickets: CreateIssues_rounds, publishNote, published
  Note over ToTickets: again: Gather —checkFailed→ NoteGather
  Note over ToTickets: again: Gather —failed→ NoteGather
  Note over ToTickets: again: Breakdown —checkFailed→ NoteDraft
  Note over ToTickets: again: Breakdown —failed→ NoteDraft
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: Explore —checkFailed→ NoteExplore
  Note over ToTickets: again: Explore —failed→ NoteExplore
  Note over ToTickets: again: WriteTickets —checkFailed→ NoteUnpublished
  Note over ToTickets: again: WriteTickets —failed→ NoteUnpublished
  Note over ToTickets: again: CreateIssues —trackerDown→ NoteUnpublished
  Note over ToTickets: again: CreateIssues —checkFailed→ NoteUnpublished
  Note over ToTickets: again: CreateIssues —failed→ NoteUnpublished
```

