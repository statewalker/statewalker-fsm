# Triage process library: result

## Summary

The library is one process, `Triage`. It interprets the maintainer's request (lists what needs attention or resolves one issue or PR), assesses the item, settles category and state with the maintainer (with verification and optional grilling), and applies the outcome on the tracker. A separate branch, `Override`, moves an item straight to a named state after confirmation.

**It is not ready to run.** The current check fails validation on a leftover prompt file, and with that file removed (in a scratch copy) 4 data errors remain. No paths were generated or run.

## Verification

`out/logs/check/summary.txt` accumulates output: only its first block describes the current library. When the default check stops at validation it does not rewrite its summary, so older blocks were carried along. All `static:` and `paths:` lines, verbatim:

```
static: 1 error(s), 0 warning(s)
static: 1 error(s), 0 warning(s)
static: 24 error(s), 65 warning(s) (1 processes, 3/37 states reached, 13 ends witnessed; 32 table leaves, 18386 cases; 0 reads checked)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

The only `paths:` line is the generator's report from a stale block. The current run has none, and no path ran.

### Current library (the static check of this merge)

```
static: 1 error(s), 0 warning(s)
```

- `ERROR VALID P3            Triage/Triage/prompts/RecommendRoles.md: prompt "RecommendRoles" names no state`
  — the prompt file `RecommendRoles.md` had no state of that name when this ran; validation stops here.

### Stale: an earlier default check

```
static: 1 error(s), 0 warning(s)
```

- `ERROR VALID P3            Triage/Triage/prompts/Recommend.md: prompt "Recommend" names no state`
  — the prompt file `Recommend.md` had no state of that name when this ran; validation stops here.

### Stale: an earlier static check, of an earlier version of the chart

```
static: 24 error(s), 65 warning(s) (1 processes, 3/37 states reached, 13 ends witnessed; 32 table leaves, 18386 cases; 0 reads checked)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

