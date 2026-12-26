# MAPPING

The source (an agent skill, `/triage`) is mapped to one process, `Triage`, one run per invocation and per item. All quotes are the source's words.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Triage/CheckSetup` | a decision on the parameter `labels` (no default): all seven roles have a label, else the end `unconfigured` with `notice` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Triage/Interpret` | agent work: a router over the parameter `request`: `list`, `triageOne`, `move`, `unmatched` |
| "Query the issue tracker"; "**Unlabeled**", "**`needs-triage`**", "**`needs-info` with reporter activity since the last triage notes**"; "What's ready for agents to pick up?" | `Triage/Listing` › `ListItems` | agent work: `view` is `attention` (three buckets) or one state role |
| "present three buckets, oldest first"; "tag each line `[PR]` or `[issue]`"; "Show counts and a one-line summary per item" | `Listing/ComposeList` | code (a `write`): `list.md`, sorted by date, counted, tagged; then a decision: something to pick or not |
| "Let the maintainer pick." | `Listing/Pick` | a person's choice from the list |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `Triage/ReadItem` | agent work; first, since the roles must be checked "before doing anything else" |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies"; "If state roles conflict" | `Triage/CheckStanding` | a decision from data |
| "flag it and ask the maintainer before doing anything else" | `Triage/ResolveConflict` | a person's choice |
| the same transitions to `needs-triage`, and the role chosen in a conflict | `Triage/MarkRole` | agent work on the tracker: sets one state role, reads it back |
| "Parse any prior triage notes"; "Explore the codebase"; "(a) **redundancy**"; "(b) **prior rejection**" | `Triage/GatherContext` | agent work: one state, its checklist the headings of `context.md` |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Triage/Recommend` | agent work |
| "Wait for direction." | `Triage/Direct` | a person's step: verify the claim, or apply an outcome now |
| "Before any grilling, check that the claim holds up." | `Triage/Verify` | agent work; the verdict is `confirmed`, `failed` or `insufficient` |
| "Report what happened"; "Grill (if needed)" | `Triage/DecideOutcome` | a person's step: reads the report, settles the outcome or asks for grilling |
| "call the Skill tool twice, for \"grilling\" and \"domain-modeling\", and grill it into shape a round of questions at a time" | `Triage/Grill` | agent work, a round a visit; updates "`GLOSSARY.md`/ADRs inline" in the checkout |
| the answers to "a round of questions" | `Triage/AnswerRound` | a person's step |
| "The maintainer can override at any time; flag transitions that look unusual" | `Triage/CheckTransition` | a decision from data, after every state setting `state`: `Interpret`, `Direct`, `DecideOutcome` |
| "and ask before proceeding" | `Triage/ConfirmUnusual` | a person's approval |
| "Apply the outcome" (which comment each state asks for) | `Triage/PlanComment` | a decision from data: `commentKind` |
| (engine) an outcome lacking its category ("exactly one category role") or the "*why*" a wontfix depends on | `Triage/CompleteOutcome` | a person's step |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/OfferBrief` | a person's choice, quick override only |
| "`ready-for-agent`: post an agent brief comment"; "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/WriteBrief` | agent work: `comment.md` |
| "`needs-info`: post triage notes"; "`needs-triage`: … Optional comment if there's partial progress" | `Triage/WriteNotes` | agent work: `comment.md` by the template |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Triage/WriteClosing` | agent work: `comment.md`, and `out-of-scope.md` for a rejected enhancement |
| (engine) only a quick override is confirmed | `Triage/PlanApply` | a decision from data: `mode` |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Triage/ConfirmMove` | a person's approval, showing the comment as written |
| "apply the role"; "post"; "write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/Apply` | agent work on the tracker and the checkout; returns a record read back |
| (engine) the state the item is left in decides who acts next | `Triage/Finish` | a decision from data, one end per outcome |

## Moved, left out, or read one way

