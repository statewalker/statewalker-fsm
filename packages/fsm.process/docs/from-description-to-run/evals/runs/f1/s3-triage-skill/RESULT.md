# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2838 lines) into 119 files (20666 lines). 78 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 123 pairs, 61 covering routes; 17 ms)
cases: ok (31 table leaves, 10337 cases, 62 from cases.json; 948 ms)
  paths-needed: 23 crossings, 23 covered, 0 no path checks; keep 2 of 79 paths: grill-grilled, real-settle-settled
  branches: 19 decision branches, 19 taken by a path
PASS       apply-check-failed (workFailed)
PASS       apply-failed (workFailed)
PASS       apply-tracker-failed (trackerDown)
PASS       ask-brief-cancelled (cancelled)
PASS       ask-why-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       confirm-move-cancelled-2 (cancelled)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-unusual-cancelled-2 (cancelled)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-unusual-confirmed (wontfix)
PASS       direct-cancelled (cancelled)
PASS       direct-wontfix-directed-sets (wontfix)
PASS       draft-agent-brief-check-failed (workFailed)
PASS       draft-agent-brief-failed (workFailed)
PASS       draft-closing-check-failed (workFailed)
PASS       draft-closing-failed (workFailed)
PASS       draft-human-brief-check-failed (workFailed)
PASS       draft-human-brief-failed (workFailed)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-notes-check-failed (workFailed)
PASS       draft-notes-failed (workFailed)
PASS       draft-notes-revised (needsInfo)
PASS       draft-progress-check-failed (workFailed)
PASS       draft-progress-failed (workFailed)
PASS       draft-progress-no-progress (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       gather-check-failed (workFailed)
PASS       gather-failed (workFailed)
PASS       grill-check-failed (workFailed)
PASS       grill-failed (workFailed)
PASS       grill-grilled (readyForAgent)
PASS       grill-revised (readyForAgent)
PASS       interpret-check-failed (workFailed)
PASS       interpret-failed (workFailed)
PASS       interpret-revised (shown)
PASS       list-attention-check-failed (workFailed)
PASS       list-attention-failed (workFailed)
PASS       list-attention-tracker-failed (trackerDown)
PASS       list-ready-check-failed (workFailed)
PASS       list-ready-failed (workFailed)
PASS       list-ready-revised (shown)
PASS       list-ready-tracker-failed (trackerDown)
PASS       mode-triage-mode-needs-info (needsInfo)
PASS       mode-triage-mode-needs-triage (needsTriage)
PASS       mode-triage-mode-ready-for-human (readyForHuman)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (wontfix)
PASS       read-item-check-failed (workFailed)
PASS       read-item-failed (workFailed)
PASS       read-item-revised (wontfix)
PASS       read-item-unmatched (unmatched)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-check-failed (workFailed)
PASS       recommend-failed (workFailed)
PASS       record-rejection-check-failed (workFailed)
PASS       record-rejection-failed (workFailed)
PASS       record-rejection-rejection-recorded (wontfix)
PASS       record-rejection-revised (wontfix)
PASS       rejected-kind-bug-rejected (wontfix)
PASS       settle-cancelled (cancelled)
PASS       settle-conflict-conflict-settled (wontfix)
PASS       settle-grilling-asked-sets-2 (readyForAgent)
PASS       settle-grilling-asked-sets (readyForAgent)
PASS       settle-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       shown (shown)
PASS       tracker-down (trackerDown)
PASS       unmatched (unmatched)
PASS       verify-check-failed (workFailed)
PASS       verify-failed (workFailed)
PASS       verify-revised (readyForAgent)
PASS       verify-tracker-failed (trackerDown)
PASS       wontfix (wontfix)
PASS       work-failed (workFailed)
  unproved  Triage: 8 of 123 pair(s) no path's trace takes, each on a covering route: SettleConflict:reask, Pick:reask, ConfirmMove:reask, AskBrief:reask, Evaluate/Direct:reask, AskWhy:reask, Evaluate/Settle:reask, ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Triage/Compose: dissolved into its parent: it shares 2 cell(s) inside while 14 cross it (a composite groups states that share cells)
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Interpret: notUnderstood → the end unmatched: sent as unmatched
EVENT   Triage/ListAttention: nothingWaiting → the end shown: sent as shown
EVENT   Triage/ListReady: readyListed → the end shown: sent as shown
EVENT   Triage/ReadItem: itemNotFound → the end unmatched: sent as unmatched
EVENT   Triage/ReportFailure: failureReported → the end workFailed: sent as workFailed
EVENT   Triage/ReportTrackerDown: trackerDownReported → the end trackerDown: sent as trackerDown
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `ready-for-human` | `readyForHuman` | the shortest route to the end `readyForHuman` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `shown` | `shown` | the shortest route to the end `shown` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `unmatched` | `unmatched` | the shortest route to the end `unmatched` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `tracker-down` | `trackerDown` | the shortest route to the end `trackerDown` |
| `work-failed` | `workFailed` | the shortest route to the end `workFailed` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `settle-conflict-conflict-settled` | `wontfix` | `SettleConflict` sends `conflictSettled` back to `Mode` once |
| `gather-check-failed` | `workFailed` | `Gather` sends `checkFailed` back to `ReportFailure` once |
| `gather-failed` | `workFailed` | `Gather` sends `failed` back to `ReportFailure` once |
| `recommend-check-failed` | `workFailed` | `Recommend` sends `checkFailed` back to `ReportFailure` once |
| `recommend-failed` | `workFailed` | `Recommend` sends `failed` back to `ReportFailure` once |
| `verify-tracker-failed` | `trackerDown` | `Verify` sends `trackerFailed` back to `ReportTrackerDown` once |
| `verify-check-failed` | `workFailed` | `Verify` sends `checkFailed` back to `ReportFailure` once |
| `verify-failed` | `workFailed` | `Verify` sends `failed` back to `ReportFailure` once |
| `settle-settled` | `readyForAgent` | `Settle` sends `settled` back to `Transition` once |
| `grill-grilled` | `readyForAgent` | `Grill` sends `grilled` back to `Settle` twice, the second round with the same answers |
| `grill-check-failed` | `workFailed` | `Grill` sends `checkFailed` back to `ReportFailure` once |
| `grill-failed` | `workFailed` | `Grill` sends `failed` back to `ReportFailure` once |
| `confirm-unusual-unusual-confirmed` | `wontfix` | `ConfirmUnusual` sends `unusualConfirmed` back to `Outcome` once |
| `draft-agent-brief-check-failed` | `workFailed` | `DraftAgentBrief` sends `checkFailed` back to `ReportFailure` once |
| `draft-agent-brief-failed` | `workFailed` | `DraftAgentBrief` sends `failed` back to `ReportFailure` once |
| `draft-human-brief-check-failed` | `workFailed` | `DraftHumanBrief` sends `checkFailed` back to `ReportFailure` once |
| `draft-human-brief-failed` | `workFailed` | `DraftHumanBrief` sends `failed` back to `ReportFailure` once |
| `draft-notes-check-failed` | `workFailed` | `DraftNotes` sends `checkFailed` back to `ReportFailure` once |
| `draft-notes-failed` | `workFailed` | `DraftNotes` sends `failed` back to `ReportFailure` once |
| `draft-progress-no-progress` | `needsTriage` | `DraftProgress` sends `noProgress` back to `Apply` once |
| `draft-progress-check-failed` | `workFailed` | `DraftProgress` sends `checkFailed` back to `ReportFailure` once |
| `draft-progress-failed` | `workFailed` | `DraftProgress` sends `failed` back to `ReportFailure` once |
| `rejected-kind-bug-rejected` | `wontfix` | `RejectedKind` sends `bugRejected` back to `DraftClosing` once |
| `record-rejection-rejection-recorded` | `wontfix` | `RecordRejection` sends `rejectionRecorded` back to `DraftClosing` once |
| `record-rejection-check-failed` | `workFailed` | `RecordRejection` sends `checkFailed` back to `ReportFailure` once |
| `record-rejection-failed` | `workFailed` | `RecordRejection` sends `failed` back to `ReportFailure` once |
| `draft-closing-check-failed` | `workFailed` | `DraftClosing` sends `checkFailed` back to `ReportFailure` once |
| `draft-closing-failed` | `workFailed` | `DraftClosing` sends `failed` back to `ReportFailure` once |
| `apply-tracker-failed` | `trackerDown` | `Apply` sends `trackerFailed` back to `ReportTrackerDown` once |
| `apply-check-failed` | `workFailed` | `Apply` sends `checkFailed` back to `ReportFailure` once |
| `apply-failed` | `workFailed` | `Apply` sends `failed` back to `ReportFailure` once |
| `interpret-revised` | `shown` | the check sends a malformed answer back once: `Interpret`, `ListAttention` |
| `list-ready-revised` | `shown` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `wontfix` | the check sends a malformed answer back once: `ReadItem`, `Gather`, `Recommend`, `DraftClosing`, `Apply` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `DraftAgentBrief` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `draft-human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `DraftHumanBrief` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress` |
| `record-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `RecordRejection` |
| `interpret-check-failed` | `workFailed` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `workFailed` | `Interpret` sends `failed` |
| `list-attention-tracker-failed` | `trackerDown` | `ListAttention` sends `trackerFailed` |
| `list-attention-check-failed` | `workFailed` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `workFailed` | `ListAttention` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-ready-tracker-failed` | `trackerDown` | `ListReady` sends `trackerFailed` |
| `list-ready-check-failed` | `workFailed` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `workFailed` | `ListReady` sends `failed` |
| `read-item-unmatched` | `unmatched` | `ReadItem` sends `unmatched` |
| `read-item-check-failed` | `workFailed` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `workFailed` | `ReadItem` sends `failed` |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled` |
| `confirm-move-cancelled-2` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled`, declined |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled` |
| `confirm-unusual-cancelled-2` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `ask-why-cancelled` | `cancelled` | `AskWhy` sends `cancelled`, declined |
| `direct-wontfix-directed-sets` | `wontfix` | `Direct` sets `guidance` by the then side of `has(answer.guidance)` |
| `settle-grilling-asked-sets` | `readyForAgent` | `Settle` sets `guidance` by the then side of `has(answer.guidance)` |
| `settle-grilling-asked-sets-2` | `readyForAgent` | `Settle` sets `guidance` by the else side of `has(answer.guidance)` |
| `mode-triage-mode-ready-for-human` | `readyForHuman` | `Mode` sends `triageMode`, then the end `readyForHuman` |
| `mode-triage-mode-needs-info` | `needsInfo` | `Mode` sends `triageMode`, then the end `needsInfo` |
| `mode-triage-mode-needs-triage` | `needsTriage` | `Mode` sends `triageMode`, then the end `needsTriage` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `needsTriageFirst` | Is an unlabeled item (or a needs-info one whose reporter replied) labelled needs-triage on the tracker before it is evaluated? | No: the triage session is that evaluation, and only its outcome is applied. If that outcome is needs-triage (evaluation unfinished), the label is applied then. The text says an unlabeled issue 'normally' goes to needs-triage first, but an interim label adds nothing when the same session settles the state, and it would change the tracker before the maintainer has given direction. | assume | No step labels the item before Apply; Outcome sends needs-triage to DraftProgress, then Apply sets the label. |
| `agent-failure:Triage.steps[ReadItem,Gather,Recommend,Verify,Grill,DraftAgentBrief,DraftHumanBrief,DraftNotes,DraftProgress,RecordRejection,DraftClosing,Apply,Interpret,ListAttention,ListReady].next.failed` | when an agent step of Triage fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? ReadItem (after acting on tracker, repository) (losing item); Gather (after acting on repository) (losing item); Recommend (losing item); Verify (after acting on tracker, repository) (losing item); Grill (after acting on repository) (losing item); DraftAgentBrief (losing item); … | Ending failed is acceptable for all of them, with no hand-off or fallback path, provided the failed end says which item and step failed and what had already been done: labels changed, comments posted, issue closed or not, .out-of-scope/ or GLOSSARY.md/ADR files written, PR branch checked out. From Grill onward it should also keep what was verified and resolved, so the work isn't lost. Nothing is rolled back, and the item stays on the tracker to be triaged again. A claim that can't be reproduced is not a step failure: it is a verification result ('failed' or 'insufficient detail') and goes on to the maintainer. The text does not cover step failure; this is practice. | assume | Every agent step routes failed and checkFailed to ReportFailure, which writes failure.md (item, step, actions.md, verification.md, grilling.md), then the end workFailed. Verify's verdict failed goes on to Settle. |
| `finalState` | After the verification and any grilling, who settles the item's final category and state? | The maintainer, shown the report. Their earlier direction stands as the proposed choice, but verification or grilling can change it, and the text has the maintainer direct the outcome ('Wait for direction'). | assume | Settle: the maintainer's form shows verification.md and grilling.md and proposes the category and state directed earlier. |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes. The maintainer may stop while the run waits at Pick. The run ends cancelled and nothing on the tracker changes, since listing is read-only and no item has been started. | assume | Pick's decline ends cancelled. |
| `grillNeeded` | Who decides that a request needs grilling? | The maintainer, after the verification report. The agent may recommend grilling, but it takes the maintainer's time to answer the rounds of questions, so it is their call. | assume | Settle's answer grillingAsked leads to Grill; Verify may recommend grilling in verification.md. |
| `wontfixUnverified` | When the maintainer directs wontfix at the recommendation, is the claim still verified? | No: go straight to the outcome, whether the item is already implemented or rejected. Verification supports a brief or further work, and a wontfix has neither. | assume | Direct's answer wontfixDirected goes to Transition, past Verify. |
| `wontfixReason` | Who says whether a wontfix is already implemented or rejected? | The maintainer, shown the context gathered. The agent reports its redundancy check and recommends which reason applies, and the maintainer confirms it, because it decides whether .out-of-scope/ is written. | assume | Recommend writes the line `If wontfix: …`; AskWhy shows it with context.md and the maintainer chooses. |
| `moveComment` | Does a direct move to a state other than ready-for-agent also post that state's comment (brief, triage notes, closing reason)? | Yes, as step 5 says for each state. The override says to confirm 'what you're about to do (role changes, comment, close), then act'. Two limits: for ready-for-agent, 'ask whether they want to write an agent brief', and for needs-triage the comment is optional. Skipping grilling does not skip the comment. | fact | ConfirmMove states the comment; MoveTarget sends other states to Compose, ready-for-agent to AskBrief; DraftProgress may post none. |
| `noGoAhead` | What happens when the maintainer gives no direction, or refuses a flagged transition? | The run ends cancelled and the item is left as it was. A maintainer who wants another state can give it as their direction, or start again. Being slow to answer is not a refusal: the run keeps waiting. | assume | Every maintainer form's decline, and the refusals of ConfirmMove and ConfirmUnusual, end cancelled before Apply; no form has a deadline. |
| `trackerDown` | What happens when the issue tracker refuses a call or is down? | The run ends trackerDown and the maintainer starts it again. It should say what had already been applied, so a comment is not posted twice. The text is silent; this is practice for a run the maintainer invokes by hand. | assume | Every trackerFailed outcome goes to ReportTrackerDown, which writes failure.md from actions.md, then the end trackerDown. |

## Outside systems and their fakes

- tracker: The project issue tracker, reached with its CLI, holding issues and pull requests. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`); agents reach it through the start parameter `guidesDir`.
- repository: The project's checkout: its code, glossary, ADRs, tracker config and `.out-of-scope/` knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repoDir`.