- `ERROR VALID A2 (strict)   Triage/Settle/Recommend: agent state "Recommend" declares the output "directedCategory", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `ERROR VALID A2 (strict)   Triage/Settle/Recommend: agent state "Recommend" declares the output "directedState", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `ERROR VALID A2 (strict)   Triage/Settle/Recommend: agent state "Recommend" declares the output "directedReason", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `ERROR VALID A2 (strict)   Triage/Settle/Recommend: agent state "Recommend" declares the output "directedWontfix", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `ERROR VALID A2 (strict)   Triage/Settle/Recommend: agent state "Recommend" declares the output "established", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `ERROR VALID A2 (strict)   Triage/Settle/Recommend: agent state "Recommend" declares the output "openQuestions", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `ERROR VALID A2 (strict)   Triage/Settle/Recommend: agent state "Recommend" declares the output "note", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `ERROR VALID D2 (strict)   Triage: "Triage" declares file comment.md in its cells, but only "DraftDecisionComment" uses it: declare it lower`
  — `comment.md` was declared higher in the chart than its only user.
- `ERROR RULE  NO CASE       Triage/Intake/CheckSetup: configured: no case makes its rule hold (when true); nor with the data its witness route leaves (Triage/CheckSetup: the simulated data takes setupNeeded, not configured (the route's earlier inputs decide it))`
  — no test case made one rule of `CheckSetup` hold, so that rule is unproved.
- `ERROR RULE  AGENT EVENT   Triage/Settle/Verify: disproved: its rule accepts only event "failed", which the agent's 'event' enum (confirmed, disproved, insufficient) does not list: no output of the agent produces disproved`
  — the event names the agent of `Verify` could return did not match the names its rules accept.
- `ERROR RULE  AGENT EVENT   Triage/RecordRejectedRequest: rejectionRecorded: its rule accepts only event "recorded", which the agent's 'event' enum (rejectionRecorded) does not list: no output of the agent produces rejectionRecorded`
  — the event names the agent of `RecordRejectedRequest` could return did not match the names its rules accept.
- `ERROR RULE  AGENT EVENT   Triage/DraftDecisionComment: commentDrafted: its rule accepts only event "written", which the agent's 'event' enum (commentSkipped, commentDrafted) does not list: no output of the agent produces commentDrafted`
  — the event names the agent of `DraftDecisionComment` could return did not match the names its rules accept.
- `ERROR RULE  AGENT EVENT   Triage/DraftDecisionComment: commentSkipped: its rule accepts only event "noComment", which the agent's 'event' enum (commentSkipped, commentDrafted) does not list: no output of the agent produces commentSkipped`
  — the event names the agent of `DraftDecisionComment` could return did not match the names its rules accept.
- `ERROR RULE  AGENT EVENT   Triage/ApplyDecision: decisionApplied: its rule accepts only event "applied", which the agent's 'event' enum (decisionApplied) does not list: no output of the agent produces decisionApplied`
  — the event names the agent of `ApplyDecision` could return did not match the names its rules accept.
- `ERROR REACH END UNREACHED Triage end listingShown: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end conflictUnresolved: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end overrideDeclined: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end cancelled: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end readyForAgent: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end readyForHuman: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end needsInfo: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end needsTriage: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end closedImplemented: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `ERROR REACH END UNREACHED Triage end closedRejected: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator found no route to this end, because of the event-name and test-data faults above.
- `warn  RULE  CASE FAILS    Triage/Intake/CheckSetup: case "complete mapping": expected configured, got setupNeeded (labels=absent)`
  — a hand-written case for `CheckSetup` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Intake/Interpret: case "a named issue": expected itemChosen, got revise (event=absent; item=absent; item.number=absent; item.kind=absent; requestedState=absent; attention=absent; query=absent; problem=absent; listing=absent; tracker=absent)`
  — a hand-written case for `Interpret` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Intake/Interpret: case "a move to a named state": expected overrideRequested, got revise (event=absent; item=absent; item.number=absent; item.kind=absent; requestedState=absent; attention=absent; query=absent; problem=absent; listing=absent; tracker=absent)`
  — a hand-written case for `Interpret` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Intake/Interpret: case "what needs attention": expected listAsked, got revise (event=absent; item=absent; item.number=absent; item.kind=absent; requestedState=absent; attention=absent; query=absent; problem=absent; listing=absent; tracker=absent)`
  — a hand-written case for `Interpret` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Intake/Interpret: case "unclear before a listing": expected unclear, got revise (event=absent; item=absent; item.number=absent; item.kind=absent; requestedState=absent; attention=absent; query=absent; problem=absent; listing=absent; tracker=absent)`
  — a hand-written case for `Interpret` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Intake/Interpret: case "unclear reply to a listing": expected unclear, got revise (event=absent; item=absent; item.number=absent; item.kind=absent; requestedState=absent; attention=absent; query=absent; problem=absent; listing={"query":"what needs attention","groups":[]}; tracker=absent)`
  — a hand-written case for `Interpret` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Intake/Interpret: case "a reply picking nothing": expected listingShown, got revise (event=absent; item=absent; item.number=absent; item.kind=absent; requestedState=absent; attention=absent; query=absent; problem=absent; listing={"query":"what needs attention","groups":[]}; tracker=absent)`
  — a hand-written case for `Interpret` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  NO CASE       Triage/Intake/Interpret: listAsked: no case makes its rule hold (when outputs.event == "listAsked" && has(outputs.attention) && has(outputs.query) && trim(outputs.query) != ""); it reads outputs.attention, outputs.query together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes setupNeeded, not configured (the route's earlier inputs decide it))`
  — no test case made one rule of `Interpret` hold, so that rule is unproved.
- `warn  RULE  CASE FAILS    Triage/Intake/Query: case "the three buckets": expected listed, got revise (event=absent; listing.groups=absent; attentionAsked=true; tracker=absent)`
  — a hand-written case for `Query` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Intake/Query: case "one state asked for": expected listed, got revise (event=absent; listing.groups=absent; attentionAsked=false; tracker=absent)`
  — a hand-written case for `Query` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  NO CASE       Triage/Intake/Query: listed: no case makes its rule hold (when outputs.event == "listed" && outputs.listing.groups.all(g, g.count == size(g.items)) && (!vars.attentionAsked || (size(o); it reads outputs.listing, vars.attentionAsked, params.tracker together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes setupNeeded, not configured (the route's earlier inputs decide it))`
  — no test case made one rule of `Query` hold, so that rule is unproved.
- `warn  RULE  CASE FAILS    Triage/Assess/Recommend: case "verify": expected verificationRequested, got revise (recommend answered {"next":"verify","category":"bug","state":"ready-for-agent","reason":"Clear report."}; event=absent; redundancy.implemented=absent; recommendation.state=absent; item=absent; currentState=absent; priorNotes=absent; codebas)`
  — a hand-written case for `Recommend` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Assess/Recommend: case "apply implemented": expected directed, got revise (recommend answered {"next":"apply","category":"enhancement","state":"wontfix","reason":"It exists."}; event=absent; redundancy.implemented=absent; recommendation.state=absent; item=absent; currentState=absent; priorNotes=absent; codebaseSum)`
  — a hand-written case for `Recommend` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Assess/Recommend: case "needs-info with a question": expected directed, got revise (recommend answered {"next":"apply","category":"bug","state":"needs-info","reason":"No steps.","questions":"Which version shows the crash?"}; event=absent; redundancy.implemented=absent; recommendation.state=absent; item=absent; currentState)`
  — a hand-written case for `Recommend` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  CASE FAILS    Triage/Assess/Recommend: case "declined": expected cancelled, got revise (recommend declined; event=absent; redundancy.implemented=absent; recommendation.state=absent; item=absent; currentState=absent; priorNotes=absent; codebaseSummary=absent; redundancy=absent; priorRejections=absent; recommendation=absent)`
  — a hand-written case for `Recommend` did not give its expected event (the test data was incomplete or the case outdated).
- `warn  RULE  NO CASE       Triage/Assess/Recommend: assessed: no case makes its rule hold (when outputs.event == "assessed" && (!vars.redundancy.implemented || outputs.recommendation.state == "wontfix")); it reads vars.redundancy, outputs.recommendation together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes setupNeeded, not configured (the route's earlier inputs decide it))`
  — no test case made one rule of `Recommend` hold, so that rule is unproved.
- `warn  RULE  SET FAILS     Triage/Settle/GrillAnswers: answered: its when holds but its set or reason fails in 11 cases, e.g. grillAnswers answered {"answers":"x"}; grillLog="x"; roundQuestions=[]: no such overload: dyn<string> + dyn<list<map<string, list<dyn>>>>`
  — a rule of `GrillAnswers` matches generated data for which its assignment expression errors.
- `warn  RULE  GAP           Triage/Settle/CheckTransition: 6 of 108 cases match no rule with every form answered and no re-ask, e.g. confirmed=absent; directedState=absent; assessment.currentState=absent; directedCategory=""; directedReason=""; directedWontfix=""; verification=absent; established=[]; openQuestions=[]`
  — some generated inputs to `CheckTransition` match no rule.
- `warn  RULE  SET FAILS     Triage/Settle/CheckTransition: decided: its when holds but its set or reason fails in 6 cases, e.g. confirmed=absent; directedState=absent; assessment.currentState=absent; directedCategory=""; directedReason=""; directedWontfix=""; verification=absent; established=[]; openQuestions=[]: No such key: directedState`
  — a rule of `CheckTransition` matches generated data for which its assignment expression errors.
- `warn  RULE  UNREACHED     Triage/Intake/CheckSetup: rule 2 (configured) holds only where an earlier rule holds first in 7 cases`
  — a rule of `CheckSetup` never won in the generated cases.
- `warn  RULE  UNREACHED     Triage/Intake/Interpret: rule 3 (listAsked) never holds in 3065 cases`
  — a rule of `Interpret` never won in the generated cases.
- `warn  RULE  UNREACHED     Triage/Intake/Query: rule 1 (listed) never holds in 41 cases`
  — a rule of `Query` never won in the generated cases.
- `warn  RULE  UNREACHED     Triage/Assess/Recommend: rule 1 (assessed) never holds in 47 cases`
  — a rule of `Recommend` never won in the generated cases.
- `warn  RULE  AGENT EVENT   Triage/Settle/Verify: its 'event' enum lists "disproved", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: confirmed, failed, insufficient)`
  — the event names the agent of `Verify` could return did not match the names its rules accept.
- `warn  RULE  AGENT EVENT   Triage/Settle/Verify: the chart's own 'event' enum (confirmed, failed, insufficient) is replaced by the table's events (confirmed, disproved, insufficient)`
  — the event names the agent of `Verify` could return did not match the names its rules accept.
- `warn  RULE  AGENT EVENT   Triage/RecordRejectedRequest: its 'event' enum lists "rejectionRecorded", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: recorded)`
  — the event names the agent of `RecordRejectedRequest` could return did not match the names its rules accept.
- `warn  RULE  AGENT EVENT   Triage/RecordRejectedRequest: the chart's own 'event' enum (recorded) is replaced by the table's events (rejectionRecorded)`
  — the event names the agent of `RecordRejectedRequest` could return did not match the names its rules accept.
- `warn  RULE  AGENT EVENT   Triage/DraftDecisionComment: its 'event' enum lists "commentSkipped", "commentDrafted", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: written, noComment)`
  — the event names the agent of `DraftDecisionComment` could return did not match the names its rules accept.
- `warn  RULE  AGENT EVENT   Triage/DraftDecisionComment: the chart's own 'event' enum (written, noComment) is replaced by the table's events (commentSkipped, commentDrafted)`
  — the event names the agent of `DraftDecisionComment` could return did not match the names its rules accept.
- `warn  RULE  AGENT EVENT   Triage/ApplyDecision: its 'event' enum lists "decisionApplied", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: applied)`
  — the event names the agent of `ApplyDecision` could return did not match the names its rules accept.
- `warn  RULE  AGENT EVENT   Triage/ApplyDecision: the chart's own 'event' enum (applied) is replaced by the table's events (decisionApplied)`
  — the event names the agent of `ApplyDecision` could return did not match the names its rules accept.
- `warn  REACH UNREACHABLE   Triage/Intake/Interpret: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Interpret`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Assess: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Assess`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Assess/ReadItem: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `ReadItem`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/ReadCurrentRoles: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/ReadCurrentRoles`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Intake/Query: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Query`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Intake/Fallback: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Fallback`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Assess/SortState: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `SortState`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/CheckOverride: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/CheckOverride`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Intake/Pick: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Pick`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Assess/ResolveConflict: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `ResolveConflict`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Assess/MoveState: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `MoveState`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Assess/Investigate: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Investigate`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/ConfirmConflict: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/ConfirmConflict`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/AskOverrideBrief: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/AskOverrideBrief`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/AskWontfixReason: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/AskWontfixReason`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/DraftOverride: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/DraftOverride`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Assess/Recommend: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Recommend`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/ConfirmOverride: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/ConfirmOverride`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Settle`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle/Recommend: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Recommend`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/ActOnOverride: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/ActOnOverride`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle/Verify: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Verify`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle/CheckTransition: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `CheckTransition`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Override/NameOverrideExit: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Override/NameOverrideExit`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle/Report: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `Report`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/ChooseDecisionComment: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `ChooseDecisionComment`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle/ConfirmUnusual: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `ConfirmUnusual`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle/GrillRound: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `GrillRound`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/RecordRejectedRequest: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `RecordRejectedRequest`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/DraftDecisionComment: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `DraftDecisionComment`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/Settle/GrillAnswers: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `GrillAnswers`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/ApplyDecision: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `ApplyDecision`, a consequence of the same faults.
- `warn  REACH UNREACHABLE   Triage/NameAppliedOutcome: reached only through an event no input produces (CheckSetup:configured, Verify:disproved, RecordRejectedRequest:rejectionRecorded, DraftDecisionComment:commentDrafted, DraftDecisionComment:commentSkipped, ApplyDecision:decisionApplied)`
  — the simulator could not reach `NameAppliedOutcome`, a consequence of the same faults.

### Stale: an earlier default check of that earlier version

```
(no static: or paths: line)
```

- `warning A2 Triage Triage/Settle/Recommend: agent state "Recommend" declares the output "directedCategory", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `warning A2 Triage Triage/Settle/Recommend: agent state "Recommend" declares the output "directedState", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `warning A2 Triage Triage/Settle/Recommend: agent state "Recommend" declares the output "directedReason", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `warning A2 Triage Triage/Settle/Recommend: agent state "Recommend" declares the output "directedWontfix", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `warning A2 Triage Triage/Settle/Recommend: agent state "Recommend" declares the output "established", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `warning A2 Triage Triage/Settle/Recommend: agent state "Recommend" declares the output "openQuestions", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `warning A2 Triage Triage/Settle/Recommend: agent state "Recommend" declares the output "note", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`
  — an agent state declared a variable its trigger also assigns, so the agent could overwrite it.
- `warning D2 Triage Triage: "Triage" declares file comment.md in its cells, but only "DraftDecisionComment" uses it: declare it lower`
  — `comment.md` was declared higher in the chart than its only user.

### Diagnostic on a scratch copy (not part of the check logs)

I copied `out/processes`, removed `Triage/prompts/RecommendRoles.md` (byte-identical to `Recommend.md`) and ran `check.sh --static` on the copy. The library itself is unchanged. Reachability, rules and data flow could run there:

```
static: 4 error(s), 20 warning(s) (1 processes, 38/38 states reached, 13 ends witnessed; 33 table leaves, 17739 cases; 116 reads checked)
```

- `ERROR DATA  MISSING OUTPUT Triage/ConfirmConflict conflictAccepted: a required output that overrideDeclined leaves without writing (no rule of overrideDeclined sets it, no write makes it): the engine fails the visit; set it in overrideDeclined's rule or mark it "required": false`
  — declining the form in `ConfirmConflict` leaves a required output unwritten, so the visit would fail instead of ending as `overrideDeclined`.
- `ERROR DATA  MISSING OUTPUT Triage/AskOverrideBrief writeBrief: a required output that overrideDeclined leaves without writing (no rule of overrideDeclined sets it, no write makes it): the engine fails the visit; set it in overrideDeclined's rule or mark it "required": false`
  — declining the form in `AskOverrideBrief` leaves a required output unwritten, so the visit would fail instead of ending as `overrideDeclined`.
- `ERROR DATA  MISSING OUTPUT Triage/AskWontfixReason wontfixReason: a required output that overrideDeclined leaves without writing (no rule of overrideDeclined sets it, no write makes it): the engine fails the visit; set it in overrideDeclined's rule or mark it "required": false`
  — declining the form in `AskWontfixReason` leaves a required output unwritten, so the visit would fail instead of ending as `overrideDeclined`.
- `ERROR DATA  MISSING OUTPUT Triage/AskWontfixReason explanation: a required output that overrideDeclined leaves without writing (no rule of overrideDeclined sets it, no write makes it): the engine fails the visit; set it in overrideDeclined's rule or mark it "required": false`
  — declining the form in `AskWontfixReason` leaves a required output unwritten, so the visit would fail instead of ending as `overrideDeclined`.
- `warn  RULE  SET FAILS     Triage/Settle/GrillAnswers: answered: its when holds but its set or reason fails in 11 cases, e.g. grillAnswers answered {"answers":"x"}; grillLog="x"; roundQuestions=[]: no such overload: dyn<string> + dyn<list<map<string, list<dyn>>>>`
  — a rule of `GrillAnswers` matches generated data for which its assignment expression errors.
- `warn  RULE  GAP           Triage/Settle/CheckTransition: 6 of 108 cases match no rule with every form answered and no re-ask, e.g. confirmed=absent; directedState=absent; assessment.currentState=absent; directedCategory=""; directedReason=""; directedWontfix=""; verification=absent; established=[]; openQuestions=[]`
  — some generated inputs to `CheckTransition` match no rule.
- `warn  RULE  SET FAILS     Triage/Settle/CheckTransition: decided: its when holds but its set or reason fails in 6 cases, e.g. confirmed=absent; directedState=absent; assessment.currentState=absent; directedCategory=""; directedReason=""; directedWontfix=""; verification=absent; established=[]; openQuestions=[]: No such key: directedState`
  — a rule of `CheckTransition` matches generated data for which its assignment expression errors.
- `warn  DATA  READ BEFORE WRITE Triage/Pick listing: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:unclear Fallback:askAgain)`
  — `Pick` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/Report suggestion: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:itemChosen ReadItem:read SortState:standing Investigate:investigated Recommend:assessed PresentRecommendation:directed CheckTransition:unusual ConfirmUnusual:reconsidered)`
  — `Report` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/GrillRound verification: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:itemChosen ReadItem:read SortState:standing Investigate:investigated Recommend:assessed PresentRecommendation:directed CheckTransition:unusual ConfirmUnusual:reconsidered Report:grillingRequested)`
  — `GrillRound` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/GrillAnswers roundQuestions: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:itemChosen ReadItem:read SortState:standing Investigate:investigated Recommend:assessed PresentRecommendation:verificationRequested Verify:confirmed Report:grillingRequested GrillRound:asked)`
  — `GrillAnswers` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ConfirmOverride category: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted)`
  — `ConfirmOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ConfirmOverride comment: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted)`
  — `ConfirmOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ConfirmOverride record: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted)`
  — `ConfirmOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ConfirmOverride recordPath: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted)`
  — `ConfirmOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ActOnOverride category: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted ConfirmOverride:confirmed)`
  — `ActOnOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ActOnOverride comment: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted ConfirmOverride:confirmed)`
  — `ActOnOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ActOnOverride record: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted ConfirmOverride:confirmed)`
  — `ActOnOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  READ BEFORE WRITE Triage/ActOnOverride recordPath: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:overrideRequested ReadCurrentRoles:read CheckOverride:ready DraftOverride:drafted ConfirmOverride:confirmed)`
  — `ActOnOverride` reads a variable that only conditional writes set on the route shown.
- `warn  DATA  UNCHANGED OUTPUT Triage/ReadItem item: a required output Interpret may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)`
  — `ReadItem` must change a required output that an earlier state may already have written.
- `warn  DATA  UNCHANGED OUTPUT Triage/ConfirmConflict conflictAccepted: a required output ReadCurrentRoles may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)`
  — `ConfirmConflict` must change a required output that an earlier state may already have written.
- `warn  DATA  UNCHANGED OUTPUT Triage/AskOverrideBrief writeBrief: a required output ReadCurrentRoles may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)`
  — `AskOverrideBrief` must change a required output that an earlier state may already have written.
- `warn  DATA  UNCHANGED OUTPUT Triage/AskWontfixReason wontfixReason: a required output ReadCurrentRoles may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)`
  — `AskWontfixReason` must change a required output that an earlier state may already have written.
- `warn  DATA  UNCHANGED OUTPUT Triage/AskWontfixReason explanation: a required output ReadCurrentRoles may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)`
  — `AskWontfixReason` must change a required output that an earlier state may already have written.

To fix: delete `RecommendRoles.md`; for the 4 errors, set the output in each `overrideDeclined` rule or mark it `"required": false`; then run the full check with paths.

## Hierarchy

Root `Triage`, 4 rounds, 2 verify rounds. Parts:

- `Intake`: depth 1, sub-parts: none
- `Assess`: depth 1, sub-parts: none
- `Settle`: depth 1, sub-parts: none
- `Apply`: depth 1, sub-parts: none
- `Override`: depth 1, sub-parts: none

Flattened because they hid no data: `Apply`. Unrefined: none. Missing: none. Seams: none.

## Restarts

- Level 0, asked by Assess (round 1): addExit `conflictUnresolved`, because the maintainer may leave conflicting state roles unresolved, and `assessed` cannot cover that; outcome: to Revise.
- Level 0, asked by Settle (round 1): addExit `cancelled`, because the maintainer may decline to direct a state, and `decided` cannot cover that; outcome: to Revise.
- Level 0, asked by the root revision (round 2): contracts of Assess and Settle changed (exits `conflictUnresolved`, `cancelled`) because the source requires asking first and waiting for direction; outcome: both requests accepted, Assess and Settle re-refined.

## Ambiguities

- **q1**: When verification fails (the bug does not reproduce, or the PR diff does not do what it claims), where does the item go?
  Answer used: Report to the maintainer and wait for them to choose the state, with what was tried and a suggested state (practice: needs-info when the reporter could supply what is missing); never apply it without them. The text gives no route for "failed", so this is the answerer's choice.
- **q2**: What happens to a needs-info item when the reporter never replies?
  Answer used: Assumed: it stays in needs-info until the maintainer acts; no time limit, timeout or auto-close.
- **q3**: When the redundancy check finds the behaviour already implemented, must the maintainer approve before the item is closed as wontfix?
  Answer used: Yes: recommend it and wait for direction; once approved, comment where it lives, close, and write nothing to `.out-of-scope/`.

Assumptions and notes recorded by parts:

- q2 is the one answer marked as an assumption.
- `GrillRound` and `Verify` recorded the two departures below (`out/logs/residue.json`).
- The `Settle` restart request noted that declining a grilling round (stop grilling) and declining the unusual-transition confirmation (choose again) do not end the run.
- No other part notes are in the folder.

## Departures

- `Triage/GrillRound`: GLOSSARY.md and the ADRs are updated inside repoDir, outside the run's own files; no rule can check that they were updated as decisions landed, so docsUpdated is the agent's own report.
- `Triage/Verify`: No rule can check that the reproduction or the tests really ran; the rules require only what was tried and, for a confirmed claim, a code path.

One more limit I noticed reading the chart (not in the residue): "The maintainer can override at any time" is an entry only at invocation (`Override`). Mid-run, the maintainer directs any state in the `PresentRecommendation` and `Report` forms.

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  actor role_maintainer as maintainer
  Note over Triage: Intake
  Triage->>Triage_agent: Interpret (labels, listing, reply, request, tracker)
  Triage_agent-->>Triage: Interpret_rounds, askedFor, attention, attentionAsked, item, itemRef, note, problem, query, requestedState, targetState
  Triage->>Triage_agent: Query (askedFor, attentionAsked, labels, tracker)
  Triage_agent-->>Triage: Query_rounds, listing
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Note over Triage: again: Fallback —askAgain→ Pick
  Note over Triage: again: Fallback —listAsked→ Query
  Note over Triage: again: Pick —replied→ Interpret
  Note over Triage: Assess
  Triage->>Triage_agent: ReadItem (itemRef, labels, tracker)
  Triage_agent-->>Triage: ReadItem_rounds, item, priorNotes, reporterReplied, stateRoles
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: MoveState (currentState, itemRef, labels, tracker)
  Triage_agent-->>Triage: MoveState_rounds, stateLabels
  Triage->>Triage_agent: Investigate (item, itemRef, priorNotes, repoDir)
  Triage_agent-->>Triage: Investigate_rounds, codebaseSummary, priorRejections, redundancy
  Triage->>Triage_agent: Recommend (codebaseSummary, currentState, item, itemRef, labels, priorNotes, priorRejections, redundancy)
  Triage_agent-->>Triage: Recommend_rounds, assessment, recommendation
  Note over Triage: again: SortState —replied→ MoveState
  Note over Triage: again: ResolveConflict —resolved→ MoveState
  Note over Triage: again: ResolveConflict —resolvedReplied→ MoveState
  Note over Triage: again: MoveState —moved→ Investigate
  Note over Triage: Override
  Triage->>Triage_agent: ReadCurrentRoles (itemRef, labels, tracker)
  Triage_agent-->>Triage: ReadCurrentRoles_rounds, categoryRoles, conflictAccepted, explanation, stateRoles, wontfixReason, writeBrief
  Triage->>Person: ConfirmConflict: asks confirmConflict
  Person-->>Triage: answers confirmConflict
  Triage->>Person: AskOverrideBrief: asks askOverrideBrief
  Person-->>Triage: answers askOverrideBrief
  Triage->>Person: AskWontfixReason: asks askWontfixReason
  Person-->>Triage: answers askWontfixReason
  Triage->>Triage_agent: DraftOverride (categoryRoles, explanation, guides, itemRef, repoDir, targetState, tracker, wontfixReason, writeBrief)
  Triage_agent-->>Triage: DraftOverride_rounds, category, comment, finding, record, recordPath
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: ActOnOverride (category, comment, itemRef, labels, record, recordPath, repoDir, targetState, tracker)
  Triage_agent-->>Triage: ActOnOverride_rounds, appliedLabels, closed, commentUrl
  Note over Triage: again: ConfirmConflict —accepted→ CheckOverride
  Note over Triage: again: AskOverrideBrief —answered→ DraftOverride
  Note over Triage: again: AskWontfixReason —answered→ DraftOverride
  Note over Triage: again: DraftOverride —notFound→ AskWontfixReason
  Note over Triage: again: ConfirmOverride —revise→ DraftOverride
  Note over Triage: Settle
  Triage->>Person: PresentRecommendation: asks presentRecommendation
  Person-->>Triage: answers presentRecommendation
  Triage->>Triage_agent: Verify (assessment, directedCategory, itemRef, openQuestions, repoDir, tracker)
  Triage_agent-->>Triage: Verify_rounds, codePath, missingDetails, openQuestions, suggestedReason, suggestedState, suggestion, tried, verification
  Triage->>Person: Report: asks report
  Person-->>Triage: answers report
  Triage->>Person: ConfirmUnusual: asks confirmUnusual
  Person-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: GrillRound (assessment, directedCategory, directedReason, directedState, established, grillLog, itemRef, openQuestions, repoDir, tracker, verification)
  Triage_agent-->>Triage: GrillRound_rounds, docsUpdated, established, openQuestions, roundQuestions, suggestedReason, suggestedState, suggestion
  Triage->>Person: GrillAnswers: asks grillAnswers
  Person-->>Triage: answers grillAnswers
  Note over Triage: again: Verify —disproved→ Report
  Note over Triage: again: Verify —insufficient→ Report
  Note over Triage: again: Report —directed→ CheckTransition
  Note over Triage: again: ConfirmUnusual —confirmed→ CheckTransition
  Note over Triage: again: ConfirmUnusual —reconsidered→ Report
  Note over Triage: again: ConfirmUnusual —restarted→ PresentRecommendation
  Note over Triage: again: GrillRound —shaped→ Report
  Note over Triage: again: GrillAnswers —answered→ GrillRound
  Note over Triage: again: GrillAnswers —stopped→ Report
  Triage->>Triage_agent: RecordRejectedRequest (assessment, decision, guides, itemRef, repoDir)
  Triage_agent-->>Triage: RecordRejectedRequest_rounds, outOfScopeFile, outOfScopeName
  Triage->>Triage_agent: DraftDecisionComment (draft.md, assessment, commentKind, decision, guides, itemRef, repoDir)
  Triage_agent-->>Triage: draft.md, DraftDecisionComment_rounds, hasComment, livesAt
  Triage->>Triage_agent: ApplyDecision (comment.md, decision, hasComment, itemRef, labels, repoDir, tracker, wantedLabels)
  Triage_agent-->>Triage: ApplyDecision_rounds, closed, commentUrl, labelsAfter
  Note over Triage: again: RecordRejectedRequest —rejectionRecorded→ DraftDecisionComment
  Note over Triage: again: DraftDecisionComment —commentSkipped→ ComposeDecisionComment
```