| sentence | where |
| --- | --- |
| "Every comment or issue posted … **must** start with this disclaimer" | in the prompts of `WriteBrief`, `WriteNotes` and `WriteClosing`; checked by each one's rule against the constant `disclaimer` before `Apply` can post; no state creates an issue |
| "covers them too: a PR is an issue with attached code" | the same states with `kind`; the deltas are in the prompts of `ReadItem` (the diff), `Verify` (check it out), `Recommend` and `WriteBrief` (what ready means for a PR) |
| "Discovery surfaces only *external* PRs"; "discovery-only; an explicitly named PR is always triaged regardless of author" | `ListItems`' prompt and rule (a PR must be `external`); `ReadItem`'s prompt reads a named item whoever its author is |
| "exactly one category role and one state role" | `Apply`'s rule on `rolesAfter`: the outcome's two roles and no other |
| "The actual label strings used in the issue tracker may differ" | the parameter `labels`, an input of the root, so of every agent; variables hold canonical roles, only the tracker's commands use labels |
| "Explore the codebase using the project's domain glossary, respecting ADRs" | `GatherContext`'s prompt |
| "report where you looked" | `GatherContext`: `searched`, required non-empty, and `## Redundancy` |
| "If found, it's an already-implemented `wontfix` (step 5)" | `Recommend`'s rule: `alreadyAt` set forces that recommendation; `Direct` then offers `apply` as its default (straight to step 5) |
| "confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `Verify`: `verdict`, and `codePath` required when confirmed; `insufficient` makes `needs-info` the default of `DecideOutcome` |
| "A confirmed verification makes a much stronger agent brief" | `verification.md` is an input of `WriteBrief`, whose prompt uses it |
| "note why it can't be delegated (judgment calls, external access, design decisions, manual testing)" | `WriteBrief`: `notDelegable` from these four, and a heading |
| "do **not** write to `.out-of-scope/`" (implemented) | `WriteClosing`'s rule: no path for that kind; `Apply`'s rule: nothing written |
| "Capture everything resolved during grilling under \"established so far\"" | `grilling.md` is an input of `WriteNotes`, whose prompt puts each decision there |
| "Questions must be specific and actionable, not \"please provide more info\"" | `WriteNotes`' prompt; the rule checks that there is a question, not its quality |
| "read them, check whether the reporter has answered any outstanding questions, and present an updated picture"; "Don't re-ask resolved questions" | `GatherContext` (`## Prior triage notes`), `Recommend` (`## Since the last triage`), shown by `Direct`; `Grill` and `WriteNotes` are told never to ask what is resolved |
| "Wait for direction": what the maintainer says holds | the `note` and `wontfixWhy` given at `Direct` stand through `Verify`, `Grill` and `DecideOutcome` while the state stays; the comment is written from them |
| "Skip grilling" (quick override) | a `move` never enters `Verify` or `Grill` |
| `disable-model-invocation`, the skill's name and description | out of scope: only the source's own runtime reads them |

## Required contents

| list | carried by |
| --- | --- |
| the needs-info template: heading, "What we've established so far", "What we still need from you (@reporter)" | `WriteNotes`' prompt and rule; the login is `reporter`, from `ReadItem` |
| AGENT-BRIEF.md (linked, not given) | the parameter `agentBriefDoc`, input of `WriteBrief`; a short fake |
| OUT-OF-SCOPE.md (linked, not given) | the parameter `outOfScopeDoc`, input of `WriteClosing`; a short fake |
| the issue-tracker config | the parameter `trackerConfig`, an input of the root, so of every agent; a fake |

## Two sentences on one case

| sentences | order chosen |
| --- | --- |
| "trust them and apply the role directly" and "flag transitions that look unusual and ask before proceeding" | a quick override the state machine names is only confirmed (`ConfirmMove`); an unusual one is flagged first (`ConfirmUnusual`), then confirmed |
| "Confirm what you're about to do … then act" and "ask whether they want to write an agent brief" | the question first (`OfferBrief`), so the confirmation can show the comment |
| "`ready-for-agent`: post an agent brief" and the same question | a triage always posts the brief; a quick override asks |
| "Wait for direction" and "Verify the claim. Before any grilling" | the maintainer may apply an outcome at `Direct`; grilling always comes after `Verify` (`verifyFirst`) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no label mapping | `unconfigured` end, `notice` naming the command |
| a request triage does not do; an item the tracker lacks | `unmatched` end, `notice` saying what is missing (assumed: the source names no such case) |
| nothing needs attention, a list of one role, or the maintainer picks nothing | `listed` end, `list.md` holding the list |
| an answer not on the list | `Pick` `reask` (unbounded: the maintainer may decline) |
| conflicting state roles, in a triage and in an override | `conflicting` to `ResolveConflict`, then `CheckStanding` again; a triage marks the role chosen, an override leaves the labels to `Apply` |
| an unlabeled item, or `needs-info` with a reply | `toMark` to `MarkRole`, then `GatherContext` |
| the maintainer asks for grilling before any verification | `verifyFirst` to `Verify` |
| "a round of questions at a time" | `Grill` `asked`, `AnswerRound` `answered`, `Grill` again (unbounded: a person answers each round, and may decline: `stopped` goes on to `DecideOutcome` with what is resolved) |
| the outcome is unsettled after grilling | `DecideOutcome` `grill` again (unbounded: the maintainer chooses) |
| an unusual move refused | a triage: `reconsidered` back to `DecideOutcome` with the reason; an override: `cancelled` |
| a part of the outcome missing | `incomplete` to `CompleteOutcome`, then `PlanComment` again |
| the maintainer declines `ResolveConflict`, `Direct`, `DecideOutcome`, `ConfirmUnusual`, `CompleteOutcome` or `ConfirmMove`, or rejects at `ConfirmMove` | `cancelled` end (assumed: the source names no such end), `notice` naming the step; no outcome applied |
| the maintainer declines `OfferBrief` | `briefSkipped`: on without a brief |
| an agent's output fails its check | `revise` back to the same state; `checkFailed` on the third (`MarkRole` and `Apply`: on the second, the send-back correcting the record only) |
| an agent cannot work (the tracker out of reach) | `failed` end |
| waiting on the reporter | the `needsInfo` end, not a wait: the reply starts the work anew, by a new invocation that finds the item in the third bucket; `CheckStanding` then returns it to `needs-triage` |
| end `readyForAgent` | every route: labels set; the brief posted, except on an override that did not want one |
| end `readyForHuman` | the brief posted, with why it cannot be delegated |
| end `needsInfo` | the triage notes posted, with at least one question |
| end `needsTriage` | the role applied; progress notes when the maintainer asked for them |
| end `alreadyImplemented` | the comment says where it lives; closed; nothing in `.out-of-scope/` |
| end `rejected` | a bug: explained, closed; an enhancement: entry written, linked, closed |

