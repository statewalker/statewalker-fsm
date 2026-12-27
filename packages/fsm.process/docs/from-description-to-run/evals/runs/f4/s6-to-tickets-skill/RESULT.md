# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1538 lines) into 51 files (7695 lines). 24 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 41 pairs, 18 covering routes; 6 ms)
cases: ok (13 table leaves, 7006 cases, 20 from cases.json; 753 ms)
  paths-needed: 10 crossings, 10 covered, 0 no path checks; keep 2 of 26 paths: publish-files-check-failed, real-as-given
  branches: 8 decision branches, 8 taken by a path
PASS       as-given (published)
PASS       ask-reference-conversation-only (published)
PASS       ask-reference-reference-given-asked-again (published)
PASS       ask-reference-reference-given (published)
PASS       cancelled (cancelled)
PASS       draft-check-failed (notPublished)
PASS       draft-failed (notPublished)
PASS       explore-check-failed (published)
PASS       explore-failed (published)
PASS       explore-revised (published)
PASS       fetch-check-failed (notPublished)
PASS       fetch-failed (notPublished)
PASS       fetch-revised (published)
PASS       not-published (notPublished)
PASS       publish-files-check-failed (notPublished)
PASS       publish-files-failed (notPublished)
PASS       publish-files-revised (published)
PASS       publish-issues-check-failed (notPublished)
PASS       publish-issues-failed (notPublished)
PASS       publish-issues-tracker-down (notPublished)
PASS       published (published)
PASS       quiz-cancelled (cancelled)
PASS       quiz-changes-asked (published)
PASS       setup-needed (setupNeeded)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/TellSetup: told → the end setupNeeded: sent as setupNeeded
EVENT   ToTickets/PublishIssues: issuesPublished → the end published: sent as published
EVENT   ToTickets/PublishFiles: filesPublished → the end published: sent as published
EVENT   ToTickets/TellProblem: problemTold → the end notPublished: sent as notPublished
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-published` | `notPublished` | the shortest route to the end `notPublished` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `ask-reference-reference-given` | `published` | `AskReference` sends `referenceGiven` back to `Fetch` twice, the second round with the same answers |
| `ask-reference-conversation-only` | `published` | `AskReference` sends `conversationOnly` back to `Explored` once |
| `draft-check-failed` | `notPublished` | `Draft` sends `checkFailed` back to `TellProblem` once |
| `draft-failed` | `notPublished` | `Draft` sends `failed` back to `TellProblem` once |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `publish-issues-tracker-down` | `notPublished` | `PublishIssues` sends `trackerDown` back to `TellProblem` once |
| `publish-issues-check-failed` | `notPublished` | `PublishIssues` sends `checkFailed` back to `TellProblem` once |
| `publish-issues-failed` | `notPublished` | `PublishIssues` sends `failed` back to `TellProblem` once |
| `publish-files-check-failed` | `notPublished` | `PublishFiles` sends `checkFailed` back to `TellProblem` once |
| `publish-files-failed` | `notPublished` | `PublishFiles` sends `failed` back to `TellProblem` once |
| `fetch-revised` | `published` | the check sends a malformed answer back once: `Fetch`, `Draft`, `PublishIssues` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `publish-files-revised` | `published` | the check sends a malformed answer back once: `PublishFiles` |
| `fetch-check-failed` | `notPublished` | `Fetch` sends `checkFailed` |
| `fetch-failed` | `notPublished` | `Fetch` sends `failed` |
| `explore-check-failed` | `published` | `Explore` sends `checkFailed` |
| `explore-failed` | `published` | `Explore` sends `failed` |
| `quiz-cancelled` | `cancelled` | `Quiz` sends `cancelled`, declined |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `ask-reference-reference-given-asked-again` | `published` | `AskReference` sends `referenceGiven` back to `Fetch` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AskReference` (speculative) |
| `quiz-changes-asked-asked-again` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Quiz` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
quiz-changes-asked-asked-again: FAIL       quiz-changes-asked-asked-again (forms quiz#2: nothing containing "drafted";forms quiz#2: nothing containing "Granularity: right. Blocking edges correct: yes. Merge or split: Merge or split 1. To change: Changes 1")
```

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `referenceNotFound` | What happens when the reference the user passed cannot be found? | Ask the user for another reference, saying where it was looked for. Do not go on from the conversation alone unless the user says to. The text is silent; asking is preferred because the user named a source to work from and is there to correct it. | assume | Fetch.notFound goes to the form AskReference, which shows whereLooked: another reference goes back to Fetch, conversation alone goes on only when the user chooses it. The end sourceNotFound is gone. |
| `trackerRefuses` | What happens when the real tracker refuses the calls or is down, possibly after some tickets were published? | Stop and say what was and was not published, giving the identifiers of issues already created, so a later attempt publishes only the rest without duplicates. Do not switch to local files, since the tracker is the configured one. The text is silent on failure; this is common practice. | fact | PublishIssues.trackerDown returns created (ticket number and issue id); TellProblem lists the published and unpublished tickets in problem.md; the end notPublished; the parameter alreadyPublished, which Draft and PublishIssues read on a later attempt. |
| `userGivesUp` | The source iterates until the user approves: may the user stop without approving, and what happens then? | Yes, the user may stop; the run ends cancelled and nothing is published. The text says "Iterate until the user approves the breakdown" and "Publish the approved tickets", so unapproved tickets are not published. Not keeping a draft is common practice, not text. | fact | The declined answers of Quiz and AskReference go to the end cancelled, which has no outputs. |

