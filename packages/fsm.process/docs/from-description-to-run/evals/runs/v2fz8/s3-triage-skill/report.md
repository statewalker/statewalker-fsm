# Formalize report

Verdict: verified

## Measures

- processes: 1
- states: 76
- rules: 190
- promptWords: 5780
- paths: 58

## Paths

58 paths run, 58 passed, 0 failed. The runs used scripted stand-ins for the agent steps.

| Path | End | Result |
|---|---|---|
| already-implemented | closedImplemented | passed |
| analysis-failed | toolFailed | passed |
| analysis-limit | readyForAgent | passed |
| analysis-twice | readyForAgent | passed |
| apply-failed | toolFailed | passed |
| change-category | readyForAgent | passed |
| conflicting-labels | readyForAgent | passed |
| enhancement-verified | readyForAgent | passed |
| gather-failed | toolFailed | passed |
| grill-asked-again | readyForHuman | passed |
| grill-cut-short | needsInfo | passed |
| grill-four-rounds | readyForAgent | passed |
| grill-ruled-out | readyForAgent | passed |
| grill-skill-unavailable | toolFailed | passed |
| insufficient-grill-anyway | readyForAgent | passed |
| insufficient-needs-info | needsInfo | passed |
| list-empty | listDone | passed |
| list-failed | toolFailed | passed |
| list-nothing-picked | listDone | passed |
| list-pick-one | readyForAgent | passed |
| list-pick-unknown | listDone | passed |
| list-ready | listDone | passed |
| move-agent-brief-asked | readyForAgent | passed |
| move-agent-no-brief | readyForAgent | passed |
| move-apply-failed | toolFailed | passed |
| move-draft-changed-twice | readyForHuman | passed |
| move-dropped | overrideRefused | passed |
| move-needs-info | needsInfo | passed |
| move-needs-triage | leftInTriage | passed |
| move-out-of-wontfix | leftInTriage | passed |
| move-plan-failed | toolFailed | passed |
| move-pr-no-brief | readyForAgent | passed |
| move-refused | overrideRefused | passed |
| move-unlabeled-human | readyForHuman | passed |
| move-wontfix-bug | closedRejectedBug | passed |
| move-wontfix-enhancement | closedRejectedEnhancement | passed |
| move-wontfix-implemented | closedImplemented | passed |
| needs-info-no-reply | needsInfo | passed |
| pr-check-failed | toolFailed | passed |
| pr-out-of-scope-named | readyForHuman | passed |
| pr-ready-for-human | readyForHuman | passed |
| pr-wontfix | closedRejectedEnhancement | passed |
| prior-rejection-reconsidered | readyForAgent | passed |
| prior-rejection-upheld | closedRejectedEnhancement | passed |
| recommend-stop | triageStopped | passed |
| refuted-bug | leftInTriage | passed |
| rejected-bug-reason-asked | closedRejectedBug | passed |
| rejected-bug | closedRejectedBug | passed |
| renamed-labels | readyForAgent | passed |
| reopen-confirmed | readyForAgent | passed |
| resume-fourth-needs-info | needsInfo | passed |
| resume-fourth-needs-triage | leftInTriage | passed |
| resume-partial-reply | needsInfo | passed |
| stop-no-mapping | requestStopped | passed |
| stop-not-found | requestStopped | passed |
| stop-not-understood | requestStopped | passed |
| stop-tracker-unreachable | toolFailed | passed |
| unusual-move-refused | leftUnchanged | passed |

## Questions

### q1

- Question: An item can be set to `needs-info`, get a reporter reply, be triaged again and go back to `needs-info`. How many times may this repeat, and what happens after the last time?
- Status: answered
- Answer: No limit. Every return to `needs-info` is directed by the maintainer, who can choose another outcome at any time.

### q2

- Question: How many rounds of grilling questions are allowed in one triage, and what happens if the request is still not in shape after the last one?
- Status: answered
- Answer: No fixed limit. Grilling ends when the request is in shape or when the maintainer says to stop; if it is still not in shape then, the maintainer decides the outcome.

### q3

- Question: A triage can end with the item still in `needs-triage`, to be picked up again later. How many times may this happen, and what happens after the last time?
- Status: answered
- Answer: No limit. Each new triage is started by the maintainer.

### q4

- Question: When a reporter replies to a `needs-info` item, when does its label change to `needs-triage`, and who changes it?
- Status: answered
- Answer: It stays `needs-info` until the maintainer picks it; the agent then sets `needs-triage`.

