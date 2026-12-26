# RESULT: to-tickets

## Summary

The library has one process, `ToTickets`. It checks that the tracker setup was provided, gathers the source and explores the codebase, drafts tracer-bullet tickets with their blocking edges, and revises them with the user until approval. It then publishes them blockers first, as local files (`WriteFile`) or tracker issues (`CreateIssue`). Its ends are `published`, `cancelled`, `setupMissing`, `checkFailed` and `failed`.

**Publication has not been exercised.** No generated path ends `published`, and `WriteFile` was never run. The only path that approves the tickets (`gen-checkFailed`) ends `checkFailed` at `CreateIssue`. From the files, its stand-in returns placeholder values (`"x"`, including a blocker link for a ticket with none) that the `created` check rejects.

## Verification

From `logs/check/summary.txt`:

```
static: ok, 10 warning(s) (1 processes, 11/11 states reached, 5 ends witnessed; 10 table leaves, 3495 cases; 15 reads checked)
paths: 8 generated for ToTickets (8 pass, 0 fail), 5 not generated; ends 2/3, decision branches 12/14; rows merged into 1 standins.json
```

There are no `ERROR` lines. The `warn` lines, each quoted from its first line:

```
warn  RULE  GAP           ToTickets/PickNext: 22 of 43 cases match no rule with every form answered and no re-ask, e.g. publishedTickets=["x"]; tickets=[]; tracker=absent
```
Fuzzed data (such as an absent tracker) that no rule accepts. `CheckSetup` stops a run without a tracker, so by reading the chart I expect this is unreachable; no run has confirmed it.

```
warn  RULE  SET FAILS     ToTickets/PickNext: issueDue: its when holds but its set or reason fails in 41 cases, e.g. publishedTickets=[]; tickets=[]; tracker=absent: No such key: index out of bounds, index 0 >= size undefined
```
`[0]` of an empty frontier. The `DraftTickets` check (non-empty, unique ids, blockers lower than their ticket) means a ready ticket should exist whenever `published` does not hold. This is reasoning, not a run.

```
warn  RULE  SET FAILS     ToTickets/PickNext: fileDue: its when holds but its set or reason fails in 1 cases, e.g. publishedTickets=[{"id":"1","title":"A","reference":"#11","blockedBy":[]}]; tickets=[{"id":"1","title":"A","delivers":"a","acceptanceCriteria":["a works"],"blockedBy":[]}]; tracker={"kind":"local"}: No such key: index out of bounds, index 0 >= size undefined
```
The same expression in the local branch. The one failing case has every ticket published, where the earlier `published` rule wins.

```
warn  RULE  GAP           ToTickets/WriteFile: 18 of 19 cases match no rule with every form answered and no re-ask, e.g. publishedTickets=[]; current.id=absent; current.title=absent; featureSlug=""; current.blockedBy=absent
```
Fuzzed data with no `current`. In the chart, `WriteFile` is entered only through `PickNext` `fileDue`, which sets it.

```
warn  RULE  SET FAILS     ToTickets/WriteFile: written: its when holds but its set or reason fails in 18 cases, e.g. publishedTickets=[]; current.id=absent; current.title=absent; featureSlug=""; current.blockedBy=absent: No such key: id
```
Consequence of the previous line: the `set` reads `current.id` when `current` is absent.

```
warn  DATA  READ BEFORE WRITE ToTickets/AskSource sourceProblem: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:setupPresent GatherContext:noSource)
```
`sourceProblem` is an optional output, but the `noSource` rule requires it to be present and non-blank.

```
warn  DATA  READ BEFORE WRITE ToTickets/DraftTickets file:/gathered.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:setupPresent GatherContext:gathered)
```
`gathered.md` is an optional output, but the `gathered` rule requires both headings, so the file exists on that route.

```
warn  DATA  READ BEFORE WRITE ToTickets/WriteFile featureSlug: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:setupPresent GatherContext:gathered DraftTickets:drafted QuizUser:approved Start:started PickNext:fileDue)
```
`featureSlug` is optional, but the `gathered` rule requires it.

```
warn  DATA  READ BEFORE WRITE ToTickets/CreateIssue sourceIssue: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:setupPresent GatherContext:gathered DraftTickets:drafted QuizUser:approved Start:started PickNext:issueDue)
```
`sourceIssue` is optional, but the `gathered` rule requires it.

```
warn  DATA  UNCHANGED OUTPUT ToTickets/CreateIssue reference: a required output an earlier state may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)
```
`CreateIssue` must write a new `reference` on each visit. It also shares its name with the start parameter `reference`, and the static flow lists `CreateIssue -> GatherContext`. No run has published a second issue, so this is untested.

The generator's report of what it did not generate (quoted, not checked by me):

