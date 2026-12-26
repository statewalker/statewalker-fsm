# RESULT: To Tickets

The agent skill `to-tickets` as one process of tables, without trigger or handler code. The Reviewer accepted it with six minor findings, all left open below. The last check has no hard and no advisory finding, and all 10 smoke paths pass on the scripted stand-ins. No real agent has run it.

The Designer ran the check script four times; each run includes one `validate --strict`. The fourth run is on the library as it stands.

## Processes

**`ToTickets`** breaks a plan, spec or conversation into tracer-bullet tickets with their blocking edges, quizzes the user until they approve, and publishes the tickets to the configured tracker. It spawns no process: tickets are published in one ordered pass, because a ticket's edges need the identifiers of the blockers published before it.

| part | states |
| --- | --- |
| root | `CheckSetup` (decision), `TellSetup` (writes `setup-needed.md`), `ChooseTracker` (decision), `PublishLocal` and `PublishIssues` (agent), `TellUnpublished` (writes `unpublished.md`) |
| `Gather` | `GatherContext` (agent), `AskSource` (form) |
| `Breakdown` | `CheckExplored` (decision), `ExploreCodebase` and `DraftTickets` (agent), `QuizUser` (form) |

Ends: `published`, `setupMissing`, `cancelled`, `failed`, `timedOut`.

## Owner answers

| id | answer that held | honoured by |
| --- | --- | --- |
| `q1` | An unusable source: say what is wrong and ask for another reference or the text, until there is usable material; a decline stops the run with nothing published; never draft from a source that could not be read. | `GatherContext` `sourceUnusable` to `AskSource`, `sourceGiven` back, `cancelled` on a decline; the `GatherContext` prompt forbids passing on an unread source |
| `q2` | The process ends once the approved tickets are published; "Work the frontier" is the order they are picked up in afterwards. | the end `published`; no implementing state |
| `q3` (assumption: the text is silent) | Publishing that stops: report the run as failed, keep what is published, tell the user what is and is not, delete nothing, no automatic retry. | `publishingStopped`, `checkFailed`, `failed` and `timedOut` of both publishing states go to `TellUnpublished`, then the end `failed`. Two open findings touch this answer (1 and 2 below) |
| `q4` (assumption: the text is silent) | Never overwrite ticket files; take a new feature slug and number from `01`. | the `PublishLocal` prompt only; no rule can check it |

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| "Do NOT close or modify any parent issue" and "make each ticket its sub-issue" | The link is made; the parent's title, body, labels, comments and state stay untouched. |
| "vertical, NOT a horizontal slice" and "Wide refactors are the exception" | Expand–contract for a wide refactor only; the layers rule applies to `slice` tickets. |
| "Blocked by" in the template and "Omit this section when blockers were set as native edges" | The section stands only where the tracker has no native links. |
| "(optional)" and "If you have not already explored the codebase, do so" | Exploring is skipped only when the caller gives `explored`. |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `labelInstruction` changes the label on a real tracker; a local file keeps its fixed status line. |
| "The issue tracker and triage label vocabulary should have been provided" | Either one missing ends in `setupMissing`, for local files too. The run does not resume after the setup: the user starts again. |
| "If the source was an existing issue" | Only an issue on the configured tracker is a parent. |
| The user declines a form (not in the source) | A new end, `cancelled`, with nothing published. |
| Acceptance criteria are in the templates, not in the quiz list | Drafted with the tickets; the quiz shows the three named fields only. |
| `<feature-slug>` and `<slug>` are undefined | Short kebab-case names, chosen by the publishing agent. |
| How often a failed check is retried (not in the source) | Three calls for gathering, exploring and drafting, then `failed`; two for publishing, the second to correct the record only. |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the reference (spec, issue, URL) | `reference` | `fixtures/repo/docs/spec.md`, `docs/rename-spec.md`, and issue 12 of the fake `gh` |
| the code base, its glossary and ADRs | `codebase` | `fixtures/repo`; `repo-used`, built by `fixtures/setup.sh`, where an earlier run left ticket files |
| a real issue tracker | `tracker`, `labels` | `fixtures/bin/gh`: `acme/shop` (native blocking links), `acme/legacy` (none), `acme/locked` (refuses the third new issue) |
| the tracker's instructions | `tracker.doc` | `fixtures/repo/docs/agents/issue-tracker.md` |

`/setup-matt-pocock-skills` is named to the user and never run, so it has no fake. Only GitHub is faked; the prompt covers other trackers in general terms.

## Departures

