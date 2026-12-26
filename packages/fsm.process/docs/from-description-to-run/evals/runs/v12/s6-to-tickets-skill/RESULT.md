# RESULT

**The static check did not pass (`verified` is false): the `Draw` stage failed with two `ERROR` findings. The work is exported unproved.**

The library is `processes/ToTickets/`; the mapping from the source is `MAPPING.md`.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
STAGE FAILED (Draw: Check: static: ERROR REACH END UNREACHED ToTickets end notApproved: reached only through an event no input produces (DraftTickets:drafted); static: ERROR REACH END UNREACHED ToTickets end published: reached only through an event no input produces (DraftTickets:drafted); advisory: data scope: warning D5 ToTickets ToTickets/PublishToTracker: "PublishToTracker" shares 2 cells inside and 8 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports).)
```

The static check did not find the work free of errors. Its `ERROR` findings, as the summary's `STAGE FAILED` line holds them:

- `static: ERROR REACH END UNREACHED ToTickets end notApproved: reached only through an event no input produces (DraftTickets:drafted)`
- `static: ERROR REACH END UNREACHED ToTickets end published: reached only through an event no input produces (DraftTickets:drafted)`

Both ends lie behind `DraftTickets` `drafted`: the check produced no input that satisfies that event's rule. So the check has not shown that a run can get past drafting to the review, to publishing or to `notApproved`. The files here do not settle whether the rule in `processes/ToTickets/` can never hold or the check only failed to build an input for it. That is the first thing to look at.

## Stage failures

The work so far is exported unproved.

- stage `Draw`, reason:

```
Check: static: ERROR REACH END UNREACHED ToTickets end notApproved: reached only through an event no input produces (DraftTickets:drafted); static: ERROR REACH END UNREACHED ToTickets end published: reached only through an event no input produces (DraftTickets:drafted); advisory: data scope: warning D5 ToTickets ToTickets/PublishToTracker: "PublishToTracker" shares 2 cells inside and 8 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports).
```

## Contested checks

For the owner to judge: no stage settled this.

- stage `Validate`
  - check: `logs/residue.json: ToTickets/WriteTicketFiles is a departure, but its reason ("The source says each ticket is written to the repository under the local ticket template, without specific file paths or") names something the tables do: a form showing the run's data is ${} in its message and defaults, a fan-out is spawn with its join in the rules, a composed file or a child's result is w`
  - reason: `contested: No table can express this: the ticket files are written into the user's repository (the codebase parameter), outside the run. A write composes only the run's own or shared files, and no rule can read the repository, so the template, the ban on file paths and code snippets and the untouched parent is`

(Both texts are cut off where they stand in the input.)

## Verification

`logs/check/summary.txt` holds no `static:` line, no `warn` line and no `paths:` line. Its `ERROR` findings are the two quoted above, inside the `STAGE FAILED` line. The same line carries one advisory, `warning D5` on `ToTickets/PublishToTracker` (a group that shares few cells inside and many across).

So there are no counts of states reached, ends witnessed, cases or reads checked, and no generated path was run. `logs/coverage.json` shows `static` as null and its error and warning counts as 0; those zeros are not a clean result.

A passing check would have proved every state and end reachable from the start (each with a witness), every trigger deterministic and able to produce the events its transitions need, every read written on the way in, and each generated path run to its end. **None of this is established here.** No path was written by an agent.

The `MAPPING.md` lint passed (`MAPPING.md: ok`). It checks the mapping's coverage of the charts, not the process's behaviour.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-works-frontier` | Who works the published tickets: an implementing agent after this run has ended, or this run's agent as a further stage after publishing? | An implementing agent, outside this run. The process is to "Break a plan, spec, or the current conversation into a set of tracer-bullet tickets ... published to the configured tracker", and the tickets are labelled `ready-for-agent` because they are "agent-grabbable by construction": whoever grabs them works the frontier. | fact | expert |
| `data:feature-slug` | Nothing provides the feature slug used in the local ticket path. Where does it come from? | The agent derives it from the plan or spec title (or from the feature's subject when the source is only a conversation), as a short kebab-case name. This is practice, not text: the text gives only the path pattern `.scratch/<feature-slug>/issues/<NN>-<slug>.md`. It needs no separate question to the user. | fact | expert |
| `outside:setup-config-location` | Where does the run find the tracker and label configuration that the setup skill provides? | In files in the repository, at a location a run parameter names. The text says only that the tracker and label vocabulary "should have been provided to you", but it also refers to a "tracker doc", and a setup done once per repository naturally leaves its result there. If the configuration is missing, "tell the user to run `/setup-matt-pocock-skills`" rather than guess a tracker. | assume | expert |
| `outside:tracker-access` | How does the run reach a real issue tracker to read and publish issues? | An agent uses the command-line tool the tracker doc names. The text requires it to "publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers"; files left for someone else to publish would have no real identifiers and would not complete the publishing step. | assume | expert |
| `outside:codebase-access` | Which codebase does the run explore, and where do local ticket files go? | A repository directory named by a run parameter, used for both. The local path `.scratch/<feature-slug>/issues/` is relative, and by ordinary practice that means relative to the root of the repository being worked on; a second parameter is not needed. | assume | expert |
| `states:condition:ExploreCodebase` | What decides that the codebase has already been explored, so that the exploration is not done again? | The agent judges it from the conversation context it was given. The text addresses the condition to the agent: "If you have not already explored the codebase, do so", and the process works "from whatever is already in the conversation context". If the context shows no exploration, explore. | fact | expert |
| `states:bound:DraftTickets` | How many times may the agent draft the breakdown before the work ends, when a migrate batch still has no ticket of its own or a ticket misses its title, what it delivers or its blocking edges? | 3. The text sets no limit; these are simple completeness defects, so three drafts should be enough to fix them, and further failure means a person should look. This bound covers only the agent's own redrafts of an incomplete breakdown, not the rounds with the user, which "Iterate until the user approves the breakdown." | assume | expert |
| `states:decline:ReviewBreakdown` | What happens when the user does not want to go on with the breakdown at all? | The run ends as notApproved and nothing is published. The text names no such way out, but only "the approved tickets" are to be published, and a user must be able to abandon a breakdown. | assume | expert |
| `states:frontier:I53` | Does this run also implement the published tickets, frontier first, or does it end once they are published? | It ends once they are published; the frontier rule is for whoever picks the tickets up. The last step is "Publish the tickets to the configured tracker", no step describes implementing, and each slice is "sized to fit in a single fresh context window", so it is meant for a separate session. | fact | expert |
| `gap:conflict:I22+I28` | Which rule wins: Every slice is vertical, but a wide refactor is not forced into one: the exception (I28) wins for a wide refactor, which is sequenced as expand, migrate, contract.? | The exception (I28) wins for a wide refactor: "Wide refactors are the exception to vertical slicing" and "Don't force it into a tracer bullet; sequence it as expand–contract". All other work stays in vertical slices. | fact | expert |
| `gap:conflict:I33+I35` | Which rule wins: CI stays green batch to batch, but when the batches can't stay green alone green is promised only at the final integrate-and-verify ticket: the more specific I35 wins there.? | I35 wins, only where the batches can't stay green alone: "keep the sequence but let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there". Otherwise CI stays green batch to batch. | fact | expert |
| `gap:conflict:I54+I51` | Which rule wins: No parent issue is modified, yet each ticket is made a sub-issue of the source issue, which links it to that parent: the more specific I51 wins for the sub-issue link only; the parent is otherwise neither closed nor modified.? | I51 wins for the sub-issue link only: "If the source was an existing issue, make each ticket its sub-issue". Beyond that link, "Do NOT close or modify any parent issue". Reading the link as not being a forbidden modification is practice; the text does not say it outright. | fact | expert |
| `gap:conflict:I65+I66` | Which rule wins: Tickets avoid code snippets, except a prototype's snippet that encodes a decision more precisely than prose can: the exception (I66) wins for it, trimmed to its decision-rich parts.? | The exception (I66) wins for such a snippet: "Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it and note briefly that it came from a prototype. Trim to the decision-rich parts". All other snippets and specific file paths are avoided. | fact | expert |

No question is left open.

## Assumptions

Each `assume` answer is an assumption of the result, with its reason:

- `outside:setup-config-location`: In files in the repository, at a location a run parameter names. The text says only that the tracker and label vocabulary "should have been provided to you", but it also refers to a "tracker doc", and a setup done once per repository naturally leaves its result there. If the configuration is missing, "tell the user to run `/setup-matt-pocock-skills`" rather than guess a tracker.
- `outside:tracker-access`: An agent uses the command-line tool the tracker doc names. The text requires it to "publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers"; files left for someone else to publish would have no real identifiers and would not complete the publishing step.
- `outside:codebase-access`: A repository directory named by a run parameter, used for both. The local path `.scratch/<feature-slug>/issues/` is relative, and by ordinary practice that means relative to the root of the repository being worked on; a second parameter is not needed.
- `states:bound:DraftTickets`: 3. The text sets no limit; these are simple completeness defects, so three drafts should be enough to fix them, and further failure means a person should look. This bound covers only the agent's own redrafts of an incomplete breakdown, not the rounds with the user, which "Iterate until the user approves the breakdown."
- `states:decline:ReviewBreakdown`: The run ends as notApproved and nothing is published. The text names no such way out, but only "the approved tickets" are to be published, and a user must be able to abandon a breakdown.

The Cast also marks the implementing agent as an assumed role, outside the run.

## Outside resources and their fakes

- **Tracker:** for a real tracker, a script standing in for its command-line tool that answers in that tool's format, keeps issues, comments, labels, blocking links and sub-issues in a hidden folder and logs each call, with a switch for no native blocking; for local files, a plain git repository whose `.scratch` folder is inspected after the run.
- **Setup-skill configuration:** a folder of configuration files in the fake repository (tracker doc and label vocabulary), left out to exercise `setupMissing`.
- **Codebase:** a plain git repository, only read by exploration and the spec reference, with some code, a glossary, an ADR and a spec file.
- **Referenced web page:** a folder of saved pages served to a script standing in for the fetch command, which logs each call.

These are descriptions from the model. No fake was built or run.

## Ambiguities of the source and the decisions taken

- Vertical slices against wide refactors: the exception wins for a wide refactor (expand, migrate, contract).
- CI green batch to batch against batches that cannot stay green alone: in that case only, a shared integration branch and a final integrate-and-verify ticket, where green is promised.
- No parent issue modified against each ticket being a sub-issue: the sub-issue link only.
- No code snippets against a prototype's decision-rich snippet: that snippet is inlined, trimmed, with a note.
- "If you have not already explored the codebase": the agent judges it from the conversation context.
- The frontier rule: for whoever picks up the tickets; the run ends at publishing.
- The feature slug is not given: the agent derives it from the plan or spec title, or the feature's subject.
- Where the setup lives, how the tracker is reached, which repository is used, the draft bound and the way to decline: see the assumptions.

## Sequence

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: CheckSetup (codebase, trackerConfigPath)
  ToTickets_agent-->>ToTickets: CheckSetup_rounds, drafts, tracker
  ToTickets->>ToTickets_agent: GatherContext (context.md, codebase, conversation, reference, request, trackerConfigPath)
  ToTickets_agent-->>ToTickets: context.md, GatherContext_rounds, sourceIssue
  ToTickets->>ToTickets_agent: ExploreCodebase (context.md, exploration.md, codebase, conversation)
  ToTickets_agent-->>ToTickets: exploration.md, ExploreCodebase_rounds
  ToTickets->>ToTickets_agent: DraftTickets (breakdown.json, context.md, exploration.md, codebase, drafts, feedback, maxDrafts, request)
  ToTickets_agent-->>ToTickets: breakdown.json, DraftTickets_rounds, batches, breakdownList, drafts, sharedBranch, tickets
  ToTickets->>role_user: ReviewBreakdown: asks reviewBreakdown
  role_user-->>ToTickets: answers reviewBreakdown
  Note over ToTickets: PublishToTracker
  ToTickets->>ToTickets_agent: WriteTicketFiles (breakdown.json, context.md, published.json, codebase, request, tickets, triageLabel)
  ToTickets_agent-->>ToTickets: published.json, WriteTicketFiles_rounds, ticketFiles
  ToTickets->>ToTickets_agent: PublishIssues (breakdown.json, context.md, published.json, codebase, request, sourceIssue, tickets, trackerConfigPath, triageLabel)
  ToTickets_agent-->>ToTickets: published.json, PublishIssues_rounds, ticketIssues
  Note over ToTickets: again: ReviewBreakdown —changesAsked→ DraftTickets
```

## Library

Tables only: 9 table leaves, 15 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ToTickets` | 9 | 15 | 1 | 0 | 1 | small 2, normal 3, big 1 | low 2, medium 3, high 1 |

## Departures

What the source says that the tables do not express, and what the library does instead. None was asked of the owner.

- `ToTickets/CheckSetup` (departure; not asked of the owner): The source says the tracker and triage label vocabulary should have been provided, and the model reads this as a decision. The setup lives in the user's repository, which no rule can read, so an agent reads it and reports the setup as provided or absent; the table routes on that report.
- `ToTickets/WriteTicketFiles` (departure; not asked of the owner): The source says each ticket is written to the repository at .scratch/<feature-slug>/issues/<NN>-<slug>.md under the local ticket template, without specific file paths or code snippets, leaving any parent issue unchanged. The table checks only the agent's own report (one entry per approved ticket, under an issues folder): the repository is outside the run's files, so no rule can read what was actually written there.
- `ToTickets/PublishIssues` (departure; not asked of the owner): The source says the issues are published blockers first, with blocking edges, label and sub-issue link, without closing or modifying a parent issue. The tracker is an outside system no rule can query: the table checks only the agent's own report of its issues, and the publishing order, the issue bodies and the untouched parent rest on the agent's prompt.

## Next step

First settle the two `ERROR` findings on `DraftTickets` `drafted` and run the static check again. Then run the library with the real agents on a real input: `logs/coverage.json` lists six agent states (`CheckSetup`, `GatherContext`, `ExploreCodebase`, `DraftTickets`, `WriteTicketFiles`, `PublishIssues`).
