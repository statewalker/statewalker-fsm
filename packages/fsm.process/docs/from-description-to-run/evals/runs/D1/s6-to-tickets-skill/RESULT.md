# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (1192 lines) into 34 files (4167 lines). 0 generated path(s) pass; 3 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: TicketFile, ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 35 pairs, 15 covering routes; 5 ms)
RULE  NO CASE     ToTickets/Setup: setupNeeded: no case makes its rule hold (when params.tracker == "" || params.triageLabels == ""); it reads params.tracker, params.triageLabels together: give a case in processes/cases.json, or fix the rule
RULE  GAP         ToTickets/WriteTickets: 12 of 34 cases match no rule with every form answered and no re-ask, e.g. children done
cases: 2 finding(s) (12 table leaves, 1965 cases, 3 from cases.json; 125 ms)
  unreached ToTickets/Setup: rule 1 (setupNeeded) never holds in 15 cases
  paths-needed: 16 crossings, 8 covered, 8 no path checks; keep 3 of 11 paths: ask-reference-reference-replaced, publish-published, real-published
  NEEDED      ToTickets: var publishTo (Setup → Tracker): no path checks it where it is used
  NEEDED      ToTickets: parameter featureSlug of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter number of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter slug of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter title of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter whatToBuild of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter criteria of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter blockedBy of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `publish-stopped` | `publishStopped` | the shortest route to the end `publishStopped` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-reference-reference-replaced` | `published` | `AskReference` sends `referenceReplaced` back to `Fetch` twice, the second round with the same answers |
| `explore-explored` | `published` | `Explore` sends `explored` back to `Draft` once |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `publish-published` | `published` | `Publish` sends `published` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `no-breakdown` | What happens when the user stops the quiz without approving the breakdown? | End cancelled, nothing published. The text says "Iterate until the user approves the breakdown" and "Publish the approved tickets", so without approval there is nothing to publish. Calling that end state "cancelled" is common practice, not text. | fact | Quiz's declined answer goes to the end cancelled |
| `unreadable-reference` | What happens when the reference the user passed cannot be fetched? | Ask the user for another reference, after saying the one passed could not be fetched. The text is silent, but the process is already interactive and its tickets are meant to come from that source, so asking recovers the run without silently working from incomplete context. If the user gives no usable reference, end with nothing published. | assume | Fetch sends unreadable to the form AskReference, which goes back to Fetch, or to cancelled when the user gives none |
| `partial-publish` | What happens when the tracker refuses an issue after some were already created? | The run fails, leaving the created issues in place, and reports which tickets were created (with their identifiers) and which were not. The text is silent. This is the smallest safe choice: closing issues is destructive and unrequested, and the report lets the user finish publishing without creating duplicates. | assume | Publish's outcome publishStopped and the end publishStopped; published, unpublished and publishProblem report what was and was not created |

## Outside systems and their fakes

- tracker: The configured issue tracker and the project repository the agent works in. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`); agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

- The local ticket files are written under .scratch/ in the run's shared data, not in the repository itself: Code composes the files from the approved tickets, and a child process hands files back only through the shared data; the paths below it are the source's. (source: "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`")
- The local files are written at the same time, not blockers first: Their numbers already carry the dependency order and nothing in a file waits for another. (source: "numbered from `01` in dependency order (blockers first)")
- The rule layer finds no case for Setup:setupNeeded: The branch reads two parameters and the compiler makes hand cases only from cells; the generated path setup-needed starts with both empty and takes this branch. (source: "If not, tell the user to run `/setup-matt-pocock-skills`")

## Assumptions and ambiguities

- An earlier exploration is known by the codebaseNotes parameter being filled: The caller knows what the conversation already holds. (source: "If you have not already explored the codebase")

## Out of scope

- Working the frontier (starting any ticket whose blockers are all done): It is the implementation work that follows the published tickets. (source: "Work the **frontier**: any ticket whose blockers are all done")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | planner | small | low | `fetched`, `unreadable` |
| `ToTickets/Explore` | planner | normal | medium | `explored` |
| `ToTickets/Draft` | planner | big | high | `drafted` |
| `ToTickets/Publish` | planner | normal | medium | `published`, `publishStopped` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1192 lines of JSON; 2 process(es), 12 leaves (4 agent), 14 states with composites;
- library: 34 generated files, 4167 lines; 10 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  ToTickets->>ToTickets_agent: Fetch (sourceReference)
  ToTickets_agent-->>ToTickets: Fetch_rounds, fetchProblem, referenceText, sourceIssue
  ToTickets->>Person: AskReference: asks askReference
  Person-->>ToTickets: answers askReference
  ToTickets->>ToTickets_agent: Draft (explorationNotes, feedback, referenceText, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>ToTickets_agent: Explore (referenceText)
  ToTickets_agent-->>ToTickets: Explore_rounds, explorationNotes
  ToTickets->>Person: Quiz: asks quiz
  Person-->>ToTickets: answers quiz
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteTickets spawns TicketFile (featureSlug, number, slug, title, whatToBuild, criteria, blockedBy)
      TicketFile->>Shared: WriteFile writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteTickets joins)
  end
  ToTickets->>ToTickets_agent: Publish (sourceIssue, tickets)
  ToTickets_agent-->>ToTickets: Publish_rounds, publishProblem, published, unpublished
  Note over ToTickets: again: Fetch —fetched→ Explored
  Note over ToTickets: again: AskReference —referenceReplaced→ Fetch
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```