## Departures (what the model cannot express)

- The maintainer overrides the state at the forms (direction, settling, confirmation) or with a new move request, not while the agent works: The model takes a person's decision only where a step waits for one. (source: "The maintainer can override at any time")
- Oldest first, and the external-only filter, are asked of the agent and not checked: The rules see the list's text and count, not the tracker's dates and authors. (source: "present three buckets, oldest first")

## Assumptions and ambiguities

- The issue-tracker config and the label mapping are files of the checkout, docs/agents/issue-tracker.md and docs/agents/triage-labels.md: The source says they are provided and not where. (source: "The mapping should have been provided to you")
- An enhancement without code is verified by checking what it says of today's behaviour: The source says how to verify a bug and a PR only. (source: "check that the claim holds up")
- The agent writes the brief when the maintainer wants one on a direct move: Briefs are the agent's work everywhere else in the source. (source: "ask whether they want to write an agent brief")
- The list of items ready for agents ends the run without a pick: The source asks for a pick only among items needing attention. (source: "What's ready for agents to pick up?")
- In a triage, leaving ready-for-agent, ready-for-human or wontfix, or leaving needs-info for anything but needs-triage without a reply, is unusual; in a direct move, so is skipping needs-triage: These are the transitions the source's state machine does not list. (source: "flag transitions that look unusual")
- An item left with another state label than the one settled is reported like a failed step, and the run ends workFailed: The owner settled what a failed step does; this is the same case, seen by a rule. (source: "Interpret the request and act")

