# RESULT: to-tickets → `ToTickets` and `TicketFile`

Two processes, 16 leaves, tables only: 4 agent states, 4 forms, 5 checks and decisions on data, 1 fan-out, 2 code writes, plus the composites `Gather` and `PublishIssues`. `check.sh --static` prints `static: ok`; `$K diff` prints `STUBS none`, `contracts: unchanged`.

## Loop

- Levels reached: 2 below the root (`Gather/*`, `PublishIssues/*`, and the inlined groups `Understand` and `Slice`); the child `TicketFile` at 1.
- Restarts: 3 (CONTRACTS.md, change log): two at level 1, owner `ToTickets`; one at level 2, owner `Gather`. Converged, no round limit reached.
- Sub-agents: none.
- Validate: 16 runs (inside `check.sh`: 12 static, 4 path runs), 2 of them with errors. `check.sh`: 18 runs.

## Paths

| path | end | result |
| --- | --- | --- |
| `gen-published` | `published` | PASS |
| `gen-publishingStopped` | `publishingStopped` | PASS |
| `gen-cancelled-1`, `-2`, `-3` | `cancelled` | PASS |
| `gen-failed-1`, `-2`, `-4` | `failed` | PASS |
| `gen-failed-3` | `failed` | **FAIL**: the end is right, the route is not |
| hand: `happy-issues`, `local-files`, `resume-halted`, `wide-refactor` | `published` | PASS |
| hand: `stuck-breakdown` | `cancelled` | PASS |
| hand: `unconfigured` | `unconfigured` | PASS |

`gen-failed-3`: the generator numbers a state's visits one too low when a step needs a second candidate (LOG.md, FRICTION); its branch `CheckBreakdown:faulty` is taken by `stuck-breakdown`.

**Not generated** (15, `logs/15-static-paths.txt`), the generator fixing the parameters `happy-issues` gives:

- end and branch `unconfigured`, branches `CheckExplored:unexplored`, `CheckBreakdown:stuck`, `DecideFaulty:cancelled`, `ChooseTracker:localFiles`: taken by hand paths (`unconfigured`, `resume-halted`, `stuck-breakdown`, `local-files`);
- loop `Quiz:changesAsked` then an accepted breakdown: `local-files`;
- **taken by no path**: `DecideFaulty:retry`, the loops `CreateIssues:failed` then `resume`, `AskReference:given` then unreadable again, and the re-asks of the four forms. The static check proves their routes and rules only.

## Static warnings kept (6)

- `READ BEFORE WRITE` on `source.md`, `findings.md` and `parent`: each is written on every route. `FetchReference:fetched` requires `source.md` and `parent` in its rule, `CheckExplored` writes `findings.md` exactly when it sends `known`; the analysis does not relate the rule to the write.
- `UNCHANGED OUTPUT` on `UseConversation` (`source.md`) and `ExploreCode` (`findings.md`): the earlier writer leaves another text or did not write on that route.

## Real agent (step 5b)

`real-issues` (issue #12 of the fake tracker, not yet explored, native blocking): **PASS**, end `published`, one run, 5 agent calls (`logs/17-real-issues.txt`). The dry run before it failed only on the three files the real agent writes.

- Route: `FetchReference`, `ExploreCode`, `Draft`, `Quiz:changesAsked`, `Draft`, `Quiz:approved`, `CreateIssues`. The one loop is the user's, pinned by the path; every agent output passed its check the first time, so no `revise`, `faulty` or `halted` was seen with the real agent.
- The first breakdown had three tickets: a prefactoring one, then two slices. The second kept all three and added the removal the user asked for, blocked by the list.
- In the tracker: #13 to #16 created blockers first, three native blocks matching `blockedBy`, each a sub-issue of #12 with `ready-for-agent`; no edit, comment or close. The bodies follow the issue template, with no file path or snippet, and use the glossary's "shelf" and "reader".
- Differences from the stand-in: four tickets, not two; the drafts state their own assumptions ("newest first" read as the time of saving).
- Not run by the real agent: the local files branch (code only), an unreadable reference, a halted publish.

## Outside resources

| resource | fake |
| --- | --- |
| issue tracker (read, create, block, sub-issue, label) | `fixtures/bin/trk`, its state and log under `fixtures/.server/`; it also offers `edit`, `comment` and `close`, so the rule on the parent issue can fail |
| codebase | `fixtures/repos/reader`: glossary, one ADR, schema, API, UI, tests |
| the setup skill `/setup-matt-pocock-skills` | none: the run ends `unconfigured` and its `notice` names it |

## Decisions and assumptions

Owner's answers (`questions-1.json`): an unreadable reference goes back to the user; dropping the work publishes nothing; working the frontier is outside the process; either the tracker or the vocabulary missing stops the run; on repeated faults or a halted publish the user decides, nothing is rolled back and a resume creates only what is missing (the last one is the owner's own assumption).