## Outside resources

| resource | carried by |
| --- | --- |
| the issue tracker | `repo`; read by `ListItems`, `ReadItem`, `Verify`; changed by `MarkRole` and `Apply` only; fake: `fixtures/bin/gh` |
| the project's checkout (code, `GLOSSARY.md`, ADRs, `.out-of-scope/`) | `codebase`; changed by `Grill` (glossary, ADRs) and `Apply` (`.out-of-scope/`) only; fake: `fixtures/csvkit` |
| the three documents | `trackerConfig`, `agentBriefDoc`, `outOfScopeDoc`; fakes: `fixtures/docs` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `Pick`, `ResolveConflict`, `Direct`, `DecideOutcome`, `AnswerRound`, `ConfirmUnusual`, `CompleteOutcome`, `OfferBrief`, `ConfirmMove` | `picked`, `listed` (`Pick`), `resolved`, `verify`, `settled`, `grill`, `verifyFirst`, `answered`, `stopped`, `confirmed`, `reconsidered`, `completed`, `briefWanted`, `briefSkipped`, `cancelled` |
| triager (the skill's one agent) | `Interpret`, `ListItems`, `ReadItem`, `MarkRole`, `GatherContext`, `Recommend`, `Verify`, `Grill`, `WriteBrief`, `WriteNotes`, `WriteClosing`, `Apply` | `list`, `triageOne`, `move`, `unmatched`, `found`, `itemRead`, `marked`, `gathered`, `recommended`, `verified`, `asked`, `shaped`, `written`, `applied`, `failed` (engine) |
| reporter | out of run (`needsInfo`) | - |
| AFK agent | out of run (`readyForAgent`) | - |
| human implementer | out of run (`readyForHuman`) | - |
| (check) | `CheckSetup`, `CheckStanding`, `CheckTransition` | `configured`, `unconfigured`, `conflicting`, `toMove`, `toMark`, `toTriage`, `usual`, `unusual`; `revise`, `checkFailed` of every agent state |
| (decision) | `ComposeList`, `PlanComment`, `PlanApply`, `Finish` | `toPick`, `listed` (`ComposeList`), `incomplete`, `briefOpen`, `toBrief`, `toNotes`, `toClosing`, `noComment`, `toConfirm`, `toApply`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |

## Goals

- `Triage`'s outcome "the items asked for are listed" (`listed`): `ListItems` (the entries), `ComposeList` (`list.md`).
- "the item carries exactly one category role and one state role" (`readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`): `Direct`, `DecideOutcome` or `Interpret` (which roles), `CompleteOutcome` (a missing category), `Apply` (on the tracker), `Finish` (the end).
- "with the comment its outcome requires posted" (the same ends): `PlanComment` (which), `WriteBrief`, `WriteNotes`, `WriteClosing` (the text), `Apply` (posted).
- "and a wontfix closed" (`alreadyImplemented`, `rejected`): `Apply`.
- "when it could not be, notice says why" (`unconfigured`, `unmatched`, `cancelled`): `CheckSetup`, `Interpret`, `ReadItem`, and each form's decline. On `failed` and `checkFailed` the engine's facts say why.
- `Listing`'s outcome: "list.md shows the items" `ComposeList`; "item is the one the maintainer picked" `Pick`.
- Actions the source assigns: "post" and "close": the triager, `Apply`; "write to `.out-of-scope/`": the triager, `WriteClosing` (the text) and `Apply` (the file); "updating `GLOSSARY.md`/ADRs": the triager, `Grill`.