```
not generated end published (ToTickets/CheckSetup: the simulated data takes setupAbsent, not setupPresent (the route's earlier inputs decide it))
not generated loop QuizUser:revisionAsked DraftTickets:drafted (ToTickets/CheckSetup: the simulated data takes setupAbsent, not setupPresent (the route's earlier inputs decide it))
not generated loop QuizUser:reask (ToTickets/CheckSetup: the simulated data takes setupAbsent, not setupPresent (the route's earlier inputs decide it))
not generated branch PickNext:published (ToTickets/CheckSetup: the simulated data takes setupAbsent, not setupPresent (the route's earlier inputs decide it))
not generated branch PickNext:fileDue (ToTickets/CheckSetup: the simulated data takes setupAbsent, not setupPresent (the route's earlier inputs decide it))
```

The same summary ends with a `## default check` section that **did not pass**: `LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run`. It reports:

- The same `PickNext` and `WriteFile` rule findings (with different case counts).
- `NEEDED ToTickets: var sourceProblem (GatherContext → AskSource): no path checks it where it is used`.
- `BRANCH` findings: no path takes `PickNext:published` or `PickNext:fileDue`.
- `MAPPING.md: missing or empty`, which was before this report was written.

**Mapping check** (`logs/mapping.txt`): it does not print `MAPPING.md: ok`. One line remains:

```
processes/ToTickets/process.fsm.json: CheckSetup.setupAbsent "The issue tracker is missing, or its label vocabulary is empty." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
```

It is about the chart's event description, not the mapping. The check was run again on a second visit to this step, with the same single line. No honest edit to `MAPPING.md` clears it, and this report step may not change the chart, so it stays. The fix is to reword `CheckSetup.setupAbsent` as one fact, for example "The setup was not provided."

## Hierarchy

Parts: Breakdown, Publish. Refinement rounds: 2; verify rounds: 1. Unrefined: none. Missing: none.

- `Breakdown`: depth 1, no sub-parts; states `CheckSetup`, `TellSetup`, `GatherContext`, `AskSource`, `DraftTickets`, `QuizUser`
- `Publish`: depth 1, no sub-parts; states `Start`, `PickNext`, `WriteFile`, `CreateIssue`

Flattened because they hid no data: `Breakdown`, `Publish`. The library therefore has one chart with no composites.

## Restarts

none

## Ambiguities

- **q1** If the issue tracker and triage label vocabulary have not been provided, does the run stop there, or wait for the setup and then continue? Answer used: Stop: end the run after telling the user to run `/setup-matt-pocock-skills`. The text gives only the instruction; stopping is practice, not text. The user starts again once the setup is done.
- **q2** If the user rejects the breakdown altogether or gives up before approving it, how does the run end? Answer used: End as `cancelled`, publishing nothing. The text settles that only "the approved tickets" are published; the cancelled ending is practice. Only an explicit give-up ends this way; a rejection with feedback is another round.
- **q3** Does the process end once the tickets are published, or does it go on to implement them in frontier order? Answer used: End at publication. Working the frontier is guidance for whoever picks up the tickets, which are `ready-for-agent` and sized for "a single fresh context window".

Recorded assumptions: the files given hold no separate part notes. The one residue entry is under Departures.

Choices I read from the chart (not recorded by any part):

- `AskSource` was added: the source does not say what happens when there is nothing to break down.
- Ticket ids are two-digit strings compared as text, so ordering assumes at most 99 tickets.
- `GatherContext`, `DraftTickets` and `CreateIssue` get 3 rounds, then `checkFailed`. The source sets no bound.
- **Possible gap:** when `triageLabels` is not passed, `GatherContext` may find a vocabulary in the docs, but `Start` reads only the parameter. The label is then `readyLabel` itself (`ready-for-agent`), even if the tracker names it differently.

## Departures

- `ToTickets/GatherContext` (departure): When the tracker is given without the triageLabels variable, the absence of the label vocabulary is the agent's claim (labelsAbsent), not a table check: the agent looks in the conversation, the tracker doc and the agent docs. A rule requiring both variables could not be generated, since the path generator changes one start parameter at a time.

## Sequence

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: GatherContext (gathered.md, codebase, conversation, reference, suppliedSource, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: gathered.md, GatherContext_rounds, featureSlug, sourceIssue, sourceProblem
  ToTickets->>role_user: TellSetup: asks tellSetup
  role_user-->>ToTickets: answers tellSetup
  ToTickets->>ToTickets_agent: DraftTickets (gathered.md, codebase, feedback, tickets)
  ToTickets_agent-->>ToTickets: DraftTickets_rounds, tickets
  ToTickets->>role_user: AskSource: asks askSource
  role_user-->>ToTickets: answers askSource
  ToTickets->>role_user: QuizUser: asks quizUser
  role_user-->>ToTickets: answers quizUser
  ToTickets->>ToTickets_agent: CreateIssue (codebase, current, label, publishedTickets, sourceIssue, tracker)
  ToTickets_agent-->>ToTickets: CreateIssue_rounds, appliedLabel, linkedBlockers, linkedParent, publishedTickets, reference
  Note over ToTickets: again: GatherContext —labelsAbsent→ TellSetup
  Note over ToTickets: again: AskSource —supplied→ GatherContext
  Note over ToTickets: again: QuizUser —revisionAsked→ DraftTickets
  Note over ToTickets: again: WriteFile —written→ PickNext
  Note over ToTickets: again: CreateIssue —created→ PickNext
```