## Out of scope

- The skill's front matter (name, disable-model-invocation): It configures the source's own runtime. (source: "disable-model-invocation: true")
- The reporter's reply and the return from needs-info to needs-triage: The reply comes after the run ends; the next run finds it (the third bucket, reporterReplied) and evaluates the item again. (source: "`needs-info` returns to `needs-triage` once the reporter replies")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `triageAsked`, `moveAsked`, `attentionAsked`, `readyAsked`, `mappingMissing`, `notUnderstood` |
| `Triage/ListAttention` | triager | small | low | `listed`, `nothingWaiting`, `trackerFailed` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `trackerFailed` |
| `Triage/ReadItem` | triager | small | low | `itemRead`, `conflictFound`, `itemNotFound`, `trackerFailed` |
| `Triage/Gather` | triager | normal | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `verified`, `trackerFailed` |
| `Triage/Grill` | triager | normal | medium | `grilled` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftNotes` | triager | normal | medium | `drafted` |
| `Triage/DraftProgress` | triager | small | low | `drafted`, `noProgress` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded` |
| `Triage/DraftClosing` | triager | normal | medium | `drafted` |
| `Triage/Apply` | triager | small | low | `applied`, `trackerFailed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2838 lines of JSON; 1 process(es), 31 leaves (15 agent), 33 states with composites;
- library: 119 generated files, 20666 lines; 78 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (repoDir, request)
  Triage_agent-->>Triage: Interpret_rounds, doing, item, labelMap, mode, notice, targetState
  Triage->>Triage_agent: ReadItem (item.md, item, labelMap, repoDir)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, conflictingStates, currentState, kind, notice, reporterReplied
  Triage->>Triage_agent: ListAttention (listing.md, labelMap, repoDir)
  Triage_agent-->>Triage: listing.md, ListAttention_rounds, listedCount
  Triage->>Triage_agent: ListReady (listing.md, labelMap, repoDir)
  Triage_agent-->>Triage: listing.md, ListReady_rounds, listedCount
  Triage->>role_maintainer: SettleConflict: asks settleConflict
  role_maintainer-->>Triage: answers settleConflict
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (context.md, item.md, kind, repoDir)
  Triage_agent-->>Triage: context.md, Gather_rounds, doing
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, currentState, kind, reporterReplied)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, targetState
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (actions.md, context.md, item.md, verification.md, category, guidance, item, kind, repoDir)
  Triage_agent-->>Triage: actions.md, verification.md, Verify_rounds, verdict
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: Grill (actions.md, context.md, grilling.md, item.md, verification.md, guidance, repoDir)
  Triage_agent-->>Triage: actions.md, grilling.md, Grill_rounds
  Note over Triage: again: Grill —grilled→ Settle
  Triage->>role_maintainer: AskBrief: asks askBrief
  role_maintainer-->>Triage: answers askBrief
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: Apply (actions.md, comment.md, category, item, kind, labelMap, repoDir, targetState)
  Triage_agent-->>Triage: actions.md, Apply_rounds, appliedState, closed, commentUrl, labelsNow
  Triage->>Triage_agent: DraftAgentBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, guidance, guidesDir, kind)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds, doing
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, guidance, guidesDir, kind)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, doing
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, item.md, verification.md, guidance)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, doing
  Triage->>role_maintainer: AskWhy: asks askWhy
  role_maintainer-->>Triage: answers askWhy
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, item.md, verification.md, guidance)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, doing
  Triage->>Triage_agent: DraftClosing (comment.md, context.md, item.md, verification.md, category, guidance, kbPath, repoDir, wontfixWhy)
  Triage_agent-->>Triage: comment.md, DraftClosing_rounds, doing
  Triage->>Triage_agent: RecordRejection (actions.md, context.md, grilling.md, item.md, guidance, guidesDir, item, repoDir)
  Triage_agent-->>Triage: actions.md, RecordRejection_rounds, doing, kbPath
  Note over Triage: again: Interpret —moveAsked→ ReadItem
  Note over Triage: again: Interpret —failed→ ReportFailure
  Note over Triage: again: ReadItem —checkFailed→ ReportFailure
  Note over Triage: again: ReadItem —failed→ ReportFailure
  Note over Triage: again: ListAttention —trackerFailed→ ReportTrackerDown
  Note over Triage: again: ListAttention —checkFailed→ ReportFailure
  Note over Triage: again: ListAttention —failed→ ReportFailure
  Note over Triage: again: ListReady —trackerFailed→ ReportTrackerDown
  Note over Triage: again: ListReady —checkFailed→ ReportFailure
  Note over Triage: again: ListReady —failed→ ReportFailure
  Note over Triage: again: SettleConflict —conflictSettled→ Mode
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: Evaluate —checkFailed→ ReportFailure
  Note over Triage: again: Evaluate —failed→ ReportFailure
  Note over Triage: again: Evaluate —trackerFailed→ ReportTrackerDown
  Note over Triage: again: Evaluate —settled→ Transition
  Note over Triage: again: Transition —usual→ Outcome
  Note over Triage: again: AskBrief —briefWanted→ Outcome
  Note over Triage: again: ConfirmUnusual —unusualConfirmed→ Outcome
  Note over Triage: again: Apply —trackerFailed→ ReportTrackerDown
  Note over Triage: again: Apply —checkFailed→ ReportFailure
  Note over Triage: again: Apply —failed→ ReportFailure
  Note over Triage: again: DraftAgentBrief —drafted→ Apply
  Note over Triage: again: DraftAgentBrief —checkFailed→ ReportFailure
  Note over Triage: again: DraftAgentBrief —failed→ ReportFailure
  Note over Triage: again: DraftHumanBrief —drafted→ Apply
  Note over Triage: again: DraftHumanBrief —checkFailed→ ReportFailure
  Note over Triage: again: DraftHumanBrief —failed→ ReportFailure
  Note over Triage: again: DraftNotes —drafted→ Apply
  Note over Triage: again: DraftNotes —checkFailed→ ReportFailure
  Note over Triage: again: DraftNotes —failed→ ReportFailure
  Note over Triage: again: DraftProgress —drafted→ Apply
  Note over Triage: again: DraftProgress —noProgress→ Apply
  Note over Triage: again: DraftProgress —checkFailed→ ReportFailure
  Note over Triage: again: DraftProgress —failed→ ReportFailure
  Note over Triage: again: Applied —misapplied→ ReportFailure
  Note over Triage: again: DraftClosing —drafted→ Apply
  Note over Triage: again: DraftClosing —checkFailed→ ReportFailure
  Note over Triage: again: DraftClosing —failed→ ReportFailure
  Note over Triage: again: RejectedKind —bugRejected→ DraftClosing
  Note over Triage: again: RecordRejection —rejectionRecorded→ DraftClosing
  Note over Triage: again: RecordRejection —checkFailed→ ReportFailure
  Note over Triage: again: RecordRejection —failed→ ReportFailure
```

