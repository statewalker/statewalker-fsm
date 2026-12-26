# RESULT: to-tickets

One process, `ToTickets` (10 leaves, no composite, no child, no trigger or handler code). It checks the configuration, fetches the reference, explores the codebase, drafts the tickets, quizzes the user until they approve, then writes one file per ticket or publishes one issue per ticket.

| end | when |
| --- | --- |
| `published` | every approved ticket is in the tracker |
| `unconfigured` | tracker, its document or the ready label is missing; `notice` says to run `/setup-matt-pocock-skills` |
| `noSource` | the reference cannot be read, or the material describes no work |
| `cancelled` | the user declined the quiz; nothing was published |
| `incomplete` | the real tracker holds only part of the tickets; `issues` and `notice` say which |
| `checkFailed` | an agent's output failed its check to the bound |
| `failed` | an agent could not work (engine) |

## Verification

- `check.sh --static`: `static: ok`, 5 warnings (explained below); `check.sh --mapping`: `MAPPING.md: ok`.
- The 11 trial paths in `.scratch/paths/` were run in a copy of the work folder: 11 PASS, none AMBIGUOUS; routes ok, cases ok (2410 cases, 33 by hand in `processes/cases.json`), all 10 decision branches taken.
- **No real agent has run.** All of this is with stand-ins: it proves routes and rules, not the quality of what an agent drafts.
- Counts: 2 validate runs by hand; 12 check runs (5 `--static` on the work folder, 3 `--static --paths` and 4 full runs on copies).

### The 5 warnings: `READ BEFORE WRITE`

`tickets` (read by `Quiz`, `WriteTicket`, `PublishIssues`), `featureSlug` (`WriteTicket`) and `sourceIssue` (`PublishIssues`) are written by outputs marked `"required": false`, because `Draft` and `Fetch` also have a `noSource` exit that leaves them unwritten. The reads are safe: the only event leading on (`drafted`, `fetched`) holds only when they are there, and `Reference` sets `sourceIssue` when no reference was passed.

### Paths the generator did not make

With the start parameters of `fixtures/smoke-params.json`, `--static --paths` generated 1 path (`gen-noSource`, PASS) and reported 23 not generated. The cause is the generator, not the process: it tries the shortest route to each end, which skips the fetch and the exploration, while the parameters pass a reference. Without given parameters it changes one parameter at a time, and `Setup` needs several together; its one path then also omitted the required `conversation` and `repo`, so the run was refused at start.

The trial paths cover what it left out:

| end or loop | trial path |
| --- | --- |
| `unconfigured` | `unconfigured` |
| `noSource` | `no-source` (reference), `nothing-planned` (conversation) |
| `cancelled` | `cancelled` |
| `published` | `remote-issue`, `local-revised-twice`, `wide-refactor-local`, `label-instructed-none` |
| `incomplete` | `tracker-refuses` |
| `checkFailed` | `draft-bound`, `record-bound` |
| `Quiz` `changes` and `reask` loops | `local-revised-twice` (one re-ask, the same change asked twice, then approved) |

## Decisions on what the source leaves open

- **No question was put to the owner**: each open point had an ordinary answer.
- A reference that cannot be read, and material with no work in it, share one end, `noSource`: in both the user has to bring a source. The process does not fall back on the conversation when a reference was passed.
- Declining the quiz ends on `cancelled`. The loop of changes has no bound, as the source says "until the user approves".
- Approving while also writing changes, or asking for changes without naming any, is asked again.
- A real tracker without its document (`trackerDoc`) counts as not configured: the source relies on "tracker doc's operation".
- A missing triage label also ends on `unconfigured` for local files, since the source asks for both.
- "Unless instructed otherwise" is the parameter `instructedLabel` (`none` for no label). It applies to a real tracker only; local files keep the template's literal `ready-for-agent`.
- When a refactor's batches share an integration branch, the final ticket is blocked by every migrate batch (checked) and by the contract (asked in the prompt).
- A slice must name at least two layers: the checkable part of "through every layer", since a project may lack one.
- When the codebase cannot be read, `Explore` says so and the work goes on: the source calls the step optional.
- Bounds are assumed: three attempts for `Fetch`, `Explore` and `Draft`; two for `PublishIssues`, the second only correcting its record, so no issue is created twice.
- An issue already discussed in the conversation becomes the parent only when it is passed as `reference`.

## Departures: what a table cannot express

- Local ticket files are written in the run's own folder, at the source's relative path `.scratch/<feature-slug>/issues/`; copying them into the project is the host's.
- `WriteTicket`'s file output is `"required": false`, because the check does not match a computed path with its pattern. The entry write makes the file or fails the visit.

## Not tested

