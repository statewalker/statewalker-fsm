# RESULT: `to-tickets` as an FSM process library

`processes/ToTickets` (root, 15 leaves counting the child's, one composite) and `processes/TicketFile` (one file per ticket). Every leaf is an events table: no triggers, no handlers.

## Checks

| check | result |
| --- | --- |
| `check.sh --static --paths` (logs/24) | `static: ok`, 4 warnings (below), 18/18 states, 8 ends witnessed; 7 generated paths, 7 PASS |
| `check.sh <work>` (logs/25, `logs/check/summary.txt`) | 21 of 21 paths PASS; routes ok, cases ok, 20 of 20 crossings covered; 5 `AMBIGUOUS`, each a `gen-*` path beside another path of the same route |
| `check.sh --mapping` (logs/26) | `MAPPING.md: ok` |
| `$K diff` | `STUBS none`, contracts unchanged |
| `check.sh <work> claude real-tracker` (logs/22, `logs/check/summary-claude-real-tracker.txt`) | PASS (`published`) |

Ends reached by scripted paths: `published`, `unconfigured`, `cancelled`, `stopped`, `checkFailed`, `failed`. Not reached: `childFailed` (a `TicketFile` is made of one write, so nothing honest makes it fail).

**The four `READ BEFORE WRITE` warnings.** `context.md`, `codebase.md` and `problem` are written by outputs marked `"required": false` (the skill's own rule, so that a missing file goes back to the agent). Each is there on every route that reads it: `gathered` holds only when `context.md` has its three sections, `unreadable` only when `problem` is not blank, `explored` only when `codebase.md` has its four sections, and `skip` holds exactly when `ToExplore` wrote `codebase.md`.

**Not generated** by `--paths`: the ends `unconfigured`, `stopped` and the real tracker's `published`, and the branches of `ByTracker:real` (`NextTicket`, `PublishTicket`). The generator varies one start parameter at a time and never the fields of an object. Hand paths cover each: `labels-missing`, `tracker-native`, `tracker-text-edges`, `tracker-refuses`, `tracker-label-lost`, `tracker-down`.

**Untested**: `Explore:revise`, `Explore:checkFailed`, `Draft:checkFailed` (the same bounded check as `Gather`'s, shown by `context-bound`), `Explore:failed`, `Draft:failed` (the same route as `conversation-lost`), `WriteFiles:childFailed`. Of `Draft`'s rules only the order of blockers has a wrong-once path (`blocker-after-blocked`); two layers a slice, prefactoring first and the expand, migrate, contract edges have none.

## Real agent

`paths/real-tracker.json`: issue `#12` of a fake tracker, a small repository, native blocking, one round of changes. End `published`; no agent state was sent back.
- `Gather` returned `sourceIssue` `#12` with both comments. `Explore` found the glossary's word (marker, not tag) and the ADR; every ticket title uses it.
- `Draft` gave two vertical slices, then, after the user's change, a third (README) blocked by both.
- `PublishTicket` created `#13`, `#14`, `#15` with the label, the parent and the native edges `#13` → `#14`, `#13`, `#14` → `#15`. The tracker's log holds three `create`, no `edit`, no `close`; `#12` is unchanged.
- Unlike the stand-in, the real drafts name ADR 0001 in a criterion; this is allowed (no file path, no code).
- After this run two things changed: `message` became optional at the root, and the two decline conditions lost `expired` (no form has a deadline). Neither is on the route taken, so it was not run again.
- The bounded loops, the text edges and the local files were not run with a real agent.

## Decisions

Owner's answers (`questions-1.json`): the quiz dropped ends with nothing published; a refused ticket stops the publishing with a message on what exists, what failed and what is left; an unreadable reference goes back to the user; labels missing means the setup is missing; an approval that names a change is a request for changes.

Assumptions:
- `setup` (kind, tracker document, labels) is one optional parameter; absent or incomplete it ends on `unconfigured`.
- `nativeBlocking` is a start parameter (default `true`), known before the first issue is written.
- No codebase named counts as nothing to explore ("optional").
- The **publisher** is a role of its own (the source names no actor for publishing).
- A publisher's failure or a record failing twice ends like a refusal (`stopped`): issues may already exist, and the owner wants the user told.
- `childFailed`, `failed`, `checkFailed` carry no `message`.
- Three attempts per agent check, two for `PublishTicket` (the second repairs the record, never creates again). The source sets no number.
- Local ticket files are written to the run's shared data under the source's relative path `.scratch/<feature-slug>/issues/`, not into the user's repository: a table writes one fixed list of files, so one file per ticket needs a child each, and a child hands back through shared data.

Departures: "sized to fit in a single fresh context window", "demoable on its own" and "avoid file paths" are in the prompt and not checked. Working the tickets is out of scope; `message` only names those that can start.

## Outside resources

| resource | fake |
| --- | --- |
| the tracker | `fixtures/bin/tracker` over `fixtures/.server/` (view, list, create, edit, close; every call logged) |
| the codebase | `fixtures/notes/` (store, API, shelf, a test, a glossary, one ADR) |
| the setup command's documents | text in the paths' `setup` |

The fake's own commands and `fixtures/notes`' test were not run by hand (this session may not run them); the real run used `view`, `list` and `create`.

## Loop

- Levels reached: 2 (level 1: 11 parts of the root and 1 of the child; level 2: 4 parts of `PublishIssues`). No groups.
- Restarts: 2. Round 1, level 1: the agent states' start parameters. Round 2, level 0: three parameters became `setup`. Converged after it, no part left unconverged.
- Validate runs: none alone; 19 through `check.sh --static`, 5 through `check.sh`. Check runs: 26 (19 static, 5 runs of paths, 2 mapping).

## Sequence

```mermaid
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  ToTickets->>ToTickets_agent: Gather (context.md, reference, request, setup, sourceAnswer)
  ToTickets_agent-->>ToTickets: context.md, Gather_rounds, problem, sourceIssue
  ToTickets->>role_user: AskReference: asks source
  role_user-->>ToTickets: answers source
  ToTickets->>ToTickets_agent: Explore (codebase.md, context.md, repo)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>ToTickets_agent: Draft (codebase.md, context.md, feedback, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>role_user: Quiz: asks breakdown
  role_user-->>ToTickets: answers breakdown
  loop each item of vars.tickets.sortBy("number")
    ToTickets->>+TicketFile: WriteFiles spawns TicketFile (nn, title, feature, delivers, blockedBy, criteria, snippet, status)
      TicketFile->>Shared: WriteTicket writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: ticketWritten (WriteFiles joins)
  end
  Note over ToTickets: PublishIssues
  ToTickets->>ToTickets_agent: PublishTicket (issue.md, blockers, current, nativeBlocking, published, setup, sourceIssue, triageLabel)
  ToTickets_agent-->>ToTickets: PublishTicket_rounds, issue, published, refusal
  Note over ToTickets: again: PublishTicket —issueCreated→ NextTicket
  Note over ToTickets: again: PublishTicket —failed→ StopReport
  Note over ToTickets: again: PublishTicket —checkFailed→ StopReport
  Note over ToTickets: again: AskReference —sourceGiven→ Gather
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Quiz —changes→ Draft
  Note over ToTickets: again: PublishIssues —issuesPublished→ Report
```