### q5

- Question: How long should an item wait in `needs-info` for the reporter, and what happens if no reply ever comes?
- Status: answered
- Answer: No time limit: it stays `needs-info` until a reply arrives or the maintainer overrides.

### q6

- Question: What happens when the reporter has replied but answered only some, or none, of the outstanding questions?
- Status: answered
- Answer: Show the maintainer an updated picture and continue triage; unanswered questions may be asked again through `needs-info`. Only resolved questions are not re-asked.

### q7

- Question: After an item is set to `needs-info` or left in `needs-triage`, is that triage finished, or does it stay open and wait?
- Status: answered
- Answer: Finished; the item is taken up again only when `/triage` is invoked again.

### q8

- Question: After the agent gives its category and state recommendation, which answers can the maintainer give, and what does each lead to?
- Status: answered
- Answer: Agree (continue to verification); give a different category or state (continue with the maintainer's choice); ask for more analysis (the agent recommends again); stop (item left as it is).

### q9

- Question: After verification and any grilling, does the direction the maintainer gave before verification still decide the outcome, or must the maintainer be asked again?
- Status: answered
- Answer: The earlier direction stands unless verification or grilling changes the picture; then ask again.

### q10

- Question: When the agent finds that the request is already implemented, is the item closed as `wontfix` at once, or only after the maintainer has seen the recommendation and agreed?
- Status: answered
- Answer: Only after the maintainer has seen the recommendation and agreed.

### q11

- Question: When an earlier rejection in `.out-of-scope/` resembles the request, what happens after it is surfaced?
- Status: answered
- Answer: The maintainer decides whether to reject again or reconsider; resemblance alone does not reject it.

### q12

- Question: What happens when the claim fails verification, for example a bug cannot be reproduced or a PR's tests fail?
- Status: answered
- Answer: Report it to the maintainer, who chooses the outcome.

### q13

- Question: When verification finds insufficient detail, does the item always go to `needs-info` without grilling, or does someone decide?
- Status: answered
- Answer: The maintainer decides; `needs-info` is what the agent recommends.

### q14

- Question: How is the claim of an enhancement issue with no attached code verified?
- Status: answered
- Answer: The agent checks the described current behaviour against the codebase and reports the result. It is a light check that can reuse what was found while gathering context, with nothing to reproduce or run.

### q15

- Question: Who decides that a request needs grilling, and who answers the grilling questions?
- Status: answered
- Answer: The agent decides; the maintainer answers. The maintainer may still ask for grilling or cut it short.

### q16

- Question: When is `needs-triage` applied to an unlabeled item, and in which cases may it be skipped?
- Status: answered
- Answer: Applied when triage of the item starts; skipped only on a maintainer override.

### q17

- Question: When is the category label (`bug` or `enhancement`) applied, and what happens if an item has none or both?
- Status: answered
- Answer: Applied with the outcome, as the maintainer directed; none or both is corrected then, asking the maintainer if unclear.

### q18

- Question: When an item has conflicting state labels and the maintainer has been asked, what happens once they answer?
- Status: answered
- Answer: The agent keeps the state they name, removes the others and continues the triage.

### q19

- Question: When the label mapping is missing and the user has been told to run `/setup-matt-pocock-skills`, what does triage do?
- Status: answered
- Answer: Stop; `/triage` is invoked again after the setup.

### q20

- Question: Which state changes count as unusual, should the agent question one even when the maintainer asks for it, and what happens after the maintainer confirms or refuses it?
- Status: answered
- Answer: Any change not listed in the state transitions is unusual; flag it and ask even on an override; apply it if confirmed, otherwise leave the item unchanged. A maintainer moving an unlabeled item straight to a state is an ordinary override, not unusual. On an override the flag is part of the one confirmation already asked, not a second question.

### q21

- Question: On a quick override (for example "move #42 to ready-for-agent"), must the agent wait for the maintainer's approval of what it is about to do, and what if they refuse?
- Status: answered
- Answer: Yes, wait; if refused, change nothing.

### q22

- Question: When the maintainer moves an item to `ready-for-agent` without grilling: if they do not want an agent brief, is the item left ready without one, and if they do, who writes it?
- Status: answered
- Answer: Left `ready-for-agent` without a brief if declined; if wanted, the agent writes and posts it.

### q23

- Question: On a quick override to `ready-for-human`, `needs-info` or `wontfix`, are the usual brief, triage notes or closing comment still required, and where does their content come from without grilling?
- Status: answered
- Answer: Yes, required; the agent drafts it from the item and the maintainer's words, and shows it in the confirmation.

### q24

- Question: For a PR that is ready for a human to merge, is a brief still needed, and must it say why the work cannot be delegated?
- Status: answered
- Answer: Yes, post the same brief as for an issue, including why it cannot be delegated

### q25

- Question: When a PR is marked `wontfix`, is the PR itself closed, and which closing comment is used?
- Status: answered
- Answer: Close the PR, using the same three kinds of comment as for issues.

### q26

- Question: Are `ready-for-agent`, `ready-for-human` and `wontfix` final for triage, or can an item return from them (for example when the work fails or a closed issue is reopened)?
- Status: answered
- Answer: Final, except by a maintainer override

### q27

- Question: When a repo does not treat external PRs as a request surface, is a PR the maintainer names explicitly still triaged?
- Status: answered
- Answer: Yes, a named PR is always triaged.

### q28

- Question: What happens when the attention list is empty or the maintainer picks nothing, and is the list shown again after one item is triaged?
- Status: answered
- Answer: The request ends in both cases; after one item is triaged the list is not shown again. The maintainer can ask for the list again at any time.

### q29

- Question: What should be shown when the maintainer asks "What's ready for agents to pick up?", and does the request end there?
- Status: answered
- Answer: The `ready-for-agent` items, oldest first with a one-line summary each; the request ends.

### q30

- Question: What happens when the maintainer's request cannot be understood, or the named issue or PR cannot be found?
- Status: answered
- Answer: Tell the maintainer and stop

### q31

- Question: How long should triage wait for the maintainer's direction or answer (on labels, the recommendation, an unusual move or an override), and what happens if none comes?
- Status: answered
- Answer: No time limit: triage waits and changes nothing until the maintainer answers.

### q32

- Question: What happens when a tool triage relies on fails, such as the issue tracker refusing a comment, label or closure, or a called skill being unavailable?
- Status: answered
- Answer: Stop, and tell the maintainer what failed and what was already done.

### q33

- Question: No answer was given to this yet. If you move an item to `ready-for-agent` without grilling and decline an agent brief, it can be left without one. But line 39 says that `ready-for-agent` on a PR means a brief is attached. Can the brief also be declined for a PR?
- Status: answered
- Answer: Yes: a PR may also be left `ready-for-agent` without a brief. The override section (line 90) has no exception for a PR; line 39 describes the normal triage outcome, and the maintainer can override at any time.

### q34

- Question: No answer was given to this yet. On a quick override, the agent shows you what it will do, including any drafted brief, triage notes or closing comment, and waits for approval. What happens if you ask for changes to the draft instead of approving or refusing?
- Status: answered
- Answer: The agent revises the draft and asks for confirmation again, changing nothing until you approve

## Assumptions

- design/top-level.json did not exist in the work folder when this phase was drawn (the design folder was absent). The names of the ends, the phase's boundary and dependsOn being empty were therefore derived from source.md, model.json and the owner's answers, not taken from the top level; they must be checked against it once it exists.
- The phase stops once the item is settled: conflicting state labels, applying needs-triage, prior triage notes and the override confirmation are left to the phases that follow.
- A move request whose target is missing or is not one of the five state roles counts as a request that cannot be understood.
- The ready-for-agent list includes PRs only when the tracker config treats PRs as a request surface, as the attention list does.
- `design/top-level.json` did not exist when this phase was drawn. The end names `picked`, `finished` and `failed`, and the input and output names, were chosen here and have not been checked against the top level; they must be matched to the names it uses.
- For the same reason the phase's scope is taken from its id: it covers both the attention list, including the maintainer's pick, and the `ready-for-agent` list. No dependency on another phase could be read; the label mapping check and the reading of the request are taken to happen before it.
- A pick that cannot be understood or found is treated like a request that cannot be understood (q30): tell the maintainer and stop.
- The top level was not available, so this phase is taken to begin once the item is resolved to an issue or PR and the label mapping is known, and to end `gathered` or `failed`.
- Settling conflicting state labels, setting needs-triage at the start of triage and presenting the updated picture are done in this phase, because they need the item to be read first.
- An item with a category label but no state label is treated like an unlabeled one: needs-triage is set when its triage starts.
- An item that is ready-for-agent, ready-for-human or wontfix, or needs-info with no reporter reply, keeps its label while context is gathered.
- The maintainer may ask for more analysis at most 3 times in one triage (defaultLoopLimit), because neither the source nor the owner's answers bound this loop; after the third, the maintainer agrees, chooses another category or state, or stops.
- When the maintainer changes only the category or only the state, the other part of the recommendation stands.
- This phase changes nothing on the item. A directed state change that is unusual (q20) is flagged and confirmed where the outcome is applied, because the direction can still change after verification or grilling (q9).
- A PR is verified by checking its diff, whether it is a bug fix or an enhancement; the bug's steps are not reproduced separately.
- The verification report is given to the maintainer in the conversation; nothing is posted on the item and no label is changed in this phase.
- When the maintainer already directed wontfix because the request is already implemented, a check that only shows the behaviour exists does not change the picture, so the maintainer is not asked again.
- A test or command that runs and fails is a failed claim, which the maintainer decides on (q12); one that cannot be started is a failed tool, which stops triage (q32).
- When the maintainer names only an outcome state after the report, the category directed earlier stands. When they only ask for grilling, the whole earlier direction stands until grilling ends.
- The agent decides on its own to grill only when the directed state is ready-for-agent or ready-for-human, because only those need a fully shaped request. For needs-info, wontfix or needs-triage it grills only when the maintainer asks.
- Grilling takes place in the conversation with the maintainer: nothing is posted on the item and no label is changed in this phase. Only GLOSSARY.md and the ADRs are changed.
- When the maintainer says to stop and answers some questions in the same reply, those answers are still recorded.
- When the maintainer says to stop but the request is in shape by then, the earlier direction stands unless grilling changed the picture.
- When the maintainer names only an outcome state after grilling, the category directed earlier stands.
- When the direction is wontfix and neither the maintainer's words nor the findings tell whether the request is already implemented or rejected, the maintainer is asked, because the closing comment depends on it.
- A directed state that the item already has is not a state change, so it is not unusual: the comment that goes with it is still written and the category is still corrected.
- The steps are done in this order: the .out-of-scope/ entry, the comment, the labels, the closure. The source gives the order only for a rejected enhancement (entry, comment, close); OverrideState uses the same order.
- On a normal triage outcome of ready-for-agent the brief is always written, grilled or not. The question whether a brief is wanted (line 90) belongs to the quick override.
- The maintainer is not shown the comment for approval before it is posted: only a quick override asks for that (line 90, q21).
- Partial progress on an item left in needs-triage is noted whenever this triage established something not yet on the item; the source only calls the comment optional.
- When a closed item is moved out of wontfix, the confirmation says that it is closed and it is reopened only if the maintainer asks; the source does not mention reopening, and OverrideState assumes the same.
- design/top-level.json was not in the work folder when this phase was drawn. The end names (changed, unchanged, failed), the inputs and the empty dependsOn come from the source and the answers and must be matched against the top level.
- This phase applies the approved change itself instead of handing it to the phase that applies a normal triage outcome, because line 90 says to confirm and then act.
- The request phase before this one has already checked the label mapping, understood the request and resolved the item.
- Asking for changes at the confirmation has no count limit, so defaultLoopLimit (3) is not applied: q34 says the agent asks again until the maintainer approves, and the maintainer drives every round.
- On an override, the state the maintainer named also answers the question about conflicting state labels, so the conflict is flagged in the one confirmation and not asked separately.
- When a closed item is moved out of wontfix, the confirmation says it is closed and it is reopened only if the maintainer asks; the source does not mention reopening.
- design/top-level.json was not in the work folder when the phases were joined, so the top level of design/chart.json is taken from the variable designPhases.
- Lists are shown by ListItems only: in the joined chart TakeRequest ends ListAsked when a list is asked for, and its own states ListAttention, PickItem and ListReady are left out.
- When the maintainer directs wontfix because the request is already implemented and the redundancy check found the implementation, the outcome is applied without verification or grilling (line 70); every other direction is verified first.
- VerifyClaim always leads to Grill, whose first state decides whether grilling is needed; when it is not, the outcome is applied at once.
- OverrideState applies the approved change itself, so an override does not pass through ApplyOutcome, although the top level planned it so; passing through both would post the comment twice.
- An unusual move of an item triaged again from ready-for-agent, ready-for-human, wontfix or an unanswered needs-info is asked about once, before the outcome is applied, and not when its context is gathered.
- When an override fails, the parent tells the maintainer what failed and what was already done, because OverrideState has no state that does so.
- The engine ends a process on the name of the event that leaves its last step, so where a step's event ends the whole process it carries the end's name instead of the design's: nothingPicked, told and shown in ListItems are listDone; reported in the six failure reports and told in TellOverrideFailure are toolFailed; stopped is triageStopped; refused is leftUnchanged in ConfirmMove and overrideRefused in OverrideState. No step or route was added for this.
- For the same reason a phase that leads on to another phase is left by its step's own event (for example stands, outcomeChosen or grillingAsked instead of VerifyClaim.settled), and the parent routes each of them where the design routes the phase's end.
- The design's TakeRequest.RequestEnded is left out of the chart, because no step of the joined chart raises it.
- The process takes as start parameters, besides the request, the label mapping and the tracker config: the tracker's repository (tracker), the folder of the codebase (repoPath) and the folder holding AGENT-BRIEF.md and OUT-OF-SCOPE.md (docsDir), because an agent step works in an empty folder and has to be told where these are.
- When the maintainer declines a form instead of answering it, this counts as the answer that ends or refuses: picking nothing, stopping the triage, stopping grilling, not confirming an unusual move, dropping or refusing an override. Where the design has no such answer (AskStateRole, AwaitOutcomeAfterCheck, AwaitOutcomeAfterGrilling, AskOutcomeDetails) the form is asked again.
- A form answer that satisfies none of a step's rules, such as a change that names nothing different or an incomplete answer, is asked again without a limit, as the engine does by itself; nothing is changed meanwhile (q31).
- The maintainer's pick must be one of the items shown in the attention list; any other answer counts as not understood or not found.
- When an agent step itself breaks down or returns something its rules refuse, it is not sent back: it follows the step's failed route where the design draws one, and otherwise the run ends with the engine's own failed event, without a report step.
- Whether the maintainer asked for grilling or ruled it out, and what they added in their own words, are kept in variables of their own (grilling, maintainerNote) beside direction, which holds category, state and wontfixReason.
- Each agent step runs on its own, so LoadSkills returns what the grilling and domain-modeling skills ask for as text (skillGuidance), and the grilling steps after it follow that text.
- What the design tells the maintainer in the conversation is kept as text in the run's data (stopMessage, listMessage, updatedPicture, verificationMessage, grillingMessage, failureMessage); where an answer is awaited, the form shows it.
- The kind of model and the effort of each agent step were chosen here: small and low for lookups, labels and messages; normal for writing and judging; big for the recommendation, the grilling questions, reproducing a bug and checking a PR's diff.

## Untested

`proofResults.unshown` is empty: no end, loop or owner answer is listed as shown by no path.

The library reached the stage `pathsPassed`. Send-backs used: design 0, writing 0, phases none. Joins made: 1.

What the proof does not cover:

- **Agent behaviour.** The agent steps were played by rows of `scripted/standins.json`, and forms were answered from the path files. The paths show the routing between states. They do not show that a real agent follows the prompts.
- **Outside systems.** No path used a real issue tracker, codebase, `.out-of-scope/` folder, `GLOSSARY.md`, ADRs or the grilling and domain-modeling skills. There is no run with a real agent.
- **The mapping check.** `logs/check/summary.txt` carries warnings from the check script about `MAPPING.md` in the work folder (missing or empty, state and event keys and end names not listed). That file did not exist when the paths ran. The `mapping.md` written with this report was not run through that check.
- **Events no path fires** (20, read from the run traces): `CollectReady.failed`, `ReadItem.failed`, `KeepNamedRole.failed`, `ExploreCodebase.failed`, `CheckRedundancy.failed`, `CheckPriorRejection.failed`, `AwaitFinalDirection.changed`, `AwaitFinalDirection.triageStopped`, `ReproduceBug.failed`, `CheckDiff.insufficient`, `CheckCurrentBehaviour.failed`, `CheckCurrentBehaviour.refuted`, `RecordDecisions.failed`, `WriteAgentBrief.failed`, `WriteHumanBrief.failed`, `NoteProgress.nothingToNote`, `RecordRejection.failed`, `PostComment.failed`, `CloseItem.failed`, `DraftChange.failed`.

## Failing checks

none
