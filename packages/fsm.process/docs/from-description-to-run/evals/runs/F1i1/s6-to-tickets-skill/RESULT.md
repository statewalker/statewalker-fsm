# Result

## Summary

The library turns a plan, spec or conversation into tracer-bullet tickets with blocking edges, has the user approve them, and publishes them as local files or tracker issues. It holds one process, `ToTickets` (11 states), with prompts for `Gather`, `Explore`, `Draft`, `WriteFiles` and `PublishIssue`. See `MAPPING.md`.

## Verification

**The library does not pass the final check**: 1 error, 14 warnings, and no paths were generated or run (`out/logs/check/exit.txt` is 1).

```
static: 1 error(s), 14 warning(s) (1 processes, 12/12 states reached, 5 ends witnessed; 11 table leaves, 1070 cases; 16 reads checked)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

```
ERROR VALID D1 (strict)   ToTickets: "ToTickets" scopes cells its states share without declaring them: file breakdown.md (Draft, Quiz); file exploration.md (Draft, Explore); file source-context.md (Draft, Explore, Gather); declare them in its cells (or inputs/outputs)
```
Real, unfixed: three working files shared between states are not declared in the root's cells (the merge declared only variables). Declaring them there is the fix the message names.

```
warn  RULE  NO CASE       ToTickets/Gather: gathered: no case makes its rule hold (when outputs.event == "gathered" && has(outputs.sourceIssue) && hasHeading(files["source-context.md"], "Source") && (vars.wor); it reads outputs.sourceIssue, files["source-context.md"], vars.workingReference together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (ToTickets/CheckSetup: the simulated data takes missing, not configured (the route's earlier inputs decide it))
```
The `gathered` rule of `Gather` has no example showing it can pass: the checker could not build data that gets past `CheckSetup`. The rule is unproven, not shown wrong.

```
warn  RULE  NO CASE       ToTickets/Explore: explored: no case makes its rule hold (when outputs.event == "explored" && hasHeading(files["exploration.md"], "Current state") && hasHeading(files["exploration.md"); unproved: the witness route's data could not be built (ToTickets/CheckSetup: the simulated data takes missing, not configured (the route's earlier inputs decide it))
```
The `explored` rule of `Explore` has no example showing it can pass: the checker could not build data that gets past `CheckSetup`. The rule is unproven, not shown wrong.

```
warn  RULE  NO CASE       ToTickets/Draft: drafted: no case makes its rule hold (when outputs.event == "drafted" && size(outputs.tickets) > 0 && outputs.featureSlug.matches("^[a-z0-9]+(-[a-z0-9]+)*$") && ou); it reads outputs.tickets, outputs.featureSlug, files["breakdown.md"] together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (ToTickets/CheckSetup: the simulated data takes missing, not configured (the route's earlier inputs decide it))
```
The `drafted` rule of `Draft` has no example showing it can pass: the checker could not build data that gets past `CheckSetup`. The rule is unproven, not shown wrong.

```
warn  RULE  NO CASE       ToTickets/PublishIssue: issuePublished: no case makes its rule hold (when outputs.event in ["issuePublished", "published"] && outputs.issue.n == size(vars.issues) + 1 && trim(outputs.issue.ref) ); it reads outputs.issue, vars.issues, vars.tickets together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (ToTickets/CheckSetup: the simulated data takes missing, not configured (the route's earlier inputs decide it))
```
The `issuePublished` rule of `PublishIssue` has no example showing it can pass: the checker could not build data that gets past `CheckSetup`. The rule is unproven, not shown wrong.

```
warn  RULE  NO CASE       ToTickets/PublishIssue: published: no case makes its rule hold (when outputs.event in ["issuePublished", "published"] && outputs.issue.n == size(vars.issues) + 1 && trim(outputs.issue.ref) ); it reads outputs.issue, vars.issues, vars.tickets together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (ToTickets/CheckSetup: the simulated data takes missing, not configured (the route's earlier inputs decide it))
```
The `published` rule of `PublishIssue` has no example showing it can pass: the checker could not build data that gets past `CheckSetup`. The rule is unproven, not shown wrong.

```
warn  RULE  UNREACHED     ToTickets/Gather: rule 1 (gathered) never holds in 242 cases
```
Same gap seen from the generated cases: none satisfies this `Gather` rule, so it is untested.

```
warn  RULE  UNREACHED     ToTickets/Explore: rule 1 (explored) never holds in 21 cases
```
Same gap seen from the generated cases: none satisfies this `Explore` rule, so it is untested.

```
warn  RULE  UNREACHED     ToTickets/Draft: rule 1 (drafted) never holds in 157 cases
```
Same gap seen from the generated cases: none satisfies this `Draft` rule, so it is untested.

```
warn  RULE  UNREACHED     ToTickets/PublishIssue: rule 1 (issuePublished) never holds in 194 cases
```
Same gap seen from the generated cases: none satisfies this `PublishIssue` rule, so it is untested.

```
warn  RULE  UNREACHED     ToTickets/PublishIssue: rule 2 (published) never holds in 194 cases
```
Same gap seen from the generated cases: none satisfies this `PublishIssue` rule, so it is untested.

```
warn  DATA  READ BEFORE WRITE ToTickets/AskSource problem: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead CheckSetup:configured Gather:unreadable)
```
`problem` is set in practice, since the `unreadable` rule requires it before `AskSource`; inferred from the rules, not tested.

```
warn  DATA  READ BEFORE WRITE ToTickets/Explore file:/source-context.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead CheckSetup:configured Gather:gathered)
```
`Explore` reads `source-context.md`, an optional output; the `gathered` rule requires its `## Source` heading, so it should exist. Inferred from the rules, not tested.

```
warn  DATA  READ BEFORE WRITE ToTickets/Draft file:/source-context.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead CheckSetup:configured Gather:gathered Explore:explored)
```
`Draft` reads `source-context.md`, an optional output; the `gathered` rule requires its `## Source` heading, so it should exist. Inferred from the rules, not tested.

```
warn  DATA  READ BEFORE WRITE ToTickets/PublishIssue sourceIssue: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead CheckSetup:configured Gather:gathered Explore:explored Draft:drafted Quiz:approved ChooseTracker:issueTracker)
```
The `gathered` rule requires `outputs.sourceIssue`, so it should be written before `PublishIssue`; inferred from the rules, not tested.

## Hierarchy

- `ToTickets`
  - `Ticketing` (the only part; depth 1, no sub-parts): `ReadSetup`, `CheckSetup`, `TellSetup`, `Gather`, `AskSource`, `Explore`, `Draft`, `Quiz`, `ChooseTracker`, `WriteFiles`, `PublishIssue`

Depth reached: 1 (`f1.json`: 2 rounds, 1 verify round; nothing unrefined or missing). Composites flattened because they hid no data: none.

## Restarts

none

## Ambiguities

Questions and the answers used:

- **q1, setup missing: does the run end or wait?** End after telling the user to run `/setup-matt-pocock-skills`; they can start again once setup is done.
- **q2, breakdown rejected or abandoned: how does it end?** `cancelled`, publishing nothing, only when the user explicitly stops. A rejection, even of everything, is feedback: redraft and ask again. Ending as cancelled on a stop is practice, not source text.
- **q3, reference cannot be fetched?** Tell the user and ask for a working reference or pasted content; never draft as if the source had been read. A stop ends as `cancelled`. This is practice, not source text.

Assumptions built into the chart (read from its rules and prompts):

- The setup counts as provided when the tracker has a non-empty `kind` and there is at least one triage label.
- Only `kind == "local"` means local files; any other kind is a real tracker.
- Closing, declining or letting the setup notice expire all end as `setupMissing`.
- Approval with non-empty feedback is refused; the user must choose revise or clear the feedback.
- A revision with no reason tells `Draft` to produce a different breakdown.
- A conversation with no source material at all is treated as unreadable.
- Before creating an issue, `PublishIssue` searches the tracker for one made by an earlier attempt.

Residue entries are listed under Departures.

## Departures

Recorded residue:

- `ToTickets/WriteFiles`: A table reads only files named literally, so the rule checks the reported path of each ticket's file, not that the file exists or what it holds.
- `ToTickets/PublishIssue`: A table cannot read the tracker, so the issue, its blocking links, sub-issue link, label and the untouched parent rest on the agent's claim; the rule checks only the ticket number and a reference.

Also noticed while writing this report (not in the residue):

- A `checkFailed` or `failed` end from `WriteFiles` or `PublishIssue` can leave some tickets published, although the root outcome says "otherwise no ticket is published".
- "Apply the `ready-for-agent` triage label unless instructed otherwise": `PublishIssue` and `WriteFiles` do not receive the conversation, so an override given only there may not reach them; `readyLabel` is the reliable way to set it.

## Sequence

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  actor Person
  participant ToTickets_agent as ToTickets agent
  ToTickets->>Person: TellSetup: asks notice
  Person-->>ToTickets: answers notice
  ToTickets->>ToTickets_agent: Gather (source-context.md, conversation, pasted, tracker, workingReference)
  ToTickets_agent-->>ToTickets: source-context.md, Gather_rounds, problem, sourceIssue
  ToTickets->>ToTickets_agent: Explore (exploration.md, source-context.md, codebase)
  ToTickets_agent-->>ToTickets: exploration.md, Explore_rounds
  ToTickets->>Person: AskSource: asks source
  Person-->>ToTickets: answers source
  ToTickets->>ToTickets_agent: Draft (breakdown.md, exploration.md, source-context.md, feedback)
  ToTickets_agent-->>ToTickets: breakdown.md, Draft_rounds, featureSlug, tickets
  ToTickets->>Person: Quiz: asks breakdown
  Person-->>ToTickets: answers breakdown
  ToTickets->>ToTickets_agent: WriteFiles (codebase, featureSlug, localTicketsRoot, readyLabel, tickets)
  ToTickets_agent-->>ToTickets: WriteFiles_rounds, localFiles
  ToTickets->>ToTickets_agent: PublishIssue (issues, readyLabel, sourceIssue, tickets, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssue_rounds, issue, issues
  Note over ToTickets: again: AskSource —provided→ Gather
  Note over ToTickets: again: Quiz —changesRequested→ Draft
```
