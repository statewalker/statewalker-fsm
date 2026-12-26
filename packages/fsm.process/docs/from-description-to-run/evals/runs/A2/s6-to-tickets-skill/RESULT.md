# RESULT: `ToTickets`

The to-tickets skill runs as `ToTickets` (11 leaves, one composite) with a child `TicketFile` per local ticket file. It validates strictly, builds, has every end proved, passes all 8 scripted paths, and the real agent took an issue to published sub-issues.

## Last check (`logs/check/summary.txt`, full output in `logs/14-check.txt`)

- `validate: ok; build: ok`, `routes: ok`, `dataflow: ok`, proof 1/1 and 8/8 ends.
- One finding, contested below (`GAP`, `WriteFiles`).
- `PASS` for `broken-reference`, `gen-checkFailed`, `gen-published`, `smoke`, `walk-cancelled`, `walk-partlyPublished`, `walk-sourceNotFound`, `walk-unconfigured`.

Validate runs: 2 on their own, and one inside each full, path or real check. Check runs: 13 (2 mapping, 8 full, 2 dry runs of the real path, 1 real). The sequence diagram is `logs/check/sequence.md`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `published`, local files | `smoke`: three ticket files, checked against the template |
| `published`, a real tracker | `real-issue` with the real agent, and its dry run; `gen-published` |
| `unconfigured` | `walk-unconfigured` |
| `sourceNotFound` | `broken-reference` (also checks the notice), `walk-sourceNotFound` |
| `cancelled` | `walk-cancelled` |
| `partlyPublished` | `walk-partlyPublished` |
| `checkFailed` | `gen-checkFailed` (from `Fetch`); from `Explore`, `Draft` and `PublishIssues`, `proof.md` only: the same engine count of `rounds`, routed to the same end |
| `failed`, `childFailed` | `proof.md` only: engine events, no rule sends them |
| `Quiz` `changesAsked` → `Draft` | `smoke`, `real-issue` |
| `Quiz` `reask` | `smoke` (a change that names nothing) |
| `Fetch`, `Draft` `revise` | `smoke` |
| `PublishIssues` `revise` | the dry run of `real-issue` |
| `Explore` `revise`, `noCodebase` | layer 2's cases and stand-in rows only |

Session-written paths: `smoke.json` was taken over because its generated version changed with the other files in `paths/` and once chose `partlyPublished` as the success end. `broken-reference.json` was added because the generated walk to `sourceNotFound` passed a readable reference.

## Real agent (`logs/check/summary-claude-real-issue.txt`)

`real-issue` passed its scripted dry run (`logs/07`). With the checks on the fake tracker's log added, the dry run failed on those checks only (`logs/10`), since stand-ins never touch the fake. The real run then ended `published`, as expected, in about two minutes (`logs/11`).

- `Fetch` copied the issue with both comments; `Explore` found the glossary, the ADR and the duplicated amount formatting.
- `Draft` ran twice, once per round of the quiz, and passed its check each time. The first breakdown made the full export wait for tags. The user's feedback asked that it should not, and the second removed that edge.
- `PublishIssues` created issues #2 to #5 in dependency order, with three native blocking links, the label `ready-for-agent`, and all four as sub-issues of #1. The log shows no close, no comment and no edit of #1.
- Difference from the stand-ins: four tickets instead of three, and no `revise` in any agent state.
- One wording point: a ticket carries a "To confirm at review" note about the decimal mark, which the source issue leaves open. The user sees it in the quiz.

Not run by the real agent: publishing to local files (no agent there), a tracker without native links, a refusing tracker, a wide refactor.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the project's repository | `codebase` | `fixtures/repo`, a small ledger with a glossary and an ADR |
| the issue tracker | `tracker`, `trackerProject`, `nativeBlocking` | `fixtures/bin/gh`, with its state and log under `fixtures/.server/` |
| the tracker document (written by `/setup-matt-pocock-skills`, not supplied) | `trackerDoc` | `fixtures/repo/docs/agents/issue-tracker.md` |

The fake's own test suite was run by the real agent in `Explore` (both tests pass), not separately: this session could not run `node --test`.

## Owner's answer

- An unreadable reference (`logs/owner-1.json`): stop on `sourceNotFound`, publish nothing, and tell the user which reference it was (`source-not-found.md`).

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| tracker and labels "should have been provided" | parameters `tracker` and `readyLabel` without defaults; a real tracker also needs `trackerProject`; else `unconfigured` with `setup-needed.md` | the skill cannot publish without them |
| "if you have not already explored the codebase" | the caller says so with `alreadyExplored`; no `codebase`, or none at the path, goes on without | a run remembers nothing; the step is "(optional)" |
| nothing about a user who declines the quiz | end `cancelled`, nothing published | only an approval publishes |
| nothing about changes asked without naming any | the form is asked again | there would be nothing to act on |
| "until the user approves" | no limit on rounds; notes beside `approve` are not applied, and the form says so | the approval is the source's condition |
| nothing about a tracker refusing part of the work | end `partlyPublished`; `issues` and `problem` name what it holds | issues already created cannot be called "nothing done" |
| "every layer (schema, API, UI, tests)" | the check asks for at least two named layers per slice | not every project or slice has all four; the user judges the rest |
| "unless instructed otherwise" (the label) | `applyReadyLabel`, default `true` | the user's instruction wins |
| the template's "Status: ready-for-agent" | the value of `readyLabel` | the label vocabulary may rename it |
| "native blocking relationship where it has one" | `nativeBlocking`, given at the start | known before the first write, so each issue is written once |
| "Work the frontier" | out of scope | it is how the published tickets are worked, afterwards |
| no numbers for the agent's own retries | 2 calls (`Fetch`, `Explore`, `PublishIssues`), 3 (`Draft`), then `checkFailed` | a loop without a person is bounded |

Sentences deciding one case differently: slices against wide refactors, snippets against the prototype exception, and the label against an instruction. The source orders each pair itself; all have cases in `processes/cases.json`.

Assumed roles: none. The skill's one agent is `assistant`, the person `user`.

## Departures

- **"Local files … under `.scratch/<feature-slug>/issues/`"**: a table writes to the run's shared data, so the files land there at that relative path, not in the user's repository. Someone copies the folder over, or mounts the project as the shared data.
- **"Do NOT close or modify any parent issue"**: a table cannot read the tracker. The prompt forbids it, and the real run checks the fake's log.
- **"sized to fit in a single fresh context window"**: no table can measure it. The prompt asks for it and the quiz asks the user about granularity.

## Contested

- **`GAP ToTickets/WriteFiles`, "children done"**: the case is a child that finished on another end than `written`. `TicketFile` has only that end, and a crash is `childFailed`, which is routed.
- **`AMBIGUOUS gen-cancelled-1`** (check 2 only): about generated paths since replaced.
- **Shared layer, `CASE FAILS` on three agent cases** (`logs/check/shared-static.txt`): it does not read `outputs` in `cases.json`, the key testing.md gives. The skill's own layer passes the same cases.
- **Shared layer, `READ BEFORE WRITE` on `sourceIssue`**: `fetched` holds only when `has(outputs.sourceIssue)`, and the other route sets it to the empty string.

## Generated rows in the stand-ins

`check.sh` adds rows to `processes/ToTickets/scripted/standins.json`, matched on the names of its `gen-*` paths and with placeholder values. They were left in place. They only play for those paths.
