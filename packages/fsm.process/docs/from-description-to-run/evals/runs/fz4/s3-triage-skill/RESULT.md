# RESULT

The `triage` skill as one process, `Triage` (`processes/Triage/`). The mapping to the source is in `MAPPING.md`.

## Check

`verified`: **true**. All 68 scripted paths pass. The 3 `real-*` paths are for agent runs only, so the check did not run them. `logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       agent-brief (readyForAgent)
PASS       agent-guide-missing (guideMissing)
PASS       already-implemented (wontfix)
PASS       bound-agent-brief (checkFailed)
PASS       bound-bug (checkFailed)
PASS       bound-enhancement (checkFailed)
PASS       bound-gather (checkFailed)
PASS       bound-grill (checkFailed)
PASS       bound-human-brief (checkFailed)
PASS       bound-implemented (checkFailed)
PASS       bound-needs-triage (checkFailed)
PASS       bound-notes (checkFailed)
PASS       bound-override (checkFailed)
PASS       bound-read (checkFailed)
PASS       bound-recommend (checkFailed)
PASS       bound-rejection (checkFailed)
PASS       bound-triage-notes (checkFailed)
PASS       bound-verify (checkFailed)
PASS       bug-rejected (wontfix)
PASS       conflict-declined (declined)
PASS       conflict-resolved (readyForHuman)
PASS       direction-declined (declined)
PASS       enhancement-rejected (wontfix)
PASS       grill-declined (declined)
PASS       grill-ends-in-rejection (wontfix)
PASS       grill-left-to-reporter (waitingForReporter)
PASS       grill-same-question (waitingForReporter)
PASS       grilled (readyForAgent)
PASS       human-guide-missing (guideMissing)
PASS       interpret-bound (checkFailed)
PASS       kept-in-triage-comment (keptInTriage)
PASS       kept-in-triage (keptInTriage)
PASS       list-bound (checkFailed)
PASS       list-empty (listed)
PASS       list-sendback (listed)
PASS       override-declined (declined)
PASS       override-reason-missing-twice (wontfix)
PASS       override-refused (declined)
PASS       override-with-brief (readyForAgent)
PASS       override-without-brief (readyForAgent)
PASS       pick-unlisted-twice (readyForHuman)
PASS       pr-of-a-collaborator (readyForAgent)
PASS       prior-rejection (wontfix)
PASS       redirect-declined (declined)
PASS       rejection-guide-missing (guideMissing)
PASS       rejection-not-pushed (rejectionNotPushed)
PASS       reporter-answered (readyForAgent)
PASS       reporter-same-question (waitingForReporter)
PASS       reporter-second-round (waitingForReporter)
PASS       request-unclear (failed)
PASS       sendback-agent-brief (readyForAgent)
PASS       sendback-bug (wontfix)
PASS       sendback-enhancement (wontfix)
PASS       sendback-human-brief (readyForHuman)
PASS       sendback-implemented (wontfix)
PASS       sendback-needs-triage (keptInTriage)
PASS       sendback-override (readyForAgent)
PASS       sendback-triage-notes (waitingForReporter)
PASS       sendback-triage (readyForAgent)
PASS       setup-bound (checkFailed)
PASS       setup-needed (setupNeeded)
PASS       setup-partial-mapping (setupNeeded)
PASS       setup-sendback (setupNeeded)
PASS       tracker-config-missing (failed)
PASS       transition-declined (declined)
PASS       transition-rejected (declined)
PASS       unconfirmed-kept (readyForHuman)
PASS       unconfirmed-needs-info (waitingForReporter)
```

## Paths and ends

