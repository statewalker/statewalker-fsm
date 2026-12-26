# MAPPING

Source: the agent skill `triage` (`source.md`). One process, `Triage`, one item per run. No child process: the source works on one item at a time.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Setup` | a decision on the parameter `labels`; missing: the `unconfigured` end, `notice` saying what to run |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work (a classification) of the parameter `request`; one event per kind of example |
| (engine) a request naming none of the four kinds, or an item the tracker does not have (serves "Interpret the request and act") | `Clarify` | a person's step; the answer goes back to `Interpret` |
| (engine) the listing phase: the lists and the pick share the listed items | `Listing` | a composite, entered on the kind of list |
| "Query the issue tracker and present three buckets, oldest first" | `ShowAttention`, then `Pick` | agent work returning the items; the form sorts, counts and shows them |
| "What's ready for agents to pick up?" | `ShowRole`, then `Pick` | agent work: the items with one state role, shown the same way |
| "Show counts and a one-line summary per item. Let the maintainer pick" | `Pick` | a person's choice; no pick ends the run |
| "Resolve a bare `#42` to an issue or PR per the tracker config" | `Look` | agent work: the item's kind, roles, reporter; the first step on any named item, whichever way it was named |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Look` (`conflicting`), `ResolveConflict` | the check's own event, a person's choice; before both the triage and the override |
| (engine) triage or quick override, once the item is known (serves "Interpret the request and act") | `Route` | a decision on `mode` |
| "Triage a specific issue or PR", its steps 1 to 4 | `Evaluation` | a composite: its states share the findings, the recommendation, the verification and the wish to grill |
| "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `Gather` | agent work, one checklist: the item, prior notes, the codebase, the two checks |
| "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Recommend` | agent work |
| "Wait for direction" | `Direct` | a person's step: category, state, why closed, grill or not |
| (engine) which step comes next after the direction (serves the order of steps 3, 4, 5) | `NextStep` | a decision |
| "Verify the claim. Before any grilling, check that the claim holds up" | `Verify` | agent work; three verdicts |
| "Grill (if needed) ... a round of questions at a time" | `Grilling` with `Grill`, `Answer` | agent work and a person's answers, a loop |
| "flag transitions that look unusual and ask before proceeding" | `Transition`, `ConfirmUnusual` | a decision, a person's approval; after the last setter of `target` on both ways in |
| "Apply the outcome" | `Outcome` | a composite: the comment, its confirmation, the effect |
| (engine) which comment the outcome takes (serves the list of step 5) | `Kind` | a decision |
| "ask whether they want to write an agent brief" | `AskBrief` | a person's step, override to `ready-for-agent` only |
| (engine) "the comment depending on *why*": an override to `wontfix` that did not say why | `AskWhy` | a person's step |
| "post an agent brief comment"; "same structure as an agent brief, but note why it can't be delegated" | `WriteBrief`, `Apply` | agent work: drafted and checked, then posted |
| "post triage notes (template below)"; "Optional comment if there's partial progress" | `WriteNotes`, `Apply` | agent work |
| "Point to where it lives; do **not** write to `.out-of-scope/`"; "give a polite explanation, then close" | `WriteClosing`, `Apply` | agent work |
| "write to `.out-of-scope/`, link to it from a comment, then close" | `WriteRejection`, `Apply` | agent work: entry and comment drafted, then the effect in that order |
| "Confirm what you're about to do (role changes, comment, close), then act" | `Confirmation`, `ConfirmChange` | a decision (override only), a person's step |
| the act itself: roles, comment, `.out-of-scope/` file, close | `Apply` | agent work whose work is the effect; returns a record |
| (engine) one end per state an item is left in | `Settle` | a decision |

## Sentences moved, narrowed or left out