- **"COMPLETE path through every layer"**: a table cannot know a project's layers. The rule asks each slice for at least two; the prompt asks for all.
- **Prompt only, with no rule**: ticket size, glossary words, ADRs, and no file paths or code snippets.
- **What was really published**: a table cannot read the tracker or the code base. The rules check `published.json`, the agent's own record.
- **A label asked for by `labelInstruction`** is not checked.
- **An unusable source** still writes `work.md`, holding only what was tried, so that every route gives the file a writer.
- **No composite for publishing**: its states share too little data, and `validate` warned (D5).
- **Names changed from the analysis**: `told` became `setupMissing` and `failed`, `ticketsPublished` became `published`, and `checkFailed` was added for a record that fails its check twice.

## Findings left

Nothing is contested. The Reviewer's six minor findings are open: the library was accepted, so it was not changed after the review.

1. **A stop after the last ticket was created.** `publishingStopped` accepts only a record shorter than the approved list. If the last issue exists but its link fails, a truthful record is rejected and the agent is pushed to drop a ticket the tracker holds, which the user might then publish twice. Fix: accept a full record too, and say in the prompt that a created issue always stays in it. This is the one to fix first.
2. **`unpublished.md` after `checkFailed`** shows the user the message meant for the agent, and lists references from an unverified record as published with no warning. Fix: give that case its own wording.
3. **Approving with changes filled in** publishes and ignores the changes. Fix: ask again when both are given.
4. **Routes no smoke path takes**: the `failed` and `timedOut` ends, `TellUnpublished` and the `revise` rounds. The check also marks three hand-offs whose value no path checks: `problem` to `AskSource`, `feedback` to `DraftTickets`, `published.json` to `TellUnpublished`.
5. **Two `GatherContext` stand-in rows are keyed on the path's file name** (for `smoke-ToTickets-cancelled`, `-cancelled-4` and `-published-3`). All smoke paths start with the same reference, so no input tells the cases apart; if the generator renumbers its paths, the rows must follow.
6. **An `integrate` ticket** is checked as blocked by every migrate ticket only. The prompt asks for every ticket of the sequence.

## Untested

- **Agent content**: no real agent has run, so the prompts, and whether an agent follows them, are unproved. The stand-ins return fixed tickets and publish nothing outside the run.
- **Real outside systems**: no real tracker was used. The fake `gh` was tried by hand for creating an issue, reading its id, a sub-issue link, viewing an issue, refusing a command without a repository, and the 404 without native links. Setting a blocking link and `acme/locked`'s refusal were not tried.
- **Stopped publishing**: two scratch runs on the stand-ins (a refusal at the third issue, and an agent failure with no record) ended `failed` with the expected `unpublished.md`. One heading of that file was reworded afterwards and those runs were not repeated. `checkFailed` and `timedOut` were never run.
- **Other scratch runs**: a rename with edges as text, and a folder already holding tickets, both ended `published`. The new folder there was the stand-in's fixed answer, not proof that a real agent avoids overwriting.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (ToTickets 40 pairs, 16 covering routes)
cases: ok (12 table leaves, 12518 cases, 29 from cases.json)
paths-needed: 9 crossings, 3 no path checks
dataflow: ok (22 required reads checked on every route)
covering routes of ToTickets (16; 10 smoke paths):
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:approved → ChooseTracker:localFiles → PublishLocal:revise → PublishLocal:publishingStopped → TellUnpublished:failed
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:notExplored → Breakdown/ExploreCodebase:revise → Breakdown/ExploreCodebase:codeExplored → Breakdown/DraftTickets:timedOut
  CheckSetup:setupPresent → Gather/GatherContext:sourceUnusable → Gather/AskSource:sourceGiven → Gather/GatherContext:timedOut
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:approved → ChooseTracker:issueTracker → PublishIssues:revise → PublishIssues:published
  CheckSetup:setupAbsent → TellSetup:setupMissing
  CheckSetup:setupPresent → Gather/GatherContext:sourceUnusable → Gather/AskSource:reask → Gather/AskSource:cancelled
  CheckSetup:setupPresent → Gather/GatherContext:revise → Gather/GatherContext:revise → Gather/GatherContext:failed
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:reask → Breakdown/QuizUser:cancelled
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:revise → Breakdown/DraftTickets:revise → Breakdown/DraftTickets:failed
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:notExplored → Breakdown/ExploreCodebase:timedOut
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:changesRequested → Breakdown/DraftTickets:timedOut
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:approved → ChooseTracker:localFiles → PublishLocal:published
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:notExplored → Breakdown/ExploreCodebase:revise → Breakdown/ExploreCodebase:revise → Breakdown/ExploreCodebase:failed
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:approved → ChooseTracker:issueTracker → PublishIssues:publishingStopped → TellUnpublished:failed
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:approved → ChooseTracker:localFiles → PublishLocal:revise → PublishLocal:checkFailed → TellUnpublished:failed
  CheckSetup:setupPresent → Gather/GatherContext:gathered → Breakdown/CheckExplored:alreadyExplored → Breakdown/DraftTickets:drafted → Breakdown/QuizUser:approved → ChooseTracker:issueTracker → PublishIssues:revise → PublishIssues:checkFailed → TellUnpublished:failed