| path | end |
| --- | --- |
| `paths/agent-brief.json` | `readyForAgent` |
| `paths/agent-guide-missing.json` | `guideMissing` |
| `paths/already-implemented.json` | `wontfix` |
| `paths/bound-agent-brief.json` | `checkFailed` |
| `paths/bound-bug.json` | `checkFailed` |
| `paths/bound-enhancement.json` | `checkFailed` |
| `paths/bound-gather.json` | `checkFailed` |
| `paths/bound-grill.json` | `checkFailed` |
| `paths/bound-human-brief.json` | `checkFailed` |
| `paths/bound-implemented.json` | `checkFailed` |
| `paths/bound-needs-triage.json` | `checkFailed` |
| `paths/bound-notes.json` | `checkFailed` |
| `paths/bound-override.json` | `checkFailed` |
| `paths/bound-read.json` | `checkFailed` |
| `paths/bound-recommend.json` | `checkFailed` |
| `paths/bound-rejection.json` | `checkFailed` |
| `paths/bound-triage-notes.json` | `checkFailed` |
| `paths/bound-verify.json` | `checkFailed` |
| `paths/bug-rejected.json` | `wontfix` |
| `paths/conflict-declined.json` | `declined` |
| `paths/conflict-resolved.json` | `readyForHuman` |
| `paths/direction-declined.json` | `declined` |
| `paths/enhancement-rejected.json` | `wontfix` |
| `paths/grill-declined.json` | `declined` |
| `paths/grill-ends-in-rejection.json` | `wontfix` |
| `paths/grill-left-to-reporter.json` | `waitingForReporter` |
| `paths/grill-same-question.json` | `waitingForReporter` |
| `paths/grilled.json` | `readyForAgent` |
| `paths/human-guide-missing.json` | `guideMissing` |
| `paths/interpret-bound.json` | `checkFailed` |
| `paths/kept-in-triage-comment.json` | `keptInTriage` |
| `paths/kept-in-triage.json` | `keptInTriage` |
| `paths/list-bound.json` | `checkFailed` |
| `paths/list-empty.json` | `listed` |
| `paths/list-sendback.json` | `listed` |
| `paths/override-declined.json` | `declined` |
| `paths/override-reason-missing-twice.json` | `wontfix` |
| `paths/override-refused.json` | `declined` |
| `paths/override-with-brief.json` | `readyForAgent` |
| `paths/override-without-brief.json` | `readyForAgent` |
| `paths/pick-unlisted-twice.json` | `readyForHuman` |
| `paths/pr-of-a-collaborator.json` | `readyForAgent` |
| `paths/prior-rejection.json` | `wontfix` |
| `paths/redirect-declined.json` | `declined` |
| `paths/rejection-guide-missing.json` | `guideMissing` |
| `paths/rejection-not-pushed.json` | `rejectionNotPushed` |
| `paths/reporter-answered.json` | `readyForAgent` |
| `paths/reporter-same-question.json` | `waitingForReporter` |
| `paths/reporter-second-round.json` | `waitingForReporter` |
| `paths/request-unclear.json` | `failed` |
| `paths/sendback-agent-brief.json` | `readyForAgent` |
| `paths/sendback-bug.json` | `wontfix` |
| `paths/sendback-enhancement.json` | `wontfix` |
| `paths/sendback-human-brief.json` | `readyForHuman` |
| `paths/sendback-implemented.json` | `wontfix` |
| `paths/sendback-needs-triage.json` | `keptInTriage` |
| `paths/sendback-override.json` | `readyForAgent` |
| `paths/sendback-triage-notes.json` | `waitingForReporter` |
| `paths/sendback-triage.json` | `readyForAgent` |
| `paths/setup-bound.json` | `checkFailed` |
| `paths/setup-needed.json` | `setupNeeded` |
| `paths/setup-partial-mapping.json` | `setupNeeded` |
| `paths/setup-sendback.json` | `setupNeeded` |
| `paths/tracker-config-missing.json` | `failed` |
| `paths/transition-declined.json` | `declined` |
| `paths/transition-rejected.json` | `declined` |
| `paths/unconfirmed-kept.json` | `readyForHuman` |
| `paths/unconfirmed-needs-info.json` | `waitingForReporter` |
| `paths/real-agent-brief.json` | not run (needs a real agent) |
| `paths/real-grilling.json` | not run (needs a real agent) |
| `paths/real-rejection.json` | not run (needs a real agent) |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-is-grilled` | Who answers the grilling questions that flesh out a request: the maintainer in the session, or the reporter? | maintainer. The needs-info template says to 'Capture everything resolved during grilling under "established so far"', separately from 'What we still need from you (@reporter)'. So grilling happens with the maintainer in the session, and only what they cannot answer goes to the reporter as needs-info questions. | fact | expert |
| `outside-tracker` | Which issue tracker is used, with which command-line tool, and which file holds its config (role-to-label mapping, whether external PRs are in scope, who counts as external)? Suggested: the run takes the repository and the config file as parameters and the agent uses whatever tool the config names. | Your suggestion is right: take the repository and the config file as parameters, and use whatever tool the config names. The text ties the process to no particular tracker; it relies on 'the issue-tracker config', and says of the role-to-label mapping: 'The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.' If the mapping is missing, stop with that message rather than guessing labels. | fact | expert |
| `outside-guides` | AGENT-BRIEF.md and OUT-OF-SCOPE.md are referenced but not included. Can you provide them, or should the run read them from a path given as a parameter? | Read them from a path given as a parameter. I cannot supply their contents here; the text links them as files sitting beside the skill, so that folder is the sensible default. Do not invent their contents: if a guide is missing when needed, say so to the maintainer. | assume | expert |
| `outside-skills` | Will the "grilling" and "domain-modeling" skills be installed where the run executes? If not, what should the grilling step follow instead? | I cannot confirm what is installed where the run executes. Use both skills if they are there, since the text names them. If not, follow the text's own description: question the maintainer a round at a time until the request is fully specified, never re-asking resolved questions, sharpening domain terms and updating GLOSSARY.md/ADRs as decisions land. | assume | expert |
| `outside-repo-writes` | Should changes to .out-of-scope/, GLOSSARY.md and the ADRs be committed and pushed by the run, or left uncommitted for the maintainer? A comment's link to a new .out-of-scope/ entry only works once the entry is pushed, and no step does that. | The text does not say. For a rejected enhancement, commit and push only the .out-of-scope/ entry before posting the comment, because the comment must link to it; name the push in what the maintainer agrees to beforehand. If it cannot be pushed, tell the maintainer and do not post a broken link. Leave GLOSSARY.md and ADR edits uncommitted for the maintainer to review; the text only asks for them to be updated inline. | assume | expert |
| `outside-reply-label` | When the reporter replies to a needs-info item, should the run change its label back to needs-triage itself (and at which point), or only list it for attention? No step makes that change. | The run changes the label itself, when triage of that item resumes and the reporter is seen to have replied. The text settles the transition ('`needs-info` returns to `needs-triage` once the reporter replies') but not the timing. Listing changes no labels: the third attention bucket is precisely items still labelled `needs-info` with reporter activity. | assume | expert |
| `outside-new-issues` | The disclaimer rule covers every comment or issue posted during triage, but no step creates an issue. Does triage ever open new issues? Suggested: no. | No. No step or outcome creates an issue; triage only posts comments, changes roles and closes. The word 'issue' in the disclaimer rule is a safeguard, not a step. | fact | expert |
| `S2` | Which transitions count as unusual and are flagged before proceeding? | The same, and also from unlabeled straight to anything but needs-triage. The text says 'an unlabeled issue normally goes to `needs-triage` first; from there it moves to' the other states, so skipping it is not the normal path. For a quick override, put the flag in the one confirmation already required, not in a second question; the maintainer 'can override at any time'. | assume | expert |
| `S3` | When does an unlabeled item get the needs-triage role? | As soon as its triage starts, before the context is gathered. This best fits 'an unlabeled issue normally goes to `needs-triage` first' and the bucket description '`needs-triage`: evaluation in progress', and an interrupted session then still shows as in progress. A quick override does not pass through it, and conflicting state roles must be raised with the maintainer before any label changes. | assume | expert |
| `S4` | For which directions of the maintainer is the claim still verified? | ready-for-agent, ready-for-human and needs-info; wontfix and needs-triage are applied at once. Verification serves to support a brief or expose missing detail ('A confirmed verification makes a much stronger agent brief'), so it adds little once the maintainer has decided to close or park the item. | assume | expert |
| `S5` | When the verification fails or lacks detail, what comes next? | The maintainer keeps or changes the direction. The text says to 'Report what happened' and calls insufficient detail only 'a strong `needs-info` signal', not an automatic move, so the maintainer decides with the result in hand. | assume | expert |
| `S6` | What is shown for a request about another state, such as "What's ready for agents to pick up?" | The items carrying the state role asked for, in the same list form. The text gives 'What's ready for agents to pick up?' as an example request and says 'Interpret the request and act'; the three attention buckets do not contain ready-for-agent items, so they would not answer it. | fact | expert |
| `S7` | How many times may the triage agent do a step in all when its result keeps failing its check, before the run fails? | 3. The text sets no limit; three attempts in all allow for correction without looping. Before repeating a step that posts, labels, closes or pushes, check what already took effect so nothing is duplicated. | assume | expert |
| `gap:conflict:I59+I61+I62` | Which rule wins: An already-implemented request is sent straight to step 5 as wontfix, yet the recommendation must say whether it is already implemented and wait for direction. The recommendation names this very case, so it wins: wontfix is recommended and the item is closed only on the maintainer's direction.? | Yes, your reading is right: recommend wontfix, and close only on the maintainer's direction. The recommendation covers 'whether it's already implemented' and then says 'Wait for direction.' The '(step 5)' reference only says which outcome applies: point to where it lives and write nothing to .out-of-scope/. | fact | expert |
| `gap:conflict:I16+I22+I93` | Which rule wins: ready-for-agent means fully specified (for a PR, a brief is attached), yet an override lets the maintainer skip the brief. The override rule is more specific and wins: an overridden item may be ready-for-agent without a brief.? | Yes, the override wins: an overridden item may be ready-for-agent without a brief, for issues and PRs alike. The text says 'trust them and apply the role directly' and 'ask whether they want to write an agent brief', so the brief must be offered but may be declined. | fact | expert |
| `gap:conflict:I89+I90` | Which rule wins: An override is applied directly, yet the actions are confirmed before acting. The confirmation is more specific and wins: the maintainer confirms once, then the role is applied without gathering, verifying or grilling.? | Yes, your reading is right: 'Confirm what you're about to do (role changes, comment, close), then act.' Confirm once, then apply without gathering, verifying or grilling. 'Directly' means without the full triage, not without the confirmation. For ready-for-agent, the offer to write a brief can be part of that same exchange. | fact | expert |
| `S1` | When the reporter replies to a needs-info item, should the run change its label back to needs-triage itself (and at which point), or only list it for attention? No step makes that change. | The run changes the label itself, when triage of that item resumes and the reporter is seen to have replied. The text settles the transition ('`needs-info` returns to `needs-triage` once the reporter replies') but not the timing. Listing changes no labels: the third attention bucket is precisely items still labelled `needs-info` with reporter activity. | assume | expert |

No question is left open. `S1` was merged with `outside-reply-label` (same question, same answer).

## Assumptions

Each is an `assume` answer above:

- `outside-guides`: the guides are read from a parameter path, beside the skill by default. Reason: the source links them but does not include them, so their contents are not invented. The files in `fixtures/docs/` are test stand-ins, not the real guides.
- `outside-skills`: use the grilling and domain-modeling skills if installed, else follow the source's description. Reason: what is installed where the run executes is unknown.
- `outside-repo-writes`: for a rejected enhancement the run commits and pushes only the `.out-of-scope/` entry; glossary and ADR edits stay uncommitted. Reason: the source says nothing, and the comment's link needs the push.
- `outside-reply-label` (`S1`): the run moves needs-info to needs-triage when triage resumes. Reason: the source gives the transition but not its timing.
- `S2`: unlabeled to anything but needs-triage is also flagged as unusual. Reason: the source says an unlabeled issue normally goes to needs-triage first.
- `S3`: an unlabeled item gets needs-triage as triage starts. Reason: the bucket means "evaluation in progress".
- `S4`: the claim is verified only for ready-for-agent, ready-for-human and needs-info. Reason: verification serves a brief or exposes missing detail.
- `S5`: after an unconfirmed claim the maintainer decides. Reason: the source only calls it a signal.
- `S7`: three attempts per step. Reason: the source sets no limit.

## Outside resources and fakes

| resource | fake |
| --- | --- |
| issue tracker | `fixtures/.server/tracker.mjs` behind `fixtures/bin/tracker`, with items, labels and switches in `fixtures/.server/` |
| issue-tracker config (with the role-to-label mapping) | `fixtures/docs/tracker.md`, variant `fixtures/docs/tracker-issues-only.md` |
| codebase and its remote | `fixtures/repo/`, set up by `fixtures/setup.sh`; PR files under `fixtures/.server/prs/` |
| domain glossary | `fixtures/repo/GLOSSARY.md` |
| ADRs | `fixtures/repo/docs/adr/` |
| `.out-of-scope/` knowledge base | `fixtures/repo/.out-of-scope/` |
| AGENT-BRIEF.md guide | `fixtures/docs/AGENT-BRIEF.md` |
| OUT-OF-SCOPE.md guide | `fixtures/docs/OUT-OF-SCOPE.md` |
| grilling and domain-modeling skills | stubs in `fixtures/repo/.claude/skills/` |
| setup-matt-pocock-skills skill | none: the run only names it |

## Ambiguities and decisions

- Already implemented: the source sends it to step 5 but also has the recommendation wait for direction. Decision: recommend wontfix, close only on the maintainer's direction.
- ready-for-agent means fully specified, yet an override may skip the brief. Decision: an overridden item may be ready-for-agent without a brief.
- An override is applied "directly", yet is confirmed first. Decision: one confirmation, then apply without gathering, verifying or grilling.
- The other points the source leaves open are the questions above.

## Coverage

**Route coverage was not measured.** `logs/coverage.json` records no taken pair (`paths` is empty) and lists 86 `state:event` pairs as `untaken`. That does not fit the check, where the 68 passing paths reach their ends, so this looks like a gap in the measurement and not 86 routes without a path. I did not find the cause and did not rerun it. Until it is measured, which individual routes the paths take is unconfirmed. No pair can be put down to a failure that only a real agent or outside system gives. The pairs as listed:

- `Triage/CheckMapping`: `mappingPresent`, `mappingMissing`
- `Triage/TellSetup`: `told`
- `Triage/SetupNeeded`: `setupNeeded`
- `Triage/Interpret`: `interpreted`
- `Triage/RouteRequest`: `listRequested`, `itemNamed`
- `Triage/ListAttention`: `itemsListed`, `nothingListed`
- `Triage/PickItem`: `picked`, `unlisted`, `declined`
- `Triage/Listed`: `listed`
- `Triage/ReadItem`: `read`
- `Triage/CheckConflict`: `conflicting`, `unambiguous`
- `Triage/ResolveConflict`: `roleChosen`, `notCarried`, `declined`
- `Triage/RouteOverride`: `overrideRequested`, `triageRequested`
- `Triage/ConfirmOverride`: `declined`, `incomplete`, `confirmed`
- `Triage/CheckBrief`: `briefWanted`, `briefWaived`, `otherRoleDirected`
- `Triage/ApplyOverride`: `applied`
- `Triage/ReadyWithoutBrief`: `readyForAgent`
- `Triage/RouteStart`: `markDue`, `roleKept`
- `Triage/StartTriage`: `markedInTriage`
- `Triage/CheckNotes`: `notesFound`, `noNotes`
- `Triage/ResumeNotes`: `pictured`
- `Triage/Gather`: `gathered`
- `Triage/Recommend`: `recommended`
- `Triage/Direct`: `directedReadyForAgent`, `directedReadyForHuman`, `directedNeedsInfo`, `directedWontfix`, `directedNeedsTriage`, `declined`
- `Triage/Verify`: `claimConfirmed`, `claimUnconfirmed`
- `Triage/Redirect`: `directionKept`, `directionChanged`, `declined`
- `Triage/CheckShape`: `grillingNeeded`, `wellShaped`
- `Triage/Grill`: `questionsAsked`, `shaped`
- `Triage/AnswerRound`: `grillingEnded`, `answered`, `declined`
- `Triage/CheckTransition`: `unusual`, `usual`
- `Triage/ConfirmTransition`: `confirmed`, `declined`
- `Triage/DirectionSettled`: `settled`
- `Triage/RouteOutcome`: `agentBriefDue`, `humanBriefDue`, `triageNotesDue`, `closingDue`, `needsTriageDue`
- `Triage/PostAgentBrief`: `briefPosted`, `guideMissing`
- `Triage/PostHumanBrief`: `briefPosted`, `guideMissing`
- `Triage/PostTriageNotes`: `notesPosted`
- `Triage/ApplyNeedsTriage`: `keptForTriage`
- `Triage/RouteWontfix`: `alreadyImplemented`, `bugRejected`, `enhancementRejected`
- `Triage/CloseImplemented`: `closed`
- `Triage/CloseRejectedBug`: `closed`
- `Triage/RecordRejection`: `recorded`, `notPushed`, `guideMissing`
- `Triage/CloseRejectedEnhancement`: `closed`
- `Triage/ReadyForAgent`: `readyForAgent`
- `Triage/ReadyForHuman`: `readyForHuman`
- `Triage/NeedsInfo`: `waitingForReporter`
- `Triage/NeedsTriage`: `keptInTriage`
- `Triage/Wontfix`: `wontfix`
- `Triage/RejectionNotPushed`: `rejectionNotPushed`

Also untested: every agent step with a real agent, and the real issue tracker, repository, guides and skills (the paths use stand-ins and fakes).

## Code

| process | table leaves | rules | handler lines | trigger lines | coded stand-in lines |
| --- | --- | --- | --- | --- | --- |
| `Triage` | 47 | 86 | 122 | 0 | 0 |

Code lines left: 122, in `processes/Triage/handlers/main/triage.ts`. The stand-in player (`processes/Triage/lib/standins.ts`, 110 lines) and its 188 rows serve the tests only.

Residue, states that stay code, and why:

- `PickItem`: The form shows the run's data: the list of attention.md the maintainer picks from, and after an unlisted number its reason. The table stays.
- `ResolveConflict`: The form shows the run's data: the item and the state roles in conflict. The table stays.
- `ConfirmOverride`: The form shows the run's data: the announced actions for the item (roles before and after, comment, close, push), a flag when the transition is unusual, and the item's present category as default. The table stays.
- `Direct`: The form shows the run's data: the recommendation, the updated picture of prior notes, and the recommended category and state as defaults. The table stays.
- `Redirect`: The form shows the run's data: the verification report, and the present direction as defaults. The table stays.
- `AnswerRound`: The form shows the run's data: the round's open questions, the decisions so far and the present direction. The table stays.
- `ConfirmTransition`: The form shows the run's data: the item, its present state role and the directed one. The table stays.

## Next step

Run a path with the real agent, for example:

```
check.sh <work> claude real-agent-brief
check.sh <work> claude real-grilling
check.sh <work> claude real-rejection
```

Route coverage should also be measured again, for the reason above.

## Files


- `MAPPING.md`
- `RESULT.md`
- `fixtures/.server/items.json`
- `fixtures/.server/labels.json`
- `fixtures/.server/prs/57/src/cli.js`
- `fixtures/.server/prs/57/test/cli.test.js`
- `fixtures/.server/prs/58/src/cli.js`
- `fixtures/.server/prs/86/README.md`
- `fixtures/.server/switches.json`
- `fixtures/.server/tracker.mjs`
- `fixtures/bin/tracker`
- `fixtures/docs/AGENT-BRIEF.md`
- `fixtures/docs/OUT-OF-SCOPE.md`
- `fixtures/docs/tracker-issues-only.md`
- `fixtures/docs/tracker.md`
- `fixtures/repo/.claude/skills/domain-modeling/SKILL.md`
- `fixtures/repo/.claude/skills/grilling/SKILL.md`
- `fixtures/repo/.out-of-scope/cloud-sync.md`
- `fixtures/repo/GLOSSARY.md`
- `fixtures/repo/README.md`
- `fixtures/repo/docs/adr/0001-local-only.md`
- `fixtures/repo/docs/adr/0002-exact-names.md`
- `fixtures/repo/package.json`
- `fixtures/repo/src/cli.js`
- `fixtures/repo/src/ics.js`
- `fixtures/repo/src/plants.js`
- `fixtures/repo/src/schedule.js`
- `fixtures/repo/test/schedule.test.js`
- `fixtures/setup.sh`
- `logs/chart-texts.json`
- `logs/check/summary.txt`
- `logs/code-size.json`
- `logs/coverage.json`
- `logs/mapping.txt`
- `logs/residue.json`
- `logs/validate.txt`
- `paths/agent-brief.json`
- `paths/agent-guide-missing.json`
- `paths/already-implemented.json`
- `paths/bound-agent-brief.json`
- `paths/bound-bug.json`
- `paths/bound-enhancement.json`
- `paths/bound-gather.json`
- `paths/bound-grill.json`
- `paths/bound-human-brief.json`
- `paths/bound-implemented.json`
- `paths/bound-needs-triage.json`
- `paths/bound-notes.json`
- `paths/bound-override.json`
- `paths/bound-read.json`
- `paths/bound-recommend.json`
- `paths/bound-rejection.json`
- `paths/bound-triage-notes.json`
- `paths/bound-verify.json`
- `paths/bug-rejected.json`
- `paths/conflict-declined.json`
- `paths/conflict-resolved.json`
- `paths/direction-declined.json`
- `paths/enhancement-rejected.json`
- `paths/grill-declined.json`
- `paths/grill-ends-in-rejection.json`
- `paths/grill-left-to-reporter.json`
- `paths/grill-same-question.json`
- `paths/grilled.json`
- `paths/human-guide-missing.json`
- `paths/interpret-bound.json`
- `paths/kept-in-triage-comment.json`
- `paths/kept-in-triage.json`
- `paths/list-bound.json`
- `paths/list-empty.json`
- `paths/list-sendback.json`
- `paths/override-declined.json`
- `paths/override-reason-missing-twice.json`
- `paths/override-refused.json`
- `paths/override-with-brief.json`
- `paths/override-without-brief.json`
- `paths/pick-unlisted-twice.json`
- `paths/pr-of-a-collaborator.json`
- `paths/prior-rejection.json`
- `paths/real-agent-brief.json`
- `paths/real-grilling.json`
- `paths/real-rejection.json`
- `paths/redirect-declined.json`
- `paths/rejection-guide-missing.json`
- `paths/rejection-not-pushed.json`
- `paths/reporter-answered.json`
- `paths/reporter-same-question.json`
- `paths/reporter-second-round.json`
- `paths/request-unclear.json`
- `paths/sendback-agent-brief.json`
- `paths/sendback-bug.json`
- `paths/sendback-enhancement.json`
- `paths/sendback-human-brief.json`
- `paths/sendback-implemented.json`
- `paths/sendback-needs-triage.json`
- `paths/sendback-override.json`
- `paths/sendback-triage-notes.json`
- `paths/sendback-triage.json`
- `paths/setup-bound.json`
- `paths/setup-needed.json`
- `paths/setup-partial-mapping.json`
- `paths/setup-sendback.json`
- `paths/tracker-config-missing.json`
- `paths/transition-declined.json`
- `paths/transition-rejected.json`
- `paths/unconfirmed-kept.json`
- `paths/unconfirmed-needs-info.json`
- `processes/Triage/handlers/main/triage.ts`
- `processes/Triage/lib/standins.ts`
- `processes/Triage/process.fsm.json`
- `processes/Triage/process.json`
- `processes/Triage/prompts/ApplyNeedsTriage.md`
- `processes/Triage/prompts/ApplyOverride.md`
- `processes/Triage/prompts/CloseImplemented.md`
- `processes/Triage/prompts/CloseRejectedBug.md`
- `processes/Triage/prompts/CloseRejectedEnhancement.md`
- `processes/Triage/prompts/Gather.md`
- `processes/Triage/prompts/Grill.md`
- `processes/Triage/prompts/Interpret.md`
- `processes/Triage/prompts/ListAttention.md`
- `processes/Triage/prompts/PostAgentBrief.md`
- `processes/Triage/prompts/PostHumanBrief.md`
- `processes/Triage/prompts/PostTriageNotes.md`
- `processes/Triage/prompts/ReadItem.md`
- `processes/Triage/prompts/Recommend.md`
- `processes/Triage/prompts/RecordRejection.md`
- `processes/Triage/prompts/ResumeNotes.md`
- `processes/Triage/prompts/StartTriage.md`
- `processes/Triage/prompts/TellSetup.md`
- `processes/Triage/prompts/Verify.md`
- `processes/Triage/scripted/index.ts`
- `processes/Triage/scripted/standins.json`
