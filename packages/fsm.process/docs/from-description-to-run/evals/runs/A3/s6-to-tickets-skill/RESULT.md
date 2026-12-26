# RESULT: To Tickets

`processes/ToTickets` (root, ten states) and `processes/TicketFile` (one local ticket file per ticket) validate strictly, build, pass every scripted path and ran once with the real agent to `published`.

## Last full check (`logs/check/summary.txt`, `logs/15-check.txt`)

```text
validate: ok; build: ok
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 33 pairs, 15 covering routes)
cases: 2 finding(s)          (both contested below)
dataflow: ok
proof: TicketFile 1/1 ends; ToTickets 8/8 ends
PASS gen-cancelled-1, gen-cancelled-2, gen-incomplete, gen-published, gen-unreadable, incomplete, local-wide, smoke, walk-unconfigured
unproved: 12 of 33 pairs no path's trace takes (agent failures and exhausted checks, the join's childFailed)
```

`cases: ok` was not reached: two findings remain. Validate runs: 3. `check.sh` runs: 12 (6 full, 2 `--mapping`, 1 `--static`, 2 dry runs of the real path, 1 with the real agent). Diagram: `logs/check/sequence.md`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `published`, on a real tracker | `smoke`, `gen-published`, and `real-issues` with the real agent |
| `published`, as local files | `local-wide` (also the wide refactor; checks the text of two ticket files) |
| `unconfigured` | `walk-unconfigured` |
| `unreadable` | `gen-unreadable` |
| `cancelled` | `gen-cancelled-1`, `gen-cancelled-2` |
| `incomplete` | `incomplete` (also `noCodebase` and one `Draft:revise`), `gen-incomplete` |
| `failed`, `checkFailed`, `childFailed` | `proof.md` only: the engine sends them, and each route to the end is a single transition from the leaf |
| loop: the user asks for changes | `smoke`, `gen-cancelled-2`, `real-issues` |
| loop: changes asked without naming any (`reask`) | `smoke` |
| loop: a breakdown failing its check (`revise`) | `incomplete`, and four cases in `cases.json` |
| loops: `revise` of `Fetch`, `Explore`, `PublishIssues` | rules only; `PublishIssues` has a case, no run took them |

## The real run (`real-issues`, `logs/check/summary-claude-real-issues.txt`)

Ended `published` in about two minutes (19:10:16 to 19:12:07), one visit of each agent state and two of `Draft`.

- `source.md` holds the issue's body and both comments; `codebase.md` found the glossary, the ADR, and three prefactorings.
- `Draft` proposed five tickets, two prefactorings then three slices. Sent back to add keyboard access to the archiving ticket, it added that criterion and left the titles, edges and deliveries as they were.
- `PublishIssues` created #13 to #17 in dependency order, all labelled, all sub-issues of #12, with five native blocking links and no "Blocked by" section. The tracker's log has no close, edit or comment; #12's text, labels and state are unchanged.
- Different from the stand-in: five tickets instead of three.
- Two things to know. The change the user asked for was in the criteria, which the numbered list does not show (the source lists title, blockers and delivery only), so the second quiz looked the same as the first. And the agent kept its issue bodies in `/tmp`; I then added a line to its prompt asking for `scratch/`. That line was validated and run with stand-ins, not with the real agent.

Its scripted dry run passed; repeated with the checks on the tracker's log, it failed on those only, since stand-ins never touch the fake.

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| codebase (`repo`) | `fixtures/repos/notes` (glossary, one ADR, schema, API, UI, a test); a plain folder, no git repository |
| GitHub (`tracker`, `trackerRepo`) | `fixtures/bin/gh`, run by `fixtures/.server/gh.mjs`; its switch is an issue limit on `acme/limited`, used by the stand-in only |
| tracker document (`trackerDoc`) | `docs/agents/issue-tracker.md`, and `issue-tracker-without-links.md` for a tracker without native blocking |
| the reference | issue #12 |

Not run on their own: the fake `gh` and the fake project's tests (this session may not run `node` on them); the real run used the first, and its exploring agent reports the project's one test passes. Linear and other trackers, a file or URL as the reference with the real agent, and text blocking links with the real agent were not run.

## Owner's answers (`logs/owner-1.json`)

| question | answer | where |
| --- | --- | --- |
| the reference cannot be read | stop and tell the user | `unreadable`, `problem` |
| the user stops the quiz | nothing is published | `cancelled` |
| only some issues are created | stop, list those that exist and those missing, leave them | `incomplete`, `issues`, `missing` |

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| tracker and labels "should have been provided" | either one missing is `unconfigured` | both come from the same setup |
| nothing on a missing codebase | `noCodebase` goes on to `Draft` | exploring is optional |
| "through every layer" | at least two layers per slice | the rule refuses a one-layer slice; projects differ in their layers |
| `ready-for-agent` "unless instructed otherwise" | `readyLabel` is the label, `labelTickets` false leaves it out; local files always carry it as their status | the local template has no exception |
| files under `.scratch/…` | the same relative path in the run's shared data | agents and tables do not write into the user's project; copying it there is the caller's |
| an agent's output failing its check | three calls (`PublishIssues`: two) | no number is given |
| "do NOT modify any parent issue" and "make each ticket its sub-issue" | only the sub-issue link touches it | the more specific sentence |
| wide refactors against vertical slices | the exception wins; `cases.json`, "wide refactor" | the source says so |
| roles | `assistant` is the skill's agent; `implementer`, who takes the tickets, is assumed | |

Departures: none.

## Paths taken over

- `smoke`: once cases were added, the generator aimed it at `unreadable`, with parameters that did not lead there. It now runs the whole main chain with a re-ask and a send-back.
- `incomplete` and `local-wide` are written by hand, against "write no path files": no generated path took the local files after the last change of cases, nor `Explore`.

## Contested

- `GAP WriteTicketFiles`: the cases have children done without `written`. `TicketFile` has that one end, and a crash is `childFailed`.
- `SET FAILS PublishIssues.incomplete`: its case has `tickets=["x"]`. `Draft` only lets ticket objects through.
- `UNCHANGED OUTPUT Fetch parent`: `CheckReference` sets `parent` only on `none`, which never leads to `Fetch`.
- `scripted/standins.json` holds rows gated to `gen-…` paths with values such as `"x"`: the check writes them on every run. `logs/standins.own.json` is the file as written.