## Outside systems and their fakes

- tracker: The real issue tracker (GitHub in the fixtures), reached with its CLI as the tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The checkout of the project's repository: its code, glossary, ADRs, tracker doc, and the .scratch folder of local tickets. Fake: a git repository in `fixtures/shop`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

- The local ticket files are written by an agent, checked through the paths and blockers it returns, not composed by code: A write step has a fixed list of files in the run's folder; here there is one file per ticket, in the repository. (source: "one ticket per file, never a single combined file")
- That a slice is vertical, demoable and fits one context window, that a contract ticket waits for every migrate batch, and that the parent issue stays unmodified are asked of the agent, not checked by a rule: The first are judgments, which the user makes in the quiz; one breakdown may hold several wide refactors, so a rule cannot tell which batches belong to which contract; the parent's state shows only on the tracker. (source: "Do NOT close or modify any parent issue")

## Assumptions and ambiguities

- The conversation enters as the request parameter, and an earlier exploration of the codebase as codebaseNotes: A run has no conversation of its own to look into. (source: "Work from whatever is already in the conversation context")
- An exploration that fails does not stop the run: the tickets are drafted without it: The source calls the exploration optional. (source: "Explore the codebase (optional)")
- The source counts as an existing issue only when the reference names one: The parent of the published issues must be known by its identifier. (source: "If the source was an existing issue")

## Out of scope

- Working the frontier: taking any ticket whose blockers are all done, top to bottom for a linear chain: It says how the published tickets are worked afterwards; this process ends once they are published. The blocking edges in published give the frontier. (source: "Work the **frontier**: any ticket whose blockers are all done")
- The skill's frontmatter flag disable-model-invocation: It configures the source's own runtime: only a person starts the skill, as the user role does here. (source: "disable-model-invocation: true")
- The run of /setup-matt-pocock-skills itself: The user runs it, then starts this process again. (source: "tell the user to run `/setup-matt-pocock-skills`")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | ticket agent | small | low | `fetched`, `notFound`, `trackerDown` |
| `ToTickets/Explore` | ticket agent | normal | medium | `explored` |
| `ToTickets/Draft` | ticket agent | big | high | `drafted` |
| `ToTickets/PublishIssues` | ticket agent | normal | medium | `issuesPublished`, `trackerDown` |
| `ToTickets/PublishFiles` | ticket agent | small | low | `filesPublished` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1538 lines of JSON; 1 process(es), 13 leaves (5 agent), 16 states with composites;
- library: 51 generated files, 7695 lines; 25 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  Note over ToTickets: Source
  ToTickets->>ToTickets_agent: Fetch (fetched.md, currentReference, repo, sentFetch, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: fetched.md, Fetch_rounds, parentIssue, problem, sentFetch, whereLooked
  ToTickets->>role_user: AskReference: asks askReference
  role_user-->>ToTickets: answers askReference
  Note over ToTickets: again: AskReference —referenceGiven→ Fetch
  ToTickets->>ToTickets_agent: Explore (codebase.md, fetched.md, repo, request, sentExplore)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds, sentExplore
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, fetched.md, alreadyPublished, codebaseNotes, feedback, request, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  ToTickets->>ToTickets_agent: PublishIssues (alreadyPublished, parentIssue, readyLabel, repo, tickets, trackerDoc, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, created, problem, published
  ToTickets->>ToTickets_agent: PublishFiles (featureSlug, repo, tickets)
  ToTickets_agent-->>ToTickets: PublishFiles_rounds, published
  Note over ToTickets: again: Source —fetched→ Explored
  Note over ToTickets: again: Source —checkFailed→ TellProblem
  Note over ToTickets: again: Source —failed→ TellProblem
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: Explore —checkFailed→ Breakdown
  Note over ToTickets: again: Explore —failed→ Breakdown
  Note over ToTickets: again: Breakdown —checkFailed→ TellProblem
  Note over ToTickets: again: Breakdown —failed→ TellProblem
  Note over ToTickets: again: PublishIssues —trackerDown→ TellProblem
  Note over ToTickets: again: PublishIssues —checkFailed→ TellProblem
  Note over ToTickets: again: PublishIssues —failed→ TellProblem
  Note over ToTickets: again: PublishFiles —checkFailed→ TellProblem
  Note over ToTickets: again: PublishFiles —failed→ TellProblem
```