| source | where |
| --- | --- |
| "Every comment or issue posted ... **must** start with this disclaimer" | the root constant `disclaimer`; checked by the rule of all four writers; `Apply` posts `comment.md` unchanged |
| "a PR is an issue with attached code, using the same roles, same states, and same machine" | `itemKind` (`issue`, `pr`), no second chart; the deltas are in the prompts of `Gather`, `Verify`, `WriteBrief` and in `NextStep` |
| "For a PR ... `ready-for-human` means it's ready for a human to merge" | the prompt of `WriteBrief`; the message of `Direct` |
| "Discovery surfaces only *external* PRs"; "This filter is discovery-only; an explicitly named PR is always triaged regardless of author" | the prompt of `ShowAttention`; the prompt of `Look` says that the author never matters |
| "tag each line `[PR]` or `[issue]`" when PRs are in scope | the message of `Pick`, on `prsInScope` returned by the listing |
| "Every triaged issue should carry exactly one category role and one state role" | the rule of `Apply` (`applied`): exactly one of each among the item's labels |
| "The actual label strings used in the issue tracker may differ" | the parameter `labels`; `Apply` checks the tracker's strings, every other state the canonical names |
| "an unlabeled issue normally goes to `needs-triage` first; from there ..."; "`needs-info` returns to `needs-triage` once the reporter replies" | the rule `usual` of `Transition`: a triage run is itself the `needs-triage` evaluation, so its item counts as there when it was unlabeled or its reporter replied; an override does not |
| "The maintainer can override at any time" | mode `override`; and `Direct`, where the maintainer's choice replaces the recommendation |
| "Parse any prior triage notes so you don't re-ask resolved questions"; the section "Resuming a previous session" | `Gather` (section `## Earlier triage`), shown through `recommendation.md` in `Direct` before anything continues; `Grill` and `WriteNotes` are told not to ask again |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area" | the prompt of `Gather` |
| "(a) redundancy ... report where you looked" | `Gather`: `searched` (checked not empty), `implementedAt` |
| "If found, it's an already-implemented `wontfix` (step 5)" | the rule of `Recommend`; `NextStep` sends it straight to step 5 when the maintainer agrees |
| "(b) prior rejection ... surface any that resembles this request" | `Gather`: `priorRejections`; the rule of `Recommend` wants each named in `recommendation.md` |
| "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `Verify`: `confirmed` needs `codePath`; every verdict goes back to `Direct`, which shows it with verification.md and the code path; `target` is preset to `needs-info` on insufficient detail |
| "A confirmed verification makes a much stronger agent brief" | `WriteBrief` reads verification.md |
| "call the Skill tool twice, for "grilling" and "domain-modeling"" | the prompt of `Grill`, with how to work without them |
| "updating `GLOSSARY.md`/ADRs inline as decisions land" | `Grill` edits them in the project itself and lists them in `projectFiles` |
| "Capture everything resolved during grilling under "established so far"" | `decisions.md`, read by `WriteNotes` |
| "Questions must be specific and actionable" | the prompt of `WriteNotes` (a soft rule no rule of a table can judge) |
| "AGENT-BRIEF.md", "OUT-OF-SCOPE.md" | linked documents not given: the parameters `agentBriefGuide`, `outOfScopeGuide`, short fakes in `fixtures/docs/` |
| "Skip grilling" (override) | `Route` sends an override past `Gather` to `Transition`: no `Grilling` on that way |
| "`disable-model-invocation: true`" | out of scope: a setting of the source's own runtime |

## Items of required contents

| item | carried by |
| --- | --- |
| needs-info template: "What we've established so far", "What we still need from you (@reporter)" | findings.md, verification.md, decisions.md and `reporter` to `WriteNotes`; its rule checks the heading, both lead lines and the reporter's name |
| ready-for-human: "note why it can't be delegated" | `WriteBrief`: the line `**Why this needs a human:**`, checked |
| already implemented: "Point to where it lives" | `implementedAt` from `Gather` (or found by `WriteClosing` on an override), returned as `pointsTo`, checked to be in the comment |
| rejected enhancement: "link to it from a comment" | `kbPath` from `WriteRejection`, checked to be in the comment |
| the three buckets: "Unlabeled", "`needs-triage`", "`needs-info` with reporter activity since the last triage notes" | `buckets` from `ShowAttention`, its rule checks the three names in this order |
| "including whether it's already implemented" | `implementedAt` to `Recommend`, checked to be in recommendation.md |

## Two sentences deciding one case