- **"Do NOT close or modify any parent issue"** is only in `PublishIssues`' prompt: the agent returns nothing that would prove it. The fake `gh` logs every close, edit and comment, so the real path can check it.
- A ticket's size, glossary wording, ADRs, "no file paths or code" and the prototype exception are only in `Draft`'s prompt. The user judges them in the quiz.
- The agent's record of the issues is its own report of what it read back from the tracker.
- The loops and bounds of `Fetch` and `Explore` (same shape as `Draft`'s) and the four `failed` routes are proved by the static check, not run.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the project (code, `CONTEXT.md`, an ADR, a spec) | `repo` | `fixtures/repo` |
| the tracker's document | `trackerDoc` | `fixtures/repo/docs/agents/issue-tracker.md` |
| GitHub | `tracker`, `trackerDoc` | `fixtures/bin/gh`: view, list, create, native blocking edges, sub-issues; state and log in `fixtures/.server/` |

The fake was tried by hand (view, create, block, sub-issue, a missing issue, a call naming no repository) and the project's own test passes. The stand-ins do not use it. Only GitHub has a fake; Linear and others rest on their `trackerDoc`.

## Next step: the real agent

Step 5b would take a path `real-issue`: the parameters of `fixtures/smoke-params.json`, one round of changes in the quiz, then approval, ending on `published`. Its checks: `source.md` holds ana's comment, and `fixtures/.server/log.jsonl` holds `create`, `blocked_by` and `sub_issue` entries but no `close`, `edit` or `comment`.

## Sequence

```mermaid
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: Fetch (source.md, reference, repo, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: source.md, Fetch_rounds, fetchProblem, notice, sourceIssue
  ToTickets->>ToTickets_agent: Explore (codebase.md, conversation, repo)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>ToTickets_agent: Draft (conversation, feedback, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, draftProblem, featureSlug, notice, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  ToTickets->>ToTickets_agent: PublishIssues (label, sourceIssue, tickets, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, issues, notice, publishProblem
  Note over ToTickets: again: Fetch —fetched→ Exploration
  Note over ToTickets: again: Explore —noted→ Draft
  Note over ToTickets: again: Quiz —changes→ Draft
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 5 warning(s) (1 processes, 11/11 states reached, 7 ends witnessed; 10 table leaves, 2410 cases; 9 reads checked)
  time: validate 37 ms, reach 4 ms, triggers 159 ms, dataflow 7 ms; total 241 ms (engine load 34 ms)
  warnings: 5 DATA READ BEFORE WRITE
warn  DATA  READ BEFORE WRITE ToTickets/Quiz tickets: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Reference:none Exploration:explored Draft:drafted)
warn  DATA  READ BEFORE WRITE ToTickets/WriteTicket featureSlug: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Reference:none Exploration:explored Draft:drafted Quiz:approved Tracker:local)
warn  DATA  READ BEFORE WRITE ToTickets/WriteTicket tickets: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Reference:none Exploration:explored Draft:drafted Quiz:approved Tracker:local)
warn  DATA  READ BEFORE WRITE ToTickets/PublishIssues sourceIssue: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Reference:given Fetch:fetched Exploration:explored Draft:drafted Quiz:approved Tracker:remote)
warn  DATA  READ BEFORE WRITE ToTickets/PublishIssues tickets: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Reference:none Exploration:explored Draft:drafted Quiz:approved Tracker:remote)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 11 of 11
PASS       cancelled (cancelled)
PASS       draft-bound (checkFailed)
PASS       label-instructed-none (published)
PASS       local-revised-twice (published)
PASS       no-source (noSource)
PASS       nothing-planned (noSource)
PASS       record-bound (checkFailed)
PASS       remote-issue (published)
PASS       tracker-refuses (incomplete)
PASS       unconfigured (unconfigured)
PASS       wide-refactor-local (published)

## generated paths (check.sh --static --paths)
time: validate 41 ms, reach 5 ms, triggers 495 ms, dataflow 7 ms, paths 4994 ms; total 5571 ms (engine load 30 ms)
  warnings: 5 DATA READ BEFORE WRITE
paths: 1 generated for ToTickets (1 pass, 0 fail), 23 not generated; ends 1/5, decision branches 3/19; rows merged into 1 standins.json
  PASS paths/gen-noSource.json  branch Setup:configured (noSource, 3 steps, 0 answers)
  not generated end unconfigured (ToTickets/Setup: the simulated data takes configured, not unconfigured (the route's earlier inputs decide it))
  not generated end noSource (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated end cancelled (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated end published (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated end incomplete (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated loop Quiz:changes Draft:drafted (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated loop Quiz:reask (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Setup:unconfigured (ToTickets/Setup: the simulated data takes configured, not unconfigured (the route's earlier inputs decide it))
  not generated branch Reference:none (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Fetch:fetched (ToTickets/Exploration: the simulated data takes unexplored, not explored (the route's earlier inputs decide it))
  not generated branch Exploration:explored (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Exploration:unexplored (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Draft:drafted (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Draft:noSource (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Quiz:approved (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Quiz:changes (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Quiz:cancelled (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Tracker:local (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch Tracker:remote (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch WriteTicket:written (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch WriteTicket:published (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch PublishIssues:published (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
  not generated branch PublishIssues:incomplete (ToTickets/Reference: the simulated data takes given, not none (the route's earlier inputs decide it))
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