rule cases (one per leaf and event):
  ToTickets/CheckSetup:setupPresent ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/CheckSetup:setupAbsent ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/TellSetup:setupMissing ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/GatherContext:revise ← {"context":"Let us start with saving and listing.","reference":"","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package computes totals and the ui package renders t
  ToTickets/GatherContext:sourceUnusable ← {"context":"Let us start with saving and listing.","reference":"","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package computes totals and the ui package renders t
  ToTickets/GatherContext:gathered ← {"context":"Let us start with saving and listing.","reference":"","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package computes totals and the ui package renders t
  ToTickets/AskSource:reask ← source answered {"reference":" ","text":""}
  ToTickets/AskSource:cancelled ← source declined
  ToTickets/AskSource:sourceGiven ← source answered {"reference":"docs/spec.md"}
  ToTickets/CheckExplored:alreadyExplored ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/CheckExplored:notExplored ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"","labelInstruction":"","tracker":{"kind":"github","location":"acme/shop","doc":"doc
  ToTickets/ExploreCodebase:revise ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/ExploreCodebase:codeExplored ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/DraftTickets:revise ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/DraftTickets:drafted ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/QuizUser:approved ← quiz answered {"decision":"approve"}
  ToTickets/QuizUser:cancelled ← quiz declined
  ToTickets/QuizUser:reask ← quiz answered {"decision":"change","edges":" "}
  ToTickets/QuizUser:changesRequested ← quiz answered {"decision":"change","granularity":"Ticket 4 is too coarse.","split":"Split the out-of-stock lines off ticket 4."}
  ToTickets/ChooseTracker:issueTracker ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/ChooseTracker:localFiles ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/PublishLocal:revise ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/PublishLocal:published ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/PublishLocal:publishingStopped ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/PublishIssues:revise ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/PublishIssues:publishingStopped ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/PublishIssues:published ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
  ToTickets/TellUnpublished:failed ← {"context":"Let us start with saving and listing.","reference":"https://github.com/acme/shop/issues/12","explored":"## Current state\n\nBaskets are kept by the server, by id; the orders package comput
smoke: 10 path(s) generated: smoke-ToTickets-setupMissing, smoke-ToTickets-cancelled, smoke-ToTickets-cancelled-2, smoke-ToTickets-published, smoke-ToTickets-cancelled-3, smoke-ToTickets-published-2, smoke-ToTickets-cancelled-4, smoke-ToTickets-published-3, smoke-ToTickets-cancelled-5, smoke-ToTickets-published-4
  NEEDED      ToTickets: var problem (GatherContext → AskSource): no path checks it where it is used
  NEEDED      ToTickets: var feedback (QuizUser → DraftTickets): no path checks it where it is used
  NEEDED      ToTickets: file published.json (PublishLocal, PublishIssues → TellUnpublished): no path checks it where it is used
PASS       smoke-ToTickets-cancelled-2 (cancelled)
PASS       smoke-ToTickets-cancelled-3 (cancelled)
PASS       smoke-ToTickets-cancelled-4 (cancelled)
PASS       smoke-ToTickets-cancelled-5 (cancelled)
PASS       smoke-ToTickets-cancelled (cancelled)
PASS       smoke-ToTickets-published-2 (published)
PASS       smoke-ToTickets-published-3 (published)
PASS       smoke-ToTickets-published-4 (published)
PASS       smoke-ToTickets-published (published)
PASS       smoke-ToTickets-setupMissing (setupMissing)
smoke kept: 10 path(s); unreproduced: 0 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 0
```

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  Note over ToTickets: Gather
  ToTickets->>ToTickets_agent: GatherContext (work.md, codebase, context, reference, tracker)
  ToTickets_agent-->>ToTickets: work.md, GatherContext_rounds, parentIssue, problem
  ToTickets->>Person: AskSource: asks source
  Person-->>ToTickets: answers source
  Note over ToTickets: again: AskSource —sourceGiven→ GatherContext
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: DraftTickets (work.md, explored, feedback, tickets)
  ToTickets_agent-->>ToTickets: DraftTickets_rounds, tickets
  ToTickets->>ToTickets_agent: ExploreCodebase (codebase.md, work.md, codebase)
  ToTickets_agent-->>ToTickets: codebase.md, ExploreCodebase_rounds
  ToTickets->>Person: QuizUser: asks quiz
  Person-->>ToTickets: answers quiz
  Note over ToTickets: again: ExploreCodebase —codeExplored→ DraftTickets
  Note over ToTickets: again: QuizUser —changesRequested→ DraftTickets
  ToTickets->>ToTickets_agent: PublishLocal (published.json, codebase, tickets)
  ToTickets_agent-->>ToTickets: published.json, PublishLocal_rounds, stopped
  ToTickets->>ToTickets_agent: PublishIssues (published.json, codebase, labelInstruction, labels, parentIssue, tickets, tracker)
  ToTickets_agent-->>ToTickets: published.json, PublishIssues_rounds, stopped
  Note over ToTickets: again: PublishLocal —checkFailed→ TellUnpublished
  Note over ToTickets: again: PublishLocal —failed→ TellUnpublished
  Note over ToTickets: again: PublishLocal —timedOut→ TellUnpublished
  Note over ToTickets: again: PublishIssues —publishingStopped→ TellUnpublished
  Note over ToTickets: again: PublishIssues —checkFailed→ TellUnpublished
  Note over ToTickets: again: PublishIssues —failed→ TellUnpublished
  Note over ToTickets: again: PublishIssues —timedOut→ TellUnpublished
```

## Review

Verdict: `accepted`.

- **design** processes/ToTickets/process.fsm.json, PublishLocal and PublishIssues, rule publishingStopped: it requires size(published.json) < size(vars.tickets). When the last issue is created but its blocking link or sub-issue link fails, the record is complete and truthful, yet the rule rejects it. The send-back message asks for fewer entries than the approved tickets, which pushes the agent to drop a ticket the tracker holds. The user could then publish it a second time. Fix: Allow size(...) <= size(vars.tickets) in publishingStopped, and drop 'fewer than the approved ones' from its message. Say in PublishIssues.md that a created issue always stays in the record, even when a link fails. (minor)
- **design** TellUnpublished writes state.reason as what stopped the publishing. After checkFailed that reason is the failed rule's message to the agent ('Publish nothing again: look at what the tracker holds and correct published.json only...'), so unpublished.md shows the user an internal instruction. The refs from a record that failed its check are also listed under 'Published' without a warning. This comes from reading the engine's event-tables code; no smoke path reaches it. Fix: Give TellUnpublished its own wording for checkFailed, for example by testing whether stopped is set: 'The publication record could not be verified; check the tracker before relying on this list'. (minor)
- **design** QuizUser, rule approved: decision 'approve' with text in granularity, edges or split still publishes, and the requested changes are silently ignored. Publishing is an outside effect. Fix: Make approved require the three feedback fields to be empty, so a contradictory answer is asked again with a message. (minor)
- **design** No smoke path ends failed or timedOut, reaches TellUnpublished or takes a revise round. check.txt marks published.json -> TellUnpublished, problem -> AskSource and feedback -> DraftTickets as NEEDED (no path checks them where used). The covering routes reach these states statically, and MAPPING.md declares the gap and the Designer's scratch runs. Fix: Add paths for publishingStopped -> TellUnpublished, sourceUnusable -> sourceGiven and changesRequested -> drafted. Otherwise report the gap in RESULT.md. (minor)
- **design** scripted/standins.json: the first GatherContext rows are chosen by the smoke path's file name (when.path), so those paths depend on how the generator numbers them. Regenerated paths could play a different row. Fix: Key the unusable-source rows on an input, such as the reference or context a path supplies, where the generated paths allow it. Otherwise keep it noted in RESULT.md. (minor)
- **design** The DraftTickets rule 'drafted' requires contract and integrate tickets to be blocked only by the migrate tickets. For a shared integration branch the source says the sequence's tickets 'all block' the final integrate-and-verify ticket; the prompt says so, but the rule does not check the expand or contract edges. Fix: Optionally require an integrate ticket to be blocked by every other ticket of its refactor. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