| case | order chosen |
| --- | --- |
| override of an unlabeled item to `ready-for-agent`: "trust them and apply the role directly" against "flag transitions that look unusual and ask before proceeding" | the flag first (`ConfirmUnusual`), then the override's own confirmation: the trust is about the choice, the flag still asks |
| override with two state roles on the item: "trust them" against "ask the maintainer before doing anything else" | the conflict first (`ResolveConflict`): "before doing anything else" |
| the already-implemented item: "Verify the claim" against "(step 5)" | step 5 at once: the more specific sentence |
| "PRs in scope" against "an explicitly named PR is always triaged" | a named PR is triaged whoever wrote it when the tracker config makes PRs a request surface; otherwise `Look` returns `notFound` with the reason |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the mapping is missing or incomplete | `Setup` `unconfigured` end |
| the request is unclear | `Interpret` `unclear` to `Clarify`, `clarified` back to `Interpret` (loop, unbounded: the maintainer may decline) |
| the item is not there or not covered | `Look` `notFound` to `Clarify` |
| nothing picked | `Pick` `shown` end (a decline too) |
| the verification, whatever it found | `Verify` `confirmed`, `notConfirmed`, `insufficientDetail` back to `Direct` (loop; `NextStep` never verifies twice) |
| the grilling: "a round of questions at a time" | `Grill` `asked` to `Answer`, `answered` back; `grillingStopped` (the maintainer's, a decline too) leaves `Grill` one last visit to write down what is settled |
| after the grilling | `Grill` `settled` back to `Direct`: what it settled decides the state |
| an unusual change refused | `ConfirmUnusual` `reconsider` back to `Direct` in a triage; `cancelled` in an override, which has no choice form |
| the comment sent back before an override acts | `ConfirmChange` `commentSentBack` to `Kind`, the wish in `feedback`, the comment refused in `refusedComment`, which the writer may not return unchanged (loop, unbounded: the maintainer may decline) |
| a brief not wanted, or no answer to it | `AskBrief` `briefChosen` with `wantBrief` false: on without a comment |
| every other declined form | `cancelled` end: the source names no end for it, nothing has been done on the tracker |
| an agent's output fails its rule, or one it checks is missing | `revise` back to the same state; `checkFailed` on the third (`Apply`: on the second) |
| an agent fails | `failed` end |
| "`needs-info` returns to `needs-triage` once the reporter replies" | an end (`needsInfo`), not a wait: the reply starts a new triage, found by the third bucket |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Clarify`, `Pick`, `ResolveConflict`, `Direct`, `Answer`, `ConfirmUnusual`, `AskBrief`, `AskWhy`, `ConfirmChange` | `clarified`, `cancelled`, `picked`, `shown`, `conflictResolved`, `directed`, `answered`, `grillingStopped`, `unusualConfirmed`, `reconsider`, `briefChosen`, `reasonGiven`, `changeApproved`, `commentSentBack` |
| triage agent | `Interpret`, `ShowAttention`, `ShowRole`, `Look`, `Gather`, `Recommend`, `Verify`, `Grill`, `WriteBrief`, `WriteNotes`, `WriteClosing`, `WriteRejection`, `Apply` | `attention`, `roleListing`, `itemNamed`, `overrideAsked`, `unclear`, `attentionListed`, `roleListed`, `itemRead`, `conflicting`, `notFound`, `gathered`, `recommended`, `confirmed`, `notConfirmed`, `insufficientDetail`, `asked`, `settled`, `briefDrafted`, `notesDrafted`, `closingDrafted`, `rejectionDrafted`, `applied`, `failed` (engine) |
| (check) | the triage agent's states | `revise`, `checkFailed` |
| (decision) | `Setup`, `Route`, `NextStep`, `Transition`, `Kind`, `Confirmation`, `Settle` | `configured`, `unconfigured`, `triage`, `quickOverride`, `verify`, `grill`, `apply`, `usual`, `unusual`, `askBrief`, `askWhy`, `brief`, `notes`, `closing`, `rejection`, `noComment`, `confirm`, `act`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |
| reporter | out of run (`needsInfo`: answers on the tracker) | |
| AFK agent | out of run (`readyForAgent`: takes the brief) | |
| human implementer (assumed name) | out of run (`readyForHuman`: implements or merges) | |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `repo`, through the `gh` CLI | `fixtures/bin/gh`, its data in `fixtures/.server/` |
| the project's checkout: code, `GLOSSARY.md`, ADRs, `.out-of-scope/` | `project` | `fixtures/repos/shop` |
| the issue-tracker config | `trackerConfig` | `fixtures/repos/shop/docs/agents/issue-tracker.md` |
| the label mapping | `labels` | in the start parameters |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | `agentBriefGuide`, `outOfScopeGuide` | `fixtures/docs/` |

## Goals

- The item carries exactly one category role and one state role, the one directed: `Direct` or `Interpret` (the choice), `Apply` (the effect), at `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`.
- The comment the outcome calls for is on the item, opening with the disclaimer: `WriteBrief` at `readyForAgent` and `readyForHuman` (when a brief was wanted), `WriteNotes` at `needsInfo` (and `needsTriage` with progress), `WriteClosing` at `alreadyImplemented` and `rejected` (a bug), `WriteRejection` at `rejected` (an enhancement), each posted by `Apply`.
- The item is closed at `alreadyImplemented` and `rejected`: `Apply`.
- `.out-of-scope/` holds a rejected enhancement (`rejected`): `WriteRejection` (the entry), `Apply` (the file). Never at `alreadyImplemented`: `WriteClosing` drafts no entry.
- The maintainer saw the items asked for (`shown`): `ShowAttention` or `ShowRole`, `Pick`.
- The maintainer is told to set the mapping up (`unconfigured`): `Setup`.
- The maintainer declined a step, nothing changed on the tracker (`cancelled`): `Clarify`, `ResolveConflict`, `Direct`, `ConfirmUnusual`, `AskWhy`, `ConfirmChange`.
- An agent's work kept failing its check (`checkFailed`) or could not be done (`failed`): the triage agent's states; from `Apply` the tracker may hold part of the change, which its record names.
- `Listing`'s outcome: the items seen with their counts (`ShowAttention`, `ShowRole`, `Pick`); the number picked (`Pick`).
- `Evaluation`'s outcome: the roles directed and the reason of a wontfix (`Direct`, its presets from `Recommend` and `Verify`); findings.md (`Gather`); verification.md (`Verify`); decisions.md (`Grilling`).
- `Grilling`'s outcome: the decisions are in decisions.md (`Grill`), the glossary and ADRs updated in the project (`Grill`), the answers the maintainer's (`Answer`).
- `Outcome`'s outcome: the roles, the comment and the closing on the tracker (`Apply`), confirmed first on an override (`ConfirmChange`).
- Actions the source assigns: "update `GLOSSARY.md`/ADRs": triage agent, `Grill`; "write to `.out-of-scope/`": triage agent, `Apply`; "post", "close", "apply the role": triage agent, `Apply`; "pick", "direction", "confirm": maintainer, `Pick`, `Direct`, `ConfirmChange`.