Mine:

- "the triage label unless instructed otherwise" is one parameter, `readyLabel`: the caller passes the vocabulary's label or the one the user gave. The local template's `Status` shows it too.
- Whether the tracker blocks natively is a parameter (`nativeBlocking`), known from the tracker's document, not found out during the run.
- Three failed checks in a row stop the drafting; the source gives no number. The user's own loop has no bound.
- `CheckBreakdown` checks numbering, blockers, criteria, two layers or more per slice, prefactoring first and the expand–contract edges. "Fits one context window", "genuinely gate it" and "every layer" are judged by the user in `Quiz`.
- "Approve" wins over a complaint in the same answer.

**Departures.** Local ticket files are written to the run's shared data (`shared/.scratch/<feature>/issues/…`), not into the user's repository: the host must copy them. When an agent output stays malformed (`ExploreCode`, `Draft`), the run ends `failed`.

**Not tested:** `nativeBlocking: false` (blockers as text), the rule on file paths and snippets, and a real tracker's refusal.

## Sequence

```mermaid
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  Note over ToTickets: Gather
  ToTickets->>ToTickets_agent: FetchReference (source.md, repository, sourceRef, trackerDoc)
  ToTickets_agent-->>ToTickets: source.md, FetchReference_rounds, fetchProblem, parent
  ToTickets->>role_user: AskReference: asks readable
  role_user-->>ToTickets: answers readable
  Note over ToTickets: again: FetchReference —incomplete→ AskReference
  Note over ToTickets: again: AskReference —given→ FetchReference
  Note over ToTickets: again: AskReference —conversationOnly→ UseConversation
  ToTickets->>ToTickets_agent: Draft (findings.md, source.md, context, feedback, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, tickets
  ToTickets->>ToTickets_agent: ExploreCode (findings.md, source.md, context, repository)
  ToTickets_agent-->>ToTickets: findings.md, ExploreCode_rounds
  ToTickets->>role_user: Quiz: asks breakdown
  role_user-->>ToTickets: answers breakdown
  ToTickets->>role_user: DecideFaulty: asks faulty
  role_user-->>ToTickets: answers faulty
  loop each item of vars.tickets
    ToTickets->>+TicketFile: PublishFiles spawns TicketFile (feature, number, title, delivers, criteria, blockers, status)
      TicketFile->>Shared: WriteTicket writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (PublishFiles joins)
  end
  Note over ToTickets: PublishIssues
  ToTickets->>ToTickets_agent: CreateIssues (nativeBlocking, parent, published, readyLabel, tickets, trackerDoc)
  ToTickets_agent-->>ToTickets: CreateIssues_rounds, problem, published
  ToTickets->>role_user: DecideResume: asks halted
  role_user-->>ToTickets: answers halted
  Note over ToTickets: again: CreateIssues —unverified→ DecideResume
  Note over ToTickets: again: CreateIssues —failed→ DecideResume
  Note over ToTickets: again: DecideResume —resume→ CreateIssues
  Note over ToTickets: again: Gather —fetched→ CheckExplored
  Note over ToTickets: again: ExploreCode —mapped→ Draft
  Note over ToTickets: again: CheckBreakdown —faulty→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  Note over ToTickets: again: DecideFaulty —retry→ Draft
```
