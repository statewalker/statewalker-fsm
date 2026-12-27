# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3522 lines) into 155 files (28354 lines). 110 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 156 pairs, 70 covering routes; 27 ms)
cases: ok (38 table leaves, 30674 cases, 75 from cases.json; 2310 ms)
  paths-needed: 30 crossings, 30 covered, 0 no path checks; keep 3 of 111 paths: answer-round-answered-asked-again, apply-needs-info-check-failed, real-settle-settled
  branches: 12 decision branches, 12 taken by a path
PASS       answer-round-answered-asked-again (readyForAgent)
PASS       answer-round-answered (readyForAgent)
PASS       answer-round-cancelled (cancelled)
PASS       apply-needs-info-check-failed (stopped)
PASS       apply-needs-info-failed (stopped)
PASS       apply-needs-info-tracker-down (stopped)
PASS       apply-needs-triage-check-failed (stopped)
PASS       apply-needs-triage-failed (stopped)
PASS       apply-needs-triage-tracker-down (stopped)
PASS       apply-ready-for-agent-check-failed (stopped)
PASS       apply-ready-for-agent-failed (stopped)
PASS       apply-ready-for-agent-tracker-down (stopped)
PASS       apply-ready-for-human-check-failed (stopped)
PASS       apply-ready-for-human-failed (stopped)
PASS       apply-ready-for-human-tracker-down (stopped)
PASS       apply-wontfix-check-failed (stopped)
PASS       apply-wontfix-codebase-down (stopped)
PASS       apply-wontfix-failed (stopped)
PASS       apply-wontfix-tracker-down (stopped)
PASS       cancelled (cancelled)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-move-move-confirmed-sets (readyForAgent)
PASS       confirm-unusual-cancelled-2 (cancelled)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-redirected (readyForAgent)
PASS       direct-cancelled (cancelled)
PASS       direct-settled-early-sets (wontfix)
PASS       draft-agent-brief-check-failed (stopped)
PASS       draft-agent-brief-codebase-down (stopped)
PASS       draft-agent-brief-failed (stopped)
PASS       draft-bug-rejection-check-failed (stopped)
PASS       draft-bug-rejection-failed (stopped)
PASS       draft-bug-rejection-revised (wontfix)
PASS       draft-human-brief-check-failed (stopped)
PASS       draft-human-brief-codebase-down (stopped)
PASS       draft-human-brief-failed (stopped)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-implemented-check-failed (stopped)
PASS       draft-implemented-codebase-down (stopped)
PASS       draft-implemented-failed (stopped)
PASS       draft-notes-check-failed (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-notes-revised (needsInfo)
PASS       draft-out-of-scope-check-failed (stopped)
PASS       draft-out-of-scope-codebase-down (stopped)
PASS       draft-out-of-scope-failed (stopped)
PASS       draft-out-of-scope-revised (wontfix)
PASS       draft-progress-check-failed (stopped)
PASS       draft-progress-failed (stopped)
PASS       draft-progress-no-progress (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       gather-check-failed (stopped)
PASS       gather-codebase-down (stopped)
PASS       gather-failed (stopped)
PASS       grill-check-failed (stopped)
PASS       grill-codebase-down (stopped)
PASS       grill-failed (stopped)
PASS       grill-revised (readyForAgent)
PASS       grill-shaped (readyForAgent)
PASS       interpret-check-failed (stopped)
PASS       interpret-failed (stopped)
PASS       interpret-revised (nothingWaiting)
PASS       list-attention-check-failed (stopped)
PASS       list-attention-codebase-down (stopped)
PASS       list-attention-failed (stopped)
PASS       list-attention-tracker-down (stopped)
PASS       list-ready-check-failed (stopped)
PASS       list-ready-failed (stopped)
PASS       list-ready-nothing-waiting (nothingWaiting)
PASS       list-ready-revised (readyShown)
PASS       list-ready-tracker-down (stopped)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       nothing-waiting (nothingWaiting)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (wontfix)
PASS       read-item-check-failed (stopped)
PASS       read-item-codebase-down (stopped)
PASS       read-item-failed (stopped)
PASS       read-item-not-understood (notUnderstood)
PASS       read-item-revised (wontfix)
PASS       read-item-tracker-down (stopped)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       ready-shown (readyShown)
PASS       recommend-check-failed (stopped)
PASS       recommend-failed (stopped)
PASS       resolve-conflict-resolved (wontfix)
PASS       settle-cancelled (cancelled)
PASS       settle-grill-wanted-sets (readyForAgent)
PASS       settle-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       stopped (stopped)
PASS       transition-unusual-outcome-already-built (wontfix)
PASS       transition-unusual-outcome-back-to-triage (needsTriage)
PASS       transition-unusual-outcome-bug-rejected (wontfix)
PASS       transition-unusual-outcome-enhancement-rejected (wontfix)
PASS       transition-usual-arm-1 (wontfix)
PASS       transition-usual-arm-3 (wontfix)
PASS       transition-usual-outcome-back-to-triage (needsTriage)
PASS       transition-usual-outcome-bug-rejected (wontfix)
PASS       transition-usual-outcome-enhancement-rejected (wontfix)
PASS       verify-check-failed (stopped)
PASS       verify-codebase-down (stopped)
PASS       verify-failed (stopped)
PASS       verify-insufficient-detail (readyForAgent)
PASS       verify-refuted (readyForAgent)
PASS       verify-revised (readyForAgent)
PASS       wontfix (wontfix)
  unproved  Triage: 6 of 156 pair(s) no path's trace takes, each on a covering route: ResolveConflict:reask, Pick:reask, ConfirmMove:reask, Evaluation/Direct:reask, Settle:reask, ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/Interpret: otherRequest → the end notUnderstood: sent as notUnderstood
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/ListReady: readyListed → the end readyShown: sent as readyShown
EVENT   Triage/ListReady: noneReady → the end nothingWaiting: sent as nothingWaiting
EVENT   Triage/ReadItem: notFound → the end notUnderstood: sent as notUnderstood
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
| `ready-shown` | `readyShown` | the shortest route to the end `readyShown` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `resolve-conflict-resolved` | `wontfix` | `ResolveConflict` sends `resolved` back to `Mode` once |
| `settle-settled` | `readyForAgent` | `Settle` sends `settled` back to `Transition` once |
| `grill-shaped` | `readyForAgent` | `Grill` sends `shaped` back to `Settle` twice, the second round with the same answers |
| `answer-round-answered` | `readyForAgent` | `AnswerRound` sends `answered` back to `Grill` twice, the second round with the same answers |
| `confirm-unusual-redirected` | `readyForAgent` | `ConfirmUnusual` sends `redirected` back to `Outcome` once |
| `apply-ready-for-human-tracker-down` | `stopped` | `ApplyReadyForHuman` sends `trackerDown` back to `ReportApplying` once |
| `apply-ready-for-human-check-failed` | `stopped` | `ApplyReadyForHuman` sends `checkFailed` back to `ReportApplying` once |
| `apply-ready-for-human-failed` | `stopped` | `ApplyReadyForHuman` sends `failed` back to `ReportApplying` once |
| `apply-needs-info-tracker-down` | `stopped` | `ApplyNeedsInfo` sends `trackerDown` back to `ReportApplying` once |
| `apply-needs-info-check-failed` | `stopped` | `ApplyNeedsInfo` sends `checkFailed` back to `ReportApplying` once |
| `apply-needs-info-failed` | `stopped` | `ApplyNeedsInfo` sends `failed` back to `ReportApplying` once |
| `apply-wontfix-tracker-down` | `stopped` | `ApplyWontfix` sends `trackerDown` back to `ReportApplying` once |
| `apply-wontfix-codebase-down` | `stopped` | `ApplyWontfix` sends `codebaseDown` back to `ReportApplying` once |
| `apply-wontfix-check-failed` | `stopped` | `ApplyWontfix` sends `checkFailed` back to `ReportApplying` once |
| `apply-wontfix-failed` | `stopped` | `ApplyWontfix` sends `failed` back to `ReportApplying` once |
| `apply-needs-triage-tracker-down` | `stopped` | `ApplyNeedsTriage` sends `trackerDown` back to `ReportApplying` once |
| `apply-needs-triage-check-failed` | `stopped` | `ApplyNeedsTriage` sends `checkFailed` back to `ReportApplying` once |
| `apply-needs-triage-failed` | `stopped` | `ApplyNeedsTriage` sends `failed` back to `ReportApplying` once |
| `interpret-revised` | `nothingWaiting` | the check sends a malformed answer back once: `Interpret`, `ListAttention` |
| `list-ready-revised` | `readyShown` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `wontfix` | the check sends a malformed answer back once: `ReadItem`, `Gather`, `Recommend`, `DraftImplemented`, `ApplyWontfix` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `DraftAgentBrief`, `ApplyReadyForAgent` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `draft-human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `DraftHumanBrief`, `ApplyReadyForHuman` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes`, `ApplyNeedsInfo` |
| `draft-bug-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `DraftBugRejection` |
| `draft-out-of-scope-revised` | `wontfix` | the check sends a malformed answer back once: `DraftOutOfScope` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress`, `ApplyNeedsTriage` |
| `interpret-check-failed` | `stopped` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `stopped` | `Interpret` sends `failed` |
| `list-attention-tracker-down` | `stopped` | `ListAttention` sends `trackerDown` |
| `list-attention-codebase-down` | `stopped` | `ListAttention` sends `codebaseDown` |
| `list-attention-check-failed` | `stopped` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `stopped` | `ListAttention` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-ready-nothing-waiting` | `nothingWaiting` | `ListReady` sends `nothingWaiting` |
| `list-ready-tracker-down` | `stopped` | `ListReady` sends `trackerDown` |
| `list-ready-check-failed` | `stopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `stopped` | `ListReady` sends `failed` |
| `read-item-not-understood` | `notUnderstood` | `ReadItem` sends `notUnderstood` |
| `read-item-tracker-down` | `stopped` | `ReadItem` sends `trackerDown` |
| `read-item-codebase-down` | `stopped` | `ReadItem` sends `codebaseDown` |
| `read-item-check-failed` | `stopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `stopped` | `ReadItem` sends `failed` |
| `gather-codebase-down` | `stopped` | `Gather` sends `codebaseDown` |
| `gather-check-failed` | `stopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `stopped` | `Gather` sends `failed` |
| `recommend-check-failed` | `stopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `stopped` | `Recommend` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-refuted` | `readyForAgent` | `Verify` sends `refuted` |
| `verify-insufficient-detail` | `readyForAgent` | `Verify` sends `insufficientDetail` |
| `verify-codebase-down` | `stopped` | `Verify` sends `codebaseDown` |
| `verify-check-failed` | `stopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `stopped` | `Verify` sends `failed` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `grill-codebase-down` | `stopped` | `Grill` sends `codebaseDown` |
| `grill-check-failed` | `stopped` | `Grill` sends `checkFailed` |
| `grill-failed` | `stopped` | `Grill` sends `failed` |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled` |
| `confirm-unusual-cancelled-2` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `draft-agent-brief-codebase-down` | `stopped` | `DraftAgentBrief` sends `codebaseDown` |
| `draft-agent-brief-check-failed` | `stopped` | `DraftAgentBrief` sends `checkFailed` |
| `draft-agent-brief-failed` | `stopped` | `DraftAgentBrief` sends `failed` |
| `draft-human-brief-codebase-down` | `stopped` | `DraftHumanBrief` sends `codebaseDown` |
| `draft-human-brief-check-failed` | `stopped` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `stopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `stopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` |
| `draft-implemented-codebase-down` | `stopped` | `DraftImplemented` sends `codebaseDown` |
| `draft-implemented-check-failed` | `stopped` | `DraftImplemented` sends `checkFailed` |
| `draft-implemented-failed` | `stopped` | `DraftImplemented` sends `failed` |
| `draft-bug-rejection-check-failed` | `stopped` | `DraftBugRejection` sends `checkFailed` |
| `draft-bug-rejection-failed` | `stopped` | `DraftBugRejection` sends `failed` |
| `draft-out-of-scope-codebase-down` | `stopped` | `DraftOutOfScope` sends `codebaseDown` |
| `draft-out-of-scope-check-failed` | `stopped` | `DraftOutOfScope` sends `checkFailed` |
| `draft-out-of-scope-failed` | `stopped` | `DraftOutOfScope` sends `failed` |
| `draft-progress-no-progress` | `needsTriage` | `DraftProgress` sends `noProgress` |
| `draft-progress-check-failed` | `stopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` |
| `apply-ready-for-agent-tracker-down` | `stopped` | `ApplyReadyForAgent` sends `trackerDown` |
| `apply-ready-for-agent-check-failed` | `stopped` | `ApplyReadyForAgent` sends `checkFailed` |
| `apply-ready-for-agent-failed` | `stopped` | `ApplyReadyForAgent` sends `failed` |
| `direct-settled-early-sets` | `wontfix` | `Direct` sets `direction` by the then side of `has(answer.note)` |
| `settle-grill-wanted-sets` | `readyForAgent` | `Settle` sets `direction` by the then side of `has(answer.note)` |
| `transition-usual-arm-1` | `wontfix` | `Transition` sends `usual` by the arm 1 of its condition: `vars.currentState in ["none", "needs-triage"]` |
| `transition-usual-arm-3` | `wontfix` | `Transition` sends `usual` by the arm 3 of its condition: `(vars.currentState == "needs-info" && vars.reporterReplied)` |
| `confirm-move-move-confirmed-sets` | `readyForAgent` | `ConfirmMove` sets `direction` by the then side of `has(answer.note)` |
| `transition-usual-outcome-bug-rejected` | `wontfix` | `Transition` sends `usual`, then `Outcome` sends `bugRejected` |
| `transition-usual-outcome-enhancement-rejected` | `wontfix` | `Transition` sends `usual`, then `Outcome` sends `enhancementRejected` |
| `transition-usual-outcome-back-to-triage` | `needsTriage` | `Transition` sends `usual`, then `Outcome` sends `backToTriage` |
| `transition-unusual-outcome-already-built` | `wontfix` | `Transition` sends `unusual`, then `Outcome` sends `alreadyBuilt` |
| `transition-unusual-outcome-bug-rejected` | `wontfix` | `Transition` sends `unusual`, then `Outcome` sends `bugRejected` |
| `transition-unusual-outcome-enhancement-rejected` | `wontfix` | `Transition` sends `unusual`, then `Outcome` sends `enhancementRejected` |
| `transition-unusual-outcome-back-to-triage` | `needsTriage` | `Transition` sends `unusual`, then `Outcome` sends `backToTriage` |
| `answer-round-answered-asked-again` | `readyForAgent` | `AnswerRound` sends `answered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerRound` (speculative) |

Notes:
- no writer of writeBrief before it is read
- path confirm-unusual-unusual-accepted dropped: not realizable by the generated data (Direct sends directed, not settledEarly)
- path transition-unusual-outcome-human-brief dropped: not realizable by the generated data (Direct sends directed, not settledEarly)
- path transition-unusual-outcome-info-needed dropped: not realizable by the generated data (Direct sends directed, not settledEarly)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-settles` | After the verification, who decides whether the request needs grilling and which state it gets? | The maintainer, shown the verification. The triager says whether it thinks grilling is needed and which state it recommends, and the maintainer directs. Reason: the process has the triager recommend and the maintainer decide ("Wait for direction"), and verification can change the recommendation. | assume | Verify and Grill recommend (Advice, recommendedState); the form Settle decides |
| `agent-failure:Triage.steps[Interpret,ListAttention,ListReady,ReadItem,Gather,Verify,Grill,DraftAgentBrief,DraftHumanBrief,DraftImplemented,DraftOutOfScope,ApplyReadyForAgent,ApplyReadyForHuman,ApplyNeedsInfo,ApplyWontfix,ApplyNeedsTriage].next.failed` | when an agent step of Triage fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Interpret (after acting on codebase); ListAttention (after acting on tracker, codebase); ListReady (after acting on tracker); ReadItem (after acting on tracker, codebase); Gather (after acting on codebase); Verify (after acting on codebase); … | The text does not cover this; this is practice. No step retries blindly or undoes what was already done, and every failure is reported to the maintainer. - Interpret, ListAttention, ListReady, ReadItem, Gather: end failed, saying what could not be done. These steps produce nothing that needs keeping. - Verify: a claim that does not reproduce, or has too little detail, is a valid result ("failed" or "insufficient detail"), not a step failure. If the step itself breaks, end failed, but report the gathered context and recommendation and say the claim is unverified. - Grill: end failed, but hand the maintainer everything resolved so far so it is not lost. Keep any GLOSSARY.md or ADR updates already made. - DraftAgentBrief, DraftHumanBrief, DraftImplemented, DraftOutOfScope: end failed with no role change or close. Hand over the verification and grilling findings and name any files already written. - ApplyReadyForAgent, ApplyReadyForHuman, ApplyNeedsInfo, ApplyWontfix, ApplyNeedsTriage: end failed, listing what was applied (comment, labels, close, file) and what was not, and include the unposted draft so the maintainer can finish it. | assume | failed and checkFailed of every agent step lead to its Report step, which writes failure.md, and the unsuccessful end stopped (failed is the engine's own event name); applied.md records each change as it is made |
| `verify-skipped` | When the maintainer directs wontfix or needs-triage after the recommendation, is the claim still verified first? | No, the outcome is applied at once. Reason: verification is there to precede grilling and strengthen a brief ("Before any grilling, check that the claim holds up"), and neither applies once the maintainer has directed wontfix or needs-triage. | assume | Direct: wontfix and needs-triage go to Transition, not Verify |
| `system-failure:roles.codebase` | what does the process do when codebase refuses or is down? 5 steps reach it with one outcome and no failure route: Triage/Gather, Triage/DraftAgentBrief, Triage/DraftHumanBrief, Triage/DraftImplemented, Triage/DraftOutOfScope | Practice, not text: the run ends and says the codebase could not be reached and which check or draft was not done. It posts nothing, changes no role and closes nothing on the strength of unchecked code, and it reports any findings already gathered. It never treats an unreachable codebase as "no existing implementation found". | assume | roles.codebase.failure; codebaseDown leads to the step's Report step and the end stopped |
| `needs-triage-first` | Does an unlabeled item get the needs-triage label on the tracker before its evaluation in the same run? | No, the evaluation in the run stands for it. Reason: needs-triage marks an evaluation that is pending or in progress, the text says only "normally", and a label replaced within the same run adds nothing. If the run stops without an outcome, the item stays as it was and still shows up as unlabeled. | assume | No step labels before the outcome; Transition treats an unlabeled item as usual |
| `override-comment` | Does a quick override to a state other than ready-for-agent still get the comment of that state? | Yes. The text says "Confirm what you're about to do (role changes, comment, close), then act." The override gets that state's comment as listed in the confirmation: triage notes for needs-info, a brief for ready-for-human, the reason-dependent comment and close for wontfix, and only an optional comment for needs-triage. For ready-for-agent without grilling, ask whether to write a brief. | fact | ConfirmMove lists the comment and asks for the brief; Outcome routes to the state's draft |
| `no-go-ahead` | What happens when the maintainer turns down a question of the run? | The run stops and the item keeps its roles; nothing further is posted or closed. Reason: the triager acts only on the maintainer's direction ("Wait for direction"). If the maintainer gives a different direction instead of just declining, follow it. Declining the optional agent brief on a quick override is not a refusal of the role change. | assume | The end cancelled of every form; ConfirmUnusual takes another direction; writeBrief false still applies the role |
| `other-request` | What happens with a request that matches none of the examples, or names an item that does not exist? | The run ends with a notice saying why. The examples are not an exhaustive list ("Interpret the request and act"), so any reasonable triage request is carried out; the notice is only for a request that cannot be interpreted as triage work or that names an item that does not exist. Reason: the maintainer can simply invoke /triage again. | assume | Interpret's brief, ListReady for any question about the items, the end notUnderstood |
| `tracker-down` | What happens when the tracker refuses a call or is down? | The run ends and says so (practice, not text), reporting what was and was not applied and including any unposted draft. Reason: the maintainer is present and can re-run, which avoids blind retries that could post duplicate comments. | assume | roles.tracker.failure; trackerDown leads to a Report step (ReportApplying after a change) and the end stopped |

## Outside systems and their fakes

- tracker: The project issue tracker, holding the issues and pull requests. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, glossary, ADRs, agent guides and .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

- After a crash of an applying agent, what was applied is known only as far as it recorded it in applied.md; the report asks to check the rest on the tracker: Code cannot read the tracker, and a further agent call would be a retry. (source: "Apply the outcome")
- That each bucket is oldest first is asked of the triager, not checked by a rule: A rule cannot compare neighbours in a list; each item carries its opening date. (source: "present three buckets, oldest first")
- The grilling skills' own way of asking runs as rounds: the agent returns a round of questions, a form takes the answers: A person's answer is a form of the process, so the run can wait for it. (source: "call the Skill tool twice")

## Assumptions and ambiguities

- The tracker is GitHub, reached with the gh CLI: The source names issues, PRs and labels, and leaves the tracker to a config. (source: "see the issue-tracker config")
- The tracker config, the role mapping and the two reference documents are in the guides folder of the codebase: The source links them without giving them. (source: "how to write durable agent briefs")
- The maintainer answers the grilling questions: The maintainer is the person in the session; the reporter is asked with needs-info. (source: "grill it into shape a round of questions at a time")
- For an enhancement issue, verifying checks what it says about today's behavior: The source says how for a bug and for a PR only. (source: "check that the claim holds up")
- A wontfix without the reason already-implemented is a rejection: The source gives these two reasons only. (source: "depending on *why*")
- The out-of-scope entry is written in the codebase folder, not committed: The source asks only to write it. (source: "write to `.out-of-scope/`")
- A maintainer who changes the state in the move's confirmation is trusted, with no further question: The confirmation shows the current state beside the one they give. (source: "trust them and apply the role directly")
- One run triages one item: The maintainer picks one; another is another run. (source: "Let the maintainer pick")

## Out of scope

- The skill's front matter: It configures the source's own runtime. (source: "disable-model-invocation: true")
- Running /setup-matt-pocock-skills: The run ends setupNeeded with the notice; the user runs the setup. (source: "tell the user to run `/setup-matt-pocock-skills`")
- The reporter's reply: It comes after the run; a later run on the item reads it and resumes from the notes. (source: "`needs-info` returns to `needs-triage` once the reporter replies")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `look`, `move`, `attention`, `ready`, `otherRequest`, `mappingMissing`, `codebaseDown` |
| `Triage/ListAttention` | triager | small | medium | `listed`, `nothingWaiting`, `trackerDown`, `codebaseDown` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `noneReady`, `trackerDown` |
| `Triage/ReadItem` | triager | small | low | `itemRead`, `conflicted`, `notFound`, `trackerDown`, `codebaseDown` |
| `Triage/Gather` | triager | normal | medium | `gathered`, `codebaseDown` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `confirmed`, `refuted`, `insufficientDetail`, `codebaseDown` |
| `Triage/Grill` | triager | normal | medium | `shaped`, `asked`, `codebaseDown` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `draftedAgentBrief`, `codebaseDown` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `draftedHumanBrief`, `codebaseDown` |
| `Triage/DraftNotes` | triager | normal | medium | `draftedNotes` |
| `Triage/DraftImplemented` | triager | normal | medium | `draftedImplemented`, `codebaseDown` |
| `Triage/DraftBugRejection` | triager | normal | medium | `draftedBugRejection` |
| `Triage/DraftOutOfScope` | triager | normal | medium | `draftedOutOfScope`, `codebaseDown` |
| `Triage/DraftProgress` | triager | normal | medium | `draftedProgress`, `noProgress` |
| `Triage/ApplyReadyForAgent` | triager | small | low | `readyForAgent`, `trackerDown` |
| `Triage/ApplyReadyForHuman` | triager | small | low | `readyForHuman`, `trackerDown` |
| `Triage/ApplyNeedsInfo` | triager | small | low | `needsInfo`, `trackerDown` |
| `Triage/ApplyWontfix` | triager | small | low | `wontfix`, `trackerDown`, `codebaseDown` |
| `Triage/ApplyNeedsTriage` | triager | small | low | `needsTriage`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3522 lines of JSON; 1 process(es), 38 leaves (20 agent), 41 states with composites;
- library: 155 generated files, 28354 lines; 110 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (guides, repo, request)
  Triage_agent-->>Triage: Interpret_rounds, failureNote, itemNumber, labels, notice, requestKind, targetState
  Triage->>Triage_agent: ReadItem (item.md, guides, itemNumber, labels, repo, trackerRepo)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, conflictNote, currentState, failureNote, itemKind, notice, reporterReplied
  Triage->>Triage_agent: ListAttention (guides, labels, repo, trackerRepo)
  Triage_agent-->>Triage: ListAttention_rounds, failureNote, items
  Triage->>Triage_agent: ListReady (ready.md, labels, request, trackerRepo)
  Triage_agent-->>Triage: ready.md, ListReady_rounds, failureNote
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Note over Triage: Evaluation
  Triage->>Triage_agent: Gather (context.md, item.md, repo, reporterReplied)
  Triage_agent-->>Triage: context.md, Gather_rounds, alreadyImplemented, failureNote
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, alreadyImplemented, category, currentState, request)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedReason, recommendedState
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, direction, finalState, itemKind, repo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, failureNote, recommendedReason, recommendedState
  Triage->>Triage_agent: DraftAgentBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, direction, guides, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds, failureNote
  Triage->>Triage_agent: ApplyReadyForAgent (applied.md, comment.md, category, itemKind, itemNumber, labels, trackerRepo)
  Triage_agent-->>Triage: applied.md, ApplyReadyForAgent_rounds, commentUrl, failureNote, rolesNow
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, direction, guides, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, failureNote, whyHuman
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, item.md, verification.md, direction)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, grilling.md, item.md, verification.md, direction, repo)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, failureNote, implementedAt
  Triage->>Triage_agent: DraftBugRejection (comment.md, context.md, grilling.md, item.md, verification.md, direction)
  Triage_agent-->>Triage: comment.md, DraftBugRejection_rounds
  Triage->>Triage_agent: DraftOutOfScope (comment.md, context.md, grilling.md, item.md, outOfScope.md, verification.md, direction, guides, repo)
  Triage_agent-->>Triage: comment.md, outOfScope.md, DraftOutOfScope_rounds, failureNote, outOfScopePath
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, item.md, verification.md, direction)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: ApplyReadyForHuman (applied.md, comment.md, category, itemKind, itemNumber, labels, trackerRepo)
  Triage_agent-->>Triage: applied.md, ApplyReadyForHuman_rounds, commentUrl, failureNote, rolesNow
  Triage->>Triage_agent: ApplyNeedsInfo (applied.md, comment.md, category, itemKind, itemNumber, labels, trackerRepo)
  Triage_agent-->>Triage: applied.md, ApplyNeedsInfo_rounds, commentUrl, failureNote, rolesNow
  Triage->>Triage_agent: ApplyWontfix (applied.md, comment.md, outOfScope.md, category, itemKind, itemNumber, labels, outOfScopePath, repo, trackerRepo)
  Triage_agent-->>Triage: applied.md, ApplyWontfix_rounds, closed, commentUrl, failureNote, rolesNow
  Triage->>Triage_agent: ApplyNeedsTriage (applied.md, comment.md, category, itemKind, itemNumber, labels, trackerRepo)
  Triage_agent-->>Triage: applied.md, ApplyNeedsTriage_rounds, commentUrl, failureNote, rolesNow
  Note over Triage: Grilling
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, direction, repo, roundAnswers, roundQuestions)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, failureNote, recommendedReason, recommendedState, roundQuestions
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: Interpret —move→ ReadItem
  Note over Triage: again: Interpret —checkFailed→ ReportRequest
  Note over Triage: again: Interpret —failed→ ReportRequest
  Note over Triage: again: ReadItem —codebaseDown→ ReportReading
  Note over Triage: again: ReadItem —checkFailed→ ReportReading
  Note over Triage: again: ReadItem —failed→ ReportReading
  Note over Triage: again: ListAttention —codebaseDown→ ReportListing
  Note over Triage: again: ListAttention —checkFailed→ ReportListing
  Note over Triage: again: ListAttention —failed→ ReportListing
  Note over Triage: again: ListReady —trackerDown→ ReportListing
  Note over Triage: again: ListReady —checkFailed→ ReportListing
  Note over Triage: again: ListReady —failed→ ReportListing
  Note over Triage: again: ResolveConflict —resolved→ Mode
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: Evaluation —checkFailed→ ReportGathering
  Note over Triage: again: Evaluation —failed→ ReportGathering
  Note over Triage: again: Verify —refuted→ Settle
  Note over Triage: again: Verify —insufficientDetail→ Settle
  Note over Triage: again: Verify —checkFailed→ ReportUnverified
  Note over Triage: again: Verify —failed→ ReportUnverified
  Note over Triage: again: Transition —usual→ Outcome
  Note over Triage: again: DraftAgentBrief —draftedAgentBrief→ ApplyReadyForAgent
  Note over Triage: again: DraftAgentBrief —checkFailed→ ReportDrafting
  Note over Triage: again: DraftAgentBrief —failed→ ReportDrafting
  Note over Triage: again: ApplyReadyForAgent —checkFailed→ ReportApplying
  Note over Triage: again: ApplyReadyForAgent —failed→ ReportApplying
  Note over Triage: again: DraftHumanBrief —codebaseDown→ ReportDrafting
  Note over Triage: again: DraftHumanBrief —checkFailed→ ReportDrafting
  Note over Triage: again: DraftHumanBrief —failed→ ReportDrafting
  Note over Triage: again: DraftNotes —checkFailed→ ReportDrafting
  Note over Triage: again: DraftNotes —failed→ ReportDrafting
  Note over Triage: again: DraftImplemented —codebaseDown→ ReportDrafting
  Note over Triage: again: DraftImplemented —checkFailed→ ReportDrafting
  Note over Triage: again: DraftImplemented —failed→ ReportDrafting
  Note over Triage: again: DraftBugRejection —draftedBugRejection→ ApplyWontfix
  Note over Triage: again: DraftBugRejection —checkFailed→ ReportDrafting
  Note over Triage: again: DraftBugRejection —failed→ ReportDrafting
  Note over Triage: again: DraftOutOfScope —draftedOutOfScope→ ApplyWontfix
  Note over Triage: again: DraftOutOfScope —codebaseDown→ ReportDrafting
  Note over Triage: again: DraftOutOfScope —checkFailed→ ReportDrafting
  Note over Triage: again: DraftOutOfScope —failed→ ReportDrafting
  Note over Triage: again: DraftProgress —noProgress→ ApplyNeedsTriage
  Note over Triage: again: DraftProgress —checkFailed→ ReportDrafting
  Note over Triage: again: DraftProgress —failed→ ReportDrafting
  Note over Triage: again: Settle —settled→ Transition
  Note over Triage: again: ConfirmUnusual —unusualAccepted→ Outcome
  Note over Triage: again: ConfirmUnusual —redirected→ Outcome
  Note over Triage: again: ApplyReadyForHuman —trackerDown→ ReportApplying
  Note over Triage: again: ApplyReadyForHuman —checkFailed→ ReportApplying
  Note over Triage: again: ApplyReadyForHuman —failed→ ReportApplying
  Note over Triage: again: ApplyNeedsInfo —trackerDown→ ReportApplying
  Note over Triage: again: ApplyNeedsInfo —checkFailed→ ReportApplying
  Note over Triage: again: ApplyNeedsInfo —failed→ ReportApplying
  Note over Triage: again: ApplyWontfix —trackerDown→ ReportApplying
  Note over Triage: again: ApplyWontfix —codebaseDown→ ReportApplying
  Note over Triage: again: ApplyWontfix —checkFailed→ ReportApplying
  Note over Triage: again: ApplyWontfix —failed→ ReportApplying
  Note over Triage: again: ApplyNeedsTriage —trackerDown→ ReportApplying
  Note over Triage: again: ApplyNeedsTriage —checkFailed→ ReportApplying
  Note over Triage: again: ApplyNeedsTriage —failed→ ReportApplying
  Note over Triage: again: Grilling —shaped→ Settle
  Note over Triage: again: Grilling —checkFailed→ ReportGrilling
  Note over Triage: again: Grilling —failed→ ReportGrilling
```

