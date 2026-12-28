# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (6280 lines) into 133 files (49227 lines). 74 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: DeepCheck, FpCheck, StandardCheck, SubPhase
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (DeepCheck 88 pairs, 26 covering routes; FpCheck 40 pairs, 14 covering routes; StandardCheck 42 pairs, 16 covering routes; SubPhase 32 pairs, 14 covering routes; 26 ms)
cases: ok (81 table leaves, 31684 cases, 79 from cases.json; 4696 ms)
  paths-needed: 52 crossings, 36 covered, 16 no path checks; keep 3 of 75 paths: clarify-clarified-none-verified-asked-again, deep-check-assess-directly-assessed, real-standard-check-data-flow-traced
  NEEDED      DeepCheck: var satisfied (Open, Plan → FlowNeeded, FlowTasks, FlowGaps, ExploitTasks, ExploitGaps, ImpactTasks, ImpactGaps, PocNeeded, PocGaps): no path checks it where it is used
  NEEDED      DeepCheck: file missing.md (PocGaps → PocRetry): no path checks it where it is used
  NEEDED      DeepCheck: parameter bug of SubPhase (FlowTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
  NEEDED      DeepCheck: parameter area of SubPhase (FlowTasks → SubPhase/Area): no path checks it where it is used
  NEEDED      DeepCheck: parameter bug of SubPhase (ExploitTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
  NEEDED      DeepCheck: parameter area of SubPhase (ExploitTasks → SubPhase/Area): no path checks it where it is used
  NEEDED      DeepCheck: parameter bug of SubPhase (ImpactTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
  NEEDED      DeepCheck: parameter area of SubPhase (ImpactTasks → SubPhase/Area): no path checks it where it is used
  NEEDED      DeepCheck: parameter bug of SubPhase (PocTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
  NEEDED      DeepCheck: parameter area of SubPhase (PocTasks → SubPhase/Area): no path checks it where it is used
  NEEDED      FpCheck: var chainNote (Chains, ChainsStopped → Summarize): no path checks it where it is used
  NEEDED      FpCheck: file chains.md (Chains → Summarize, Deliver): no path checks it where it is used
  NEEDED      FpCheck: parameter folder of DeepCheck (DeepChecks → DeepCheck/FlowTasks, DeepCheck/ExploitTasks, DeepCheck/ImpactTasks, DeepCheck/PocTasks): no path checks it where it is used
  NEEDED      FpCheck: parameter priorEvidence of DeepCheck (DeepChecks → DeepCheck/Open, DeepCheck/Origin): no path checks it where it is used
  NEEDED      SubPhase: var stopped (AnalyzeFlow, VerifyExploit, AssessImpact, BuildPoc, AnalyzeFlowStopped, VerifyExploitStopped, AssessImpactStopped, BuildPocStopped → RecordStop): no path checks it where it is used
  NEEDED      SubPhase: file finding.md (AnalyzeFlow, VerifyExploit, AssessImpact, BuildPoc → Publish, RecordStop): no path checks it where it is used
  branches: 27 decision branches, 21 taken by a path
  BRANCH      DeepCheck/PocRetry:spent: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      FpCheck/HowMany:several: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      SubPhase/Area:dataFlow: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      SubPhase/Area:exploitability: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      SubPhase/Area:impact: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      SubPhase/Area:poc: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       clarify-clarified-none-verified-asked-again (noneVerified)
PASS       clarify-clarified-none-verified (noneVerified)
PASS       clarify-not-clarified-none-verified (noneVerified)
PASS       deep-check-adversarial-material-unavailable-none-verified (noneVerified)
PASS       deep-check-adversarial-revise-none-verified (noneVerified)
PASS       deep-check-adversarial-stopped-adversarial-stopped-none-verified (noneVerified)
PASS       deep-check-assess-directly-assessed (verified)
PASS       deep-check-assess-directly-material-unavailable-none-verified (noneVerified)
PASS       deep-check-assess-directly-revise-none-verified (noneVerified)
PASS       deep-check-assess-directly-stopped-assess-directly-stopped-none-verified (noneVerified)
PASS       deep-check-deep-gates-false-positive (verified)
PASS       deep-check-deep-gates-material-unavailable-none-verified (noneVerified)
PASS       deep-check-deep-gates-revise (verified)
PASS       deep-check-deep-gates-stopped-deep-gates-stopped-none-verified (noneVerified)
PASS       deep-check-devils-advocate-material-unavailable-none-verified (noneVerified)
PASS       deep-check-devils-advocate-revise (verified)
PASS       deep-check-devils-advocate-stopped-devils-advocate-stopped-none-verified (noneVerified)
PASS       deep-check-exploit-retry-exploit-again-none-verified (noneVerified)
PASS       deep-check-flow-needed-flow-known-none-verified (noneVerified)
PASS       deep-check-map-flow-revise-none-verified (noneVerified)
PASS       deep-check-map-flow-stopped-map-flow-stopped-none-verified (noneVerified)
PASS       deep-check-plan-revise-none-verified (noneVerified)
PASS       deep-check-plan-stopped-plan-stopped-none-verified (noneVerified)
PASS       deep-check-poc-needed-poc-known (verified)
PASS       deep-check-poc-retry-optional-missing (verified)
PASS       deep-check-poc-retry-poc-again (verified)
PASS       deep-check-sketch-poc-material-unavailable-none-verified (noneVerified)
PASS       deep-check-sketch-poc-revise (verified)
PASS       deep-check-sketch-poc-stopped-sketch-poc-stopped-twice-none-verified (noneVerified)
PASS       deep-check-verify-poc-material-unavailable (verified)
PASS       deep-check-verify-poc-revise (verified)
PASS       deep-check-verify-poc-stopped-verify-poc-stopped-twice-none-verified (noneVerified)
PASS       deep-check-verify-poc-stopped-verify-poc-stopped (verified)
PASS       deliver-check-failed (undelivered)
PASS       deliver-failed (undelivered)
PASS       deliver-no-file-asked-none-verified (noneVerified)
PASS       none-verified (noneVerified)
PASS       not-verified (notVerified)
PASS       standard-check-data-flow-revise-none-verified (noneVerified)
PASS       standard-check-data-flow-stopped-data-flow-stopped-elsewhere-spent (undelivered)
PASS       standard-check-data-flow-traced (verified)
PASS       standard-check-exploitability-material-unavailable-elsewhere-spent (undelivered)
PASS       standard-check-exploitability-revise (verified)
PASS       standard-check-exploitability-stopped-exploitability-stopped-elsewhere-spent (undelivered)
PASS       standard-check-impact-material-unavailable-elsewhere-spent (undelivered)
PASS       standard-check-impact-revise (verified)
PASS       standard-check-impact-stopped-impact-stopped-elsewhere-spent (undelivered)
PASS       standard-check-poc-material-unavailable-elsewhere-spent (undelivered)
PASS       standard-check-poc-revise (verified)
PASS       standard-check-poc-stopped-poc-stopped-elsewhere-spent (undelivered)
PASS       standard-check-spot-check-material-unavailable-elsewhere-spent (undelivered)
PASS       standard-check-spot-check-revise (verified)
PASS       standard-check-spot-check-stopped-spot-check-stopped-elsewhere-spent (undelivered)
PASS       standard-check-spot-check-uncertain-none-verified (noneVerified)
PASS       standard-check-standard-gates-false-positive (verified)
PASS       standard-check-standard-gates-material-unavailable-elsewhere-spent (undelivered)
PASS       standard-check-standard-gates-revise (verified)
PASS       standard-check-standard-gates-stopped-standard-gates-stopped-elsewhere-spent (undelivered)
PASS       standard-retry-again-arm-1-none-verified (noneVerified)
PASS       standard-retry-again-spent (undelivered)
PASS       sub-phase-analyze-flow-revise-none-verified (noneVerified)
PASS       sub-phase-analyze-flow-stopped-analyze-flow-stopped-none-verified (noneVerified)
PASS       sub-phase-assess-impact-revise-none-verified (noneVerified)
PASS       sub-phase-assess-impact-stopped-assess-impact-stopped-none-verified (noneVerified)
PASS       sub-phase-build-poc-not-feasible (verified)
PASS       sub-phase-build-poc-revise (verified)
PASS       sub-phase-build-poc-stopped-build-poc-stopped (verified)
PASS       sub-phase-verify-exploit-not-applicable-none-verified (noneVerified)
PASS       sub-phase-verify-exploit-revise-none-verified (noneVerified)
PASS       sub-phase-verify-exploit-stopped-verify-exploit-stopped-none-verified (noneVerified)
PASS       undelivered (undelivered)
PASS       understand-check-failed (notVerified)
PASS       understand-failed (notVerified)
PASS       understand-material-unavailable (notVerified)
  unproved  DeepCheck: 13 of 88 pair(s) no path's trace takes, each on a covering route: FlowPhase/FlowTasks:childFailed, Plan:checkFailed, ExploitPhase/ExploitTasks:childFailed, FlowPhase/MapFlow:checkFailed, ImpactTasks:childFailed, ExploitPhase/Adversarial:checkFailed, PocPhase/PocTasks:childFailed, AssessDirectly:checkFailed, PocPhase/PocRetry:spent, PocPhase/SketchPoc:checkFailed, PocPhase/VerifyPoc:checkFailed, JudgePhase/DevilsAdvocate:checkFailed …
  unproved  FpCheck: 10 of 40 pair(s) no path's trace takes, each on a covering route: StandardChecks:childFailed, DeepChecks:childFailed, SummaryPhase/HowMany:several, SummaryPhase/Chains:noChain, SummaryPhase/Chains:chainFound, SummaryPhase/Chains:materialUnavailable, SummaryPhase/Chains:revise, SummaryPhase/Chains:failed, SummaryPhase/ChainsStopped:chainsStopped, SummaryPhase/Chains:checkFailed
  unproved  StandardCheck: 6 of 42 pair(s) no path's trace takes, each on a covering route: EvidencePhase/DataFlow:checkFailed, EvidencePhase/Exploitability:checkFailed, EvidencePhase/Impact:checkFailed, EvidencePhase/Poc:checkFailed, SpotCheck:checkFailed, StandardGates:checkFailed
  unproved  SubPhase: 4 of 32 pair(s) no path's trace takes, each on a covering route: AnalyzeFlow:checkFailed, VerifyExploit:checkFailed, AssessImpact:checkFailed, BuildPoc:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   FpCheck/HowMany: no generated path sends several (a path made for it stops: HowMany sends few, not several): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: FpCheck/Chains (no generated path sends noChain, chainFound, materialUnavailable); FpCheck/ChainsStopped (no generated path sends chainsStopped)
COVER   DeepCheck/PocRetry: no generated path sends spent (a path made for it stops: DeepChecks: DeepCheck never sends PocRetry:spent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   FpCheck/Deliver: materialUnavailable → the end undelivered: sent as undelivered
EVENT   FpCheck/AnyVerdict: someVerified → the end verified: sent as verified
EVENT   FpCheck/AnyVerdict: noneJudged → the end noneVerified: sent as noneVerified
EVENT   FpCheck/UnderstandStopped: understandStopped → the end notVerified: sent as notVerified
EVENT   FpCheck/DeliverStopped: deliverStopped → the end undelivered: sent as undelivered
EVENT   StandardCheck/Publish: published → the end verified: sent as verified
EVENT   StandardCheck/HandOff: handedOff → the end escalated: sent as escalated
EVENT   StandardCheck/RecordStop: stopRecorded → the end notVerified: sent as notVerified
EVENT   DeepCheck/Publish: published → the end verified: sent as verified
EVENT   DeepCheck/RecordStop: stopRecorded → the end notVerified: sent as notVerified
EVENT   SubPhase/Publish: published → the end documented: sent as documented
EVENT   SubPhase/RecordStop: stopRecorded → the end stopped: sent as stopped
```

## Acceptance criteria nothing proves

- `FpCheck/Deliver`: The files give the same verdicts as summary.md.

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | DeepCheck | 3 | 3 | 0 |
| 1 | FpCheck | 3 | 3 | 0 |
| 1 | StandardCheck | 2 | 0 | 0 |
| 1 | SubPhase | 2 | 0 | 0 |
| 1 | contracts | 12 | 0 | 0 |
| 2 | DeepCheck | 0 | 0 | 0 |
| 2 | FpCheck | 0 | 0 | 0 |
| 2 | StandardCheck | 1 | 0 | 0 |
| 2 | SubPhase | 0 | 0 | 0 |
| 2 | contracts | 0 | 0 | 0 |

Sent to the writer:

- medium `DeepCheck/PocRetry`: Whether the mandatory phase 4.4 is missing is decided by searching gaps.md for the text "Phase 4.4:". PocGaps copies that text from failures/<bug>/4.4.md, and SubPhase's contract only promises "What stopped the sub-phase", not that wording. If the file is worded otherwise, a run takes optionalMissing and goes on to a verdict without 4.4; if the error of 4.2 or 4.3 quotes "Phase 4.4:", the bug is given up although 4.4 is there. (it says: "The verdict comes only after every phase is complete, whichever of them failed.") Suggested: Decide optionalMissing by whether "phases/" + params.bug + "/4.4.md" is in shared, not by text in gaps.md.
- medium `DeepCheck/Open`: The template reads params.claim.title, params.claim.ambiguous and params.claim.note without has(), but the contract's claim is an untyped object described without any of these fields. A caller that passes a claim as the contract describes it, without `ambiguous` or `title`, makes the very first state's template fail on a missing key, so the run reaches neither verified nor notVerified. RecordStop reads params.claim.title the same way. (it says: "The bug as documented in Step 0: claim, root cause, trigger, impact, threat model, class and context.") Suggested: Guard the three fields with has() and a fallback in Open and RecordStop, or declare them as required properties of the claim parameter.
- low `DeepCheck/Plan`: The planned check also requires plan.md with the headings Satisfied and Remaining and a returned satisfied list, but its only refusal message is about which numbers satisfied may name. The prompt tells the agent to fix only what the refusal names, so a missing heading or file is answered by changing a correct satisfied list, and three such rounds stop the bug's verification. DevilsAdvocate.challenged has the same gap: its message names only the 13 challenges, not its two required headings. Suggested: Name every checked condition in the message: plan.md with ## Satisfied and ## Remaining plus the allowed numbers, and for DevilsAdvocate its file with its two headings plus challenges 1 to 13.
- medium `FpCheck/Summarize`: The sentence naming the bugs the chain check did not cover is written only when `vars.bugs.size() > 1`. When the request names a single bug and its check stops (or it has no concrete claim), summary.md lists it as not verified but never names it as not covered by the chain check. (it says: "A bug without a verdict is listed as not verified with why, in neither count, and named as not covered by the chain check.") Suggested: Drop the `vars.bugs.size() > 1` condition, so the sentence is written whenever judged is smaller than bugs.
- medium `FpCheck/Collect`: ListVerdicts joins the verdict files with an empty separator, and Collect counts a bug as judged only when verdicts.md contains a newline directly before `BUG #<id> `. The checks' contracts promise only a verdict line, not a trailing newline. Without one, every bug after the first is missing from judged, so summary.md counts it as a true or false positive and also lists it as NOT VERIFIED, and the chain check can be skipped. (it says: "A bug without a verdict is listed as not verified with why, in neither count, and named as not covered by the chain check.") Suggested: Work out judged from whether the bug's verdict file is in the shared data and starts with `BUG #<id> `, as Summarize does, or join the lines with a newline.
- medium `FpCheck/Collect`: When a standard check escalates and its DeepCheck then fails outright (`childFailed` goes to SummaryPhase), there may be no partial/deep file, and Collect never reads escalations/<id>.md. verification.md then says only that the check stopped without recording an error, or shows the partial evidence of an earlier stopped standard attempt, and the evidence gathered up to the escalation is lost. (it says: "The evidence and verdict of every bug.") Suggested: In Collect, fall back to escalations/<id>.md after partial/deep and before partial/standard, with a line saying that the deep verification stopped.
- medium `StandardCheck/RecordStop`: RecordStop neither takes gate-review.md as input nor writes it to partial/standard/<bug>.md. When StandardGates has written gate evidence and then stops (three refused answers -> checkFailed -> StandardGatesStopped, a failure, or materialUnavailable), the gate and checklist evidence is dropped and the record does not mention it. (it says: "the failed step and the evidence so far are kept.") Suggested: Add gate-review.md as an optional input of RecordStop and append it to partial/standard/<bug>.md, marked as an unaccepted gate review whose verdict line does not count.
- medium `StandardCheck/Publish`: Publish and RecordStop both build their file from params.claim.title, but the contract's claim parameter neither requires nor names a title. If a caller passes a claim with only the documented parts, the expression has no value to read, and neither state has a route for that failure, so the run reaches neither verified nor notVerified after all the work is done. (it says: "The bug as documented in Step 0: claim, root cause, trigger, impact, threat model, class and context.") Suggested: Use the title only when present (has(params.claim.title) ? ... : "") in both states, or declare title as a required property of claim in the contract.
- medium `SubPhase/AnalyzeFlow, VerifyExploit, AssessImpact, BuildPoc (found, notApplicable, notFeasible)`: The checks only ask that finding.md has an `## Evidence` heading, not that anything stands under it; Publish, named as the proof, has `when: true` and checks nothing. A finding.md with an empty Evidence section and `## Conclusion supports` therefore goes to Publish and ends `documented`, a successful end without evidence. (it says: "The sub-phase is complete only with evidence and a conclusion, also when it speaks against the bug or does not apply.") Suggested: In each accepting event, also require non-blank text between `## Evidence` and the next heading, with a message that says so, and name those checks as the criterion's proof.
- low `SubPhase/AnalyzeFlow, AssessImpact`: The output schema and prompt offer `notApplicable` as one of the exact values of conclusion, but the only accepting event, `found`, always refuses it. An agent whose data flow or impact sub-phase does not apply loses a round when it says so, and must then call it supports or refutes, or end `stopped` after three rounds. Suggested: Remove notApplicable from the conclusion values of these two states, or accept it with a matching Conclusion as VerifyExploit does.
- high `DeepCheck, StandardCheck`: Neither contract mentions the 13-item false-positive checklist, which the source requires for every bug on both paths. A verdict reached from the six gates alone would satisfy both contracts, so a skipped checklist goes unnoticed. (it says: "Apply ALL items in this checklist to EACH potential bug during verification.") Suggested: Add to both contracts: before the verdict, every item of the false-positive-patterns checklist (1 to 13, with 1a) is applied to the bug, and the result of each is in its evidence.
- high `FpCheck`: No criterion says the requester is asked when a claim cannot be restated clearly, nor what follows if they decline. A run could guess a meaning, or drop the bug without asking, and still keep the contract. (it says: "If you cannot do this clearly, ask the user for clarification.") Suggested: Add: when a claim cannot be restated clearly the requester is asked; if they decline, a claim with a concrete reading goes deep with the readings used stated, and one with none ends without verification or verdict, saying why, while the other bugs go on.
- high `StandardCheck`: The contract does not say that a step which disproves the bug leaves the remaining steps to be done before the verdict; only DeepCheck promises this. A standard check could issue FALSE POSITIVE right after the data flow step and keep its contract. (it says: "If any phase fails verification, document the failure with evidence and continue all remaining phases. Issue the FALSE POSITIVE verdict only after all phases are complete.") Suggested: Add: unless the bug is escalated or its verification stops, the verdict comes only after data flow, exploitability, impact, PoC sketch, spot-check and gate review are all documented, also when an earlier one speaks against the bug.
- high `DeepCheck, StandardCheck`: No contract says which PoCs must exist. DeepCheck only says when PoC work starts, and StandardCheck does not mention a PoC, so a bug could get a verdict without the mandatory pseudocode PoC, and a deep one without the negative PoC or any attempt at feasible executable and unit test PoCs. (it says: "**Always create a pseudocode PoC.** Additionally, create executable and/or unit test PoCs when feasible:") Suggested: StandardCheck: a pseudocode PoC shows source, attacker control, trigger and impact. DeepCheck: there is always a pseudocode PoC with data flow and a negative PoC showing the preconditions, an executable and a unit test PoC where feasible or the reason there is none, and a check that the PoC demonstrates the vulnerability.
- high `DeepCheck`: The contract says a bug gets no verdict when a step fails, without excepting the optional PoCs 4.2 and 4.3. The owner settled that their failure is recorded and the verification continues, so a run keeping the contract would wrongly give up a bug whose executable PoC could not be made. (it says: "if 4.2 or 4.3 still fails, record it as not produced, with the error (not as "infeasible" unless that was shown), and continue because those PoCs are optional") Suggested: Add the exception: an executable or unit test PoC that still fails after its retry is recorded as not produced, with the error, and the verification goes on to its verdict; limit the no-verdict criterion to the other steps.
- high `DeepCheck`: Only the start of the PoC work is ordered. Nothing says that 1.1 comes before 1.2 to 1.4, exploitability waits for data flow, 2.4 waits for 2.1 to 2.3, impact waits for exploitability, or 4.5 waits for the other PoCs, nor that independent sub-phases run concurrently. A run that starts everything before the PoC at once keeps the contract. (it says: "**Dependency gates**: Never start a phase until all tasks it depends on are completed.") Suggested: Say that no sub-phase starts before all those the source's task list makes it depend on are complete, naming these dependencies, and that independent sub-phases of a phase run concurrently.
- medium `DeepCheck`: The retry criterion contradicts its own condition: it promises one more run before the bug is given up, but applies only when a sub-phase stops twice, by which time the retry is over. A single stop is therefore covered by no promise, and neither is letting the siblings finish and keeping their evidence. (it says: "Let the siblings finish and retry the failed sub-phase once") Suggested: Set the condition to "a sub-phase stops", and say its siblings finish and keep their evidence, it is then run once more (an impact assessment is made by the verifier itself), and nothing depending on it starts if that fails too.
- medium `StandardCheck`: The criterion on the seven questions demands that no genuine uncertainty is left, in every run. An escalated run fails it by design, while the actual rule, that unresolved uncertainty leads to escalation, is not stated. (it says: "If any question above produces genuine uncertainty you cannot resolve with the evidence at hand — escalate to deep verification.") Suggested: Say: a standard verdict is given only when all seven questions are answered without unresolved genuine uncertainty; otherwise the bug ends escalated with all evidence gathered so far.
- medium `StandardCheck, DeepCheck`: The contracts promise that evidence exists but not the proofs it must hold: class-specific checks, attacker control traced from the source, an algebraic proof for bounds issues, proof of concurrent access for races, and protections that fully prevent exploitation told apart from those that only make it harder. Superficial evidence would keep both contracts. (it says: "For integer/bounds issues, create an explicit algebraic proof using the template") Suggested: Add to both: the evidence covers the class-specific checks and the traced path with its validations, proves attacker control, gives an algebraic proof for a bounds issue and proof of concurrent access for a race, and says whether any protection prevents exploitation entirely.
- medium `StandardCheck, DeepCheck`: All six gates must pass, but neither contract says how gate 5 is judged for a bug without bounds. A real injection could be rejected because it has no algebraic proof, against what the owner settled. (it says: "It passes when the other evidence shows the vulnerable condition is possible (for an injection, for example, that attacker input reaches the sink able to change its meaning), and fails if that evidence shows validation prevents it.") Suggested: Add to both: for a bug without bounds, gate 5 passes when the other evidence shows the vulnerable condition is possible, and fails when it shows validation prevents it.
- medium `FpCheck`: No criterion or end says that a request to hunt for bugs, for a general review, or for a quick scan without verification is not taken up. The notVerified end only says nothing was verified, so a run that hunts for new bugs and gives verdicts on them ends as a success. (it says: "Finding or hunting for bugs ("find bugs", "security analysis", "audit code")") Suggested: Add: only suspected bugs the request names are verified; a request that names none, or asks for hunting, general review or a quick scan without verification, ends notVerified with stopNote saying so.
- low `FpCheck`: The chain check covers "the verified findings" without saying that this includes bugs judged FALSE POSITIVE, which are the ones the source means; it can be read as the true positives only. Its criterion also lapses when the check could not work, and nothing then says the summary must tell the requester. (it says: "findings that individually failed gate review may combine to form a viable attack") Suggested: Say the check covers every bug with a verdict, FALSE POSITIVES included, after all bugs are processed, and that summary.md gives any viable chain beside the verdicts, or says that the check could not be made.
- low `StandardCheck/RecordStop`: The new gate review section always says "It did not pass its check". When StandardGates has written gate-review.md and then sends materialUnavailable (or fails before answering), RecordStop is reached without that review ever being refused by a check. partial/standard/<bug>.md then gives a wrong reason beside the correct one in stopped; the verdict is still rightly marked as not counting. Suggested: Word the note so it is true on every route, for example: "The gate review was not completed or not accepted: any verdict in it does not count."

What the last round sent back was then checked by code only.

Open, each worth an issue:

- high `DeepCheck/MapFlow`: Phase 1.1 is a data flow sub-phase, but when it stops it is never run once more. Its materialUnavailable leaves FlowPhase straight for RecordStop, and checkFailed or failed goes through MapFlowStopped to RecordStop. Phases 1.2 to 1.4, 4.1 and 4.5 all get a retry, so one transient failure of the trace gives the whole bug up as not verified. (it says: "A stopped data flow, exploitability or PoC sub-phase is run once more before the bug is given up; a stopped impact assessment is made by the verifier itself.") Suggested: Add a one-time retry decision after MapFlow's materialUnavailable and after MapFlowStopped, as SketchRetry does for SketchPoc, and leave the phase only when that retry is spent.
- high `DeepCheck/Adversarial`: Phase 2.4 is an exploitability sub-phase, but when it stops it is never run once more. Its materialUnavailable leaves ExploitPhase for RecordStop, and checkFailed or failed goes through AdversarialStopped to RecordStop. The bug ends notVerified after a single stop, although phases 1 and 2.1 to 2.3 are already documented. (it says: "A stopped data flow, exploitability or PoC sub-phase is run once more before the bug is given up; a stopped impact assessment is made by the verifier itself.") Suggested: Add a one-time retry decision after Adversarial's materialUnavailable and after AdversarialStopped, as VerifyRetry does for VerifyPoc, and leave the phase only when that retry is spent.
- medium `DeepCheck/PocRetry`: When 4.2 or 4.3 stops twice, optionalMissing goes on to PocEvidence, VerifyPoc and the gates, and the run ends verified with that sub-phase only noted as "Not produced". SubPhase documents an infeasible PoC as complete, so a stop here means a failed step or inaccessible material, for which the contract promises no verdict. The contract names no exception for optional PoCs, so whoever starts the process gets a verdict with an incomplete phase and is not told by the contract that this can happen. (it says: "A bug whose verification stops gets no verdict; the failed step and the evidence so far are kept.") Suggested: Either end as notVerified when 4.2 or 4.3 is still stopped after the retry, or state in the contract that a stopped optional PoC (4.2, 4.3) is recorded as not produced and does not prevent a verdict.
- medium `FpCheck/Deliver`: The `delivered` event only checks that the reported paths are non-empty, relative strings without `..`; nothing checks that a file exists at any of them or that every file asked for is listed. If the agent reports a path it did not write, or leaves out one of two requested files, the run still ends `verified`. (it says: "The files the request asks for are written in the folder.") Suggested: After Deliver, have a separate check read the listed paths in the folder against the request, and send Deliver back when one is missing.
- medium `FpCheck/Deliver`: Deliver runs before AnyVerdict, and both its `undelivered` event and DeliverStopped leave the process directly. When no bug got a verdict and the files cannot be written, the run ends `undelivered`, which says the verdicts are made, although judged is empty and `noneVerified` is the true end. (it says: "The verdicts are made, but the files the request asks for could not be written.") Suggested: On the undelivered routes, test judged first and end `noneVerified` when it is empty, keeping stopNote.
- low `FpCheck/Clarify`: Clarify leaves only when the requester answers or declines; it has no time limit or other event. If the requester does not react, the run waits forever, and the other, clear bugs are never verified. The contract does not say that the process may wait on the requester. Suggested: Give the question a time limit that takes the `notClarified` route, so that Understand goes on with an ambiguous reading or noClaim.

## Findings

- untested `cover:FpCheck/HowMany`: no generated path sends several (a path made for it stops: HowMany sends few, not several): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: FpCheck/Chains (no generated path sends noChain, chainFound, materialUnavailable); FpCheck/ChainsStopped (no generated path sends chainsStopped)
- untested `cover:DeepCheck/PocRetry`: no generated path sends spent (a path made for it stops: DeepChecks: DeepCheck never sends PocRetry:spent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:DeepCheck`: var satisfied (Open, Plan → FlowNeeded, FlowTasks, FlowGaps, ExploitTasks, ExploitGaps, ImpactTasks, ImpactGaps, PocNeeded, PocGaps): no path checks it where it is used
- unchecked `needed:DeepCheck`: file missing.md (PocGaps → PocRetry): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter bug of SubPhase (FlowTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter area of SubPhase (FlowTasks → SubPhase/Area): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter bug of SubPhase (ExploitTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter area of SubPhase (ExploitTasks → SubPhase/Area): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter bug of SubPhase (ImpactTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter area of SubPhase (ImpactTasks → SubPhase/Area): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter bug of SubPhase (PocTasks → SubPhase/Publish, SubPhase/RecordStop): no path checks it where it is used
- unchecked `needed:DeepCheck`: parameter area of SubPhase (PocTasks → SubPhase/Area): no path checks it where it is used
- unchecked `needed:FpCheck`: var chainNote (Chains, ChainsStopped → Summarize): no path checks it where it is used
- unchecked `needed:FpCheck`: file chains.md (Chains → Summarize, Deliver): no path checks it where it is used
- unchecked `needed:FpCheck`: parameter folder of DeepCheck (DeepChecks → DeepCheck/FlowTasks, DeepCheck/ExploitTasks, DeepCheck/ImpactTasks, DeepCheck/PocTasks): no path checks it where it is used
- unchecked `needed:FpCheck`: parameter priorEvidence of DeepCheck (DeepChecks → DeepCheck/Open, DeepCheck/Origin): no path checks it where it is used
- unchecked `needed:SubPhase`: var stopped (AnalyzeFlow, VerifyExploit, AssessImpact, BuildPoc, AnalyzeFlowStopped, VerifyExploitStopped, AssessImpactStopped, BuildPocStopped → RecordStop): no path checks it where it is used
- unchecked `needed:SubPhase`: file finding.md (AnalyzeFlow, VerifyExploit, AssessImpact, BuildPoc → Publish, RecordStop): no path checks it where it is used
- owner `cycle-unbounded:DeepCheck.loops`: SketchPoc → SketchRetry can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:DeepCheck.loops`: VerifyPoc → VerifyRetry can repeat with no person in it and no bound: how many times, and what then?

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `not-verified` | `notVerified` | the shortest route to the end `notVerified` |
| `undelivered` | `undelivered` | the shortest route to the end `undelivered` |
| `none-verified` | `noneVerified` | the shortest route to the end `noneVerified` |
| `understand-material-unavailable` | `notVerified` | `Understand` sends `materialUnavailable` |
| `understand-check-failed` | `notVerified` | `Understand` sends `checkFailed` |
| `understand-failed` | `notVerified` | `Understand` sends `failed` |
| `deliver-check-failed` | `undelivered` | `Deliver` sends `checkFailed` |
| `deliver-failed` | `undelivered` | `Deliver` sends `failed` |
| `standard-check-data-flow-traced` | `verified` | one StandardCheck: `DataFlow` sends `traced`, on the route of `verified` |
| `standard-check-standard-gates-false-positive` | `verified` | one StandardCheck: `StandardGates` sends `falsePositive`, on the route of `verified` |
| `standard-check-exploitability-revise` | `verified` | one StandardCheck: the check sends `Exploitability`'s malformed answer back once, on the route of `verified` |
| `standard-check-impact-revise` | `verified` | one StandardCheck: the check sends `Impact`'s malformed answer back once, on the route of `verified` |
| `standard-check-poc-revise` | `verified` | one StandardCheck: the check sends `Poc`'s malformed answer back once, on the route of `verified` |
| `standard-check-spot-check-revise` | `verified` | one StandardCheck: the check sends `SpotCheck`'s malformed answer back once, on the route of `verified` |
| `standard-check-standard-gates-revise` | `verified` | one StandardCheck: the check sends `StandardGates`'s malformed answer back once, on the route of `verified` |
| `deep-check-assess-directly-assessed` | `verified` | one DeepCheck: `AssessDirectly` sends `assessed`, on the route of `verified` |
| `deep-check-poc-needed-poc-known` | `verified` | one DeepCheck: `PocNeeded` sends `pocKnown`, on the route of `verified` |
| `deep-check-poc-retry-poc-again` | `verified` | one DeepCheck: `PocRetry` sends `pocAgain`, on the route of `verified` |
| `deep-check-poc-retry-optional-missing` | `verified` | one DeepCheck: `PocRetry` sends `optionalMissing`, on the route of `verified` |
| `deep-check-verify-poc-material-unavailable` | `verified` | one DeepCheck: `VerifyPoc` sends `materialUnavailable`, on the route of `verified` |
| `deep-check-deep-gates-false-positive` | `verified` | one DeepCheck: `DeepGates` sends `falsePositive`, on the route of `verified` |
| `deep-check-verify-poc-stopped-verify-poc-stopped` | `verified` | one DeepCheck: `VerifyPocStopped` sends `verifyPocStopped`, on the route of `verified` |
| `deep-check-sketch-poc-revise` | `verified` | one DeepCheck: the check sends `SketchPoc`'s malformed answer back once, on the route of `verified` |
| `deep-check-verify-poc-revise` | `verified` | one DeepCheck: the check sends `VerifyPoc`'s malformed answer back once, on the route of `verified` |
| `deep-check-devils-advocate-revise` | `verified` | one DeepCheck: the check sends `DevilsAdvocate`'s malformed answer back once, on the route of `verified` |
| `deep-check-deep-gates-revise` | `verified` | one DeepCheck: the check sends `DeepGates`'s malformed answer back once, on the route of `verified` |
| `sub-phase-build-poc-not-feasible` | `verified` | one SubPhase: `BuildPoc` sends `notFeasible`, on the route of `verified` |
| `sub-phase-build-poc-stopped-build-poc-stopped` | `verified` | one SubPhase: `BuildPocStopped` sends `buildPocStopped`, on the route of `verified` |
| `sub-phase-build-poc-revise` | `verified` | one SubPhase: the check sends `BuildPoc`'s malformed answer back once, on the route of `verified` |
| `clarify-clarified-none-verified` | `noneVerified` | `Clarify` sends `clarified` back to `Understand` twice, the second round with the same answers; there `AnyVerdict` sends `noneVerified` |
| `clarify-not-clarified-none-verified` | `noneVerified` | `Clarify` sends `notClarified` back to `Understand` twice, the second round with the same answers; there `AnyVerdict` sends `noneVerified` |
| `standard-retry-again-spent` | `undelivered` | `StandardRetry` sends `again` back to `StandardChecks` twice, the second round with the same answers; there `StandardRetry` sends `spent` |
| `deliver-no-file-asked-none-verified` | `noneVerified` | `Deliver` sends `noFileAsked`; there `AnyVerdict` sends `noneVerified` |
| `standard-retry-again-arm-1-none-verified` | `noneVerified` | `StandardRetry` sends `again` by the arm 1 of its condition: `!has(vars.standardRetried)`; there `AnyVerdict` sends `noneVerified` |
| `standard-check-exploitability-material-unavailable-elsewhere-spent` | `undelivered` | one StandardCheck: `Exploitability` sends `materialUnavailable`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-impact-material-unavailable-elsewhere-spent` | `undelivered` | one StandardCheck: `Impact` sends `materialUnavailable`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-poc-material-unavailable-elsewhere-spent` | `undelivered` | one StandardCheck: `Poc` sends `materialUnavailable`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-spot-check-uncertain-none-verified` | `noneVerified` | one StandardCheck: `SpotCheck` sends `uncertain`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `standard-check-spot-check-material-unavailable-elsewhere-spent` | `undelivered` | one StandardCheck: `SpotCheck` sends `materialUnavailable`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-standard-gates-material-unavailable-elsewhere-spent` | `undelivered` | one StandardCheck: `StandardGates` sends `materialUnavailable`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-data-flow-stopped-data-flow-stopped-elsewhere-spent` | `undelivered` | one StandardCheck: `DataFlowStopped` sends `dataFlowStopped`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-exploitability-stopped-exploitability-stopped-elsewhere-spent` | `undelivered` | one StandardCheck: `ExploitabilityStopped` sends `exploitabilityStopped`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-impact-stopped-impact-stopped-elsewhere-spent` | `undelivered` | one StandardCheck: `ImpactStopped` sends `impactStopped`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-poc-stopped-poc-stopped-elsewhere-spent` | `undelivered` | one StandardCheck: `PocStopped` sends `pocStopped`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-spot-check-stopped-spot-check-stopped-elsewhere-spent` | `undelivered` | one StandardCheck: `SpotCheckStopped` sends `spotCheckStopped`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-standard-gates-stopped-standard-gates-stopped-elsewhere-spent` | `undelivered` | one StandardCheck: `StandardGatesStopped` sends `standardGatesStopped`, on the route of `standard-retry-again`; there `StandardRetry` sends `spent` |
| `standard-check-data-flow-revise-none-verified` | `noneVerified` | one StandardCheck: the check sends `DataFlow`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-sketch-poc-stopped-sketch-poc-stopped-twice-none-verified` | `noneVerified` | one DeepCheck: `SketchPocStopped` sends `sketchPocStopped` back to `SketchRetry` twice, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-verify-poc-stopped-verify-poc-stopped-twice-none-verified` | `noneVerified` | one DeepCheck: `VerifyPocStopped` sends `verifyPocStopped` back to `VerifyRetry` twice, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-flow-needed-flow-known-none-verified` | `noneVerified` | one DeepCheck: `FlowNeeded` sends `flowKnown`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-exploit-retry-exploit-again-none-verified` | `noneVerified` | one DeepCheck: `ExploitRetry` sends `exploitAgain`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-adversarial-material-unavailable-none-verified` | `noneVerified` | one DeepCheck: `Adversarial` sends `materialUnavailable`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-assess-directly-material-unavailable-none-verified` | `noneVerified` | one DeepCheck: `AssessDirectly` sends `materialUnavailable`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-sketch-poc-material-unavailable-none-verified` | `noneVerified` | one DeepCheck: `SketchPoc` sends `materialUnavailable`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-devils-advocate-material-unavailable-none-verified` | `noneVerified` | one DeepCheck: `DevilsAdvocate` sends `materialUnavailable`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-deep-gates-material-unavailable-none-verified` | `noneVerified` | one DeepCheck: `DeepGates` sends `materialUnavailable`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-plan-stopped-plan-stopped-none-verified` | `noneVerified` | one DeepCheck: `PlanStopped` sends `planStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-map-flow-stopped-map-flow-stopped-none-verified` | `noneVerified` | one DeepCheck: `MapFlowStopped` sends `mapFlowStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-adversarial-stopped-adversarial-stopped-none-verified` | `noneVerified` | one DeepCheck: `AdversarialStopped` sends `adversarialStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-assess-directly-stopped-assess-directly-stopped-none-verified` | `noneVerified` | one DeepCheck: `AssessDirectlyStopped` sends `assessDirectlyStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-devils-advocate-stopped-devils-advocate-stopped-none-verified` | `noneVerified` | one DeepCheck: `DevilsAdvocateStopped` sends `devilsAdvocateStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-deep-gates-stopped-deep-gates-stopped-none-verified` | `noneVerified` | one DeepCheck: `DeepGatesStopped` sends `deepGatesStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-plan-revise-none-verified` | `noneVerified` | one DeepCheck: the check sends `Plan`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-map-flow-revise-none-verified` | `noneVerified` | one DeepCheck: the check sends `MapFlow`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-adversarial-revise-none-verified` | `noneVerified` | one DeepCheck: the check sends `Adversarial`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `deep-check-assess-directly-revise-none-verified` | `noneVerified` | one DeepCheck: the check sends `AssessDirectly`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `sub-phase-verify-exploit-not-applicable-none-verified` | `noneVerified` | one SubPhase: `VerifyExploit` sends `notApplicable`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `sub-phase-analyze-flow-stopped-analyze-flow-stopped-none-verified` | `noneVerified` | one SubPhase: `AnalyzeFlowStopped` sends `analyzeFlowStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `sub-phase-verify-exploit-stopped-verify-exploit-stopped-none-verified` | `noneVerified` | one SubPhase: `VerifyExploitStopped` sends `verifyExploitStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `sub-phase-assess-impact-stopped-assess-impact-stopped-none-verified` | `noneVerified` | one SubPhase: `AssessImpactStopped` sends `assessImpactStopped`, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `sub-phase-analyze-flow-revise-none-verified` | `noneVerified` | one SubPhase: the check sends `AnalyzeFlow`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `sub-phase-verify-exploit-revise-none-verified` | `noneVerified` | one SubPhase: the check sends `VerifyExploit`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `sub-phase-assess-impact-revise-none-verified` | `noneVerified` | one SubPhase: the check sends `AssessImpact`'s malformed answer back once, on the route of `verified`; there `AnyVerdict` sends `noneVerified` |
| `clarify-clarified-none-verified-asked-again` | `noneVerified` | `Clarify` sends `clarified` back to `Understand` twice, the second round with the same answers; there `AnyVerdict` sends `noneVerified`; asked again first (a needed answer left blank): `Clarify` (speculative) |

Notes:
- no writer of judged before it is read
- no writer of standardRetried before it is read
- path clarify-clarified-once dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path clarify-not-clarified-once dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path standard-retry-again-once dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path standard-retry-spent dropped: not realizable by the generated data (StandardRetry sends again, not spent)
- path chains-stopped dropped: not realizable by the generated data (HowMany sends few, not several)
- path understand-revised dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path chains-revised dropped: not realizable by the generated data (HowMany sends few, not several)
- path chains-chain-found dropped: not realizable by the generated data (HowMany sends few, not several)
- path chains-material-unavailable dropped: not realizable by the generated data (HowMany sends few, not several)
- path chains-failed dropped: not realizable by the generated data (HowMany sends few, not several)
- path standard-check-data-flow-material-unavailable dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends DataFlow:materialUnavailable)
- path standard-check-data-flow-material-unavailable-elsewhere dropped: not realizable by the generated data (StandardRetry sends spent, not again)
- path standard-check-exploitability-material-unavailable dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends Exploitability:materialUnavailable)
- path standard-check-impact-material-unavailable dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends Impact:materialUnavailable)
- path standard-check-poc-material-unavailable dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends Poc:materialUnavailable)
- path standard-check-spot-check-uncertain-elsewhere dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends SpotCheck:uncertain)
- path standard-check-spot-check-material-unavailable dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends SpotCheck:materialUnavailable)
- path standard-check-standard-gates-material-unavailable dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends StandardGates:materialUnavailable)
- path standard-check-data-flow-stopped-data-flow-stopped dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends DataFlowStopped:dataFlowStopped)
- path standard-check-exploitability-stopped-exploitability-stopped dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends ExploitabilityStopped:exploitabilityStopped)
- path standard-check-impact-stopped-impact-stopped dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends ImpactStopped:impactStopped)
- path standard-check-poc-stopped-poc-stopped dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends PocStopped:pocStopped)
- path standard-check-spot-check-stopped-spot-check-stopped dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends SpotCheckStopped:spotCheckStopped)
- path standard-check-standard-gates-stopped-standard-gates-stopped dropped: not realizable by the generated data (StandardChecks: StandardCheck never sends StandardGatesStopped:standardGatesStopped)
- path standard-check-data-flow-revise-elsewhere dropped: not realizable by the generated data (StandardRetry sends spent, not again)
- path deep-check-flow-retry-flow-again-twice dropped: not realizable by the generated data (DeepChecks: DeepCheck never sends FlowRetry:flowAgain)
- path deep-check-exploit-retry-exploit-again-twice dropped: not realizable by the generated data (DeepChecks: DeepCheck never sends ExploitRetry:exploitAgain)
- path deep-check-sketch-retry-sketch-again-twice dropped: not realizable by the generated data (DeepChecks: DeepCheck never sends SketchRetry:sketchAgain)
- path deep-check-poc-retry-poc-again-twice dropped: not realizable by the generated data (DeepChecks: DeepCheck never sends PocRetry:pocAgain)
- path deep-check-verify-retry-verify-again-twice dropped: not realizable by the generated data (DeepChecks: DeepCheck never sends VerifyRetry:verifyAgain)
- path deep-check-map-flow-mapped dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-flow-retry-flow-again dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-flow-retry-spent dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-exploit-retry-spent dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-adversarial-surface-assessed dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-sketch-retry-sketch-again dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-sketch-retry-spent dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-poc-retry-spent dropped: not realizable by the generated data (DeepChecks: DeepCheck never sends PocRetry:spent)
- path deep-check-verify-retry-spent dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path deep-check-sketch-poc-stopped-sketch-poc-stopped dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path sub-phase-analyze-flow-material-unavailable dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path sub-phase-verify-exploit-material-unavailable dropped: not realizable by the generated data (AnyVerdict sends noneVerified, not verified)
- path standard-retry-again-none dropped: not realizable by the generated data (StandardRetry sends spent, not again)
- path standard-retry-again-once-none dropped: not realizable by the generated data (StandardChecks sends standardStopped, not standardDone)
- path standard-retry-spent-none dropped: not realizable by the generated data (StandardRetry sends again, not spent)
- path standard-retry-again-arm-1-none dropped: not realizable by the generated data (StandardChecks sends standardStopped, not standardDone)
- path standard-retry-again-arm-2-none dropped: not realizable by the generated data (StandardChecks sends standardStopped, not standardDone)
- path standard-retry-spent-exploitability dropped: not realizable by the generated data (StandardRetry sends again, not spent)
- path standard-retry-again-none-exploitability dropped: not realizable by the generated data (StandardRetry sends spent, not again)
- path standard-retry-spent-none-exploitability dropped: not realizable by the generated data (StandardRetry sends again, not spent)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `collapsedClaim` | Does a claim that makes no coherent sense once restated in Step 0 still go through a full verification? | Ask the requester to clarify first; if the claim can be restated but plainly does not hold up, it is still verified like the others and gets its FALSE POSITIVE only after all phases and gates. | question | FpCheck/Understand brief (unclear, then routed like the others) |
| `agent-failure:StandardCheck.steps[DataFlow,Exploitability,Impact,Poc,SpotCheck,GateReview].next.failed` | when an agent step of StandardCheck fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? DataFlow (after acting on material); Exploitability (after acting on material); Impact (after acting on material); Poc (after acting on material); SpotCheck (after acting on material); GateReview (after acting on material) | For all six, that bug gets no verdict and is reported as not verified, with the failed step and the evidence gathered so far; other bugs carry on, and the run ends failed only if no bug could be verified. | agent-failure | StandardCheck stops and RecordStop, end notVerified; FpCheck/StandardChecks join; FpCheck/Summarize; FpCheck/AnyVerdict |
| `noClarification` | What happens when the requester declines to clarify a claim? | If the claim has at least one concrete reading, verify it as ambiguous on the deep path and state the readings used; if no concrete claim can be stated, end that bug without verification or verdict, saying why, and continue with the others. | question | FpCheck/Clarify.notClarified back to Understand; bugs noClaim, note and route none; FpCheck/Summarize |
| `system-failure:roles.material` | what does the process do when material refuses or is down? 5 steps reach it with one outcome and no failure route: StandardCheck/Exploitability, StandardCheck/Impact, StandardCheck/Poc, SubPhase/AnalyzeFlow, SubPhase/AssessImpact | A refusal or outage is never evidence for FALSE POSITIVE, so the affected bug gets no verdict and is reported as not verified, saying what could not be accessed and keeping prior evidence; other bugs carry on where they can. | system-failure | roles.material.failure; materialUnavailable of every step reaching it |
| `chainVerdict` | Does a viable exploit chain change the FALSE POSITIVE verdicts of the bugs in it? | No, report the viable chain beside the verdicts and leave the individual verdicts unchanged. | question | FpCheck/Chains brief; FpCheck/Summarize |
| `agent-failure:SubPhase.steps[AnalyzeFlow,VerifyExploit,AssessImpact,BuildPoc].next.failed` | when an agent step of SubPhase fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? AnalyzeFlow (after acting on material); VerifyExploit (after acting on material); AssessImpact (after acting on material); BuildPoc (after acting on material) | For all four, do the same: no verdict for that bug, keep its completed evidence and any PoC files, start no phase that depends on the failed one, and report the bug as not verified while other bugs carry on. | agent-failure | SubPhase stops and RecordStop, end stopped; DeepCheck spawns missing, stops and RecordStop |
| `mathGate` | How is gate 5 (Math Bounds) judged for a bug without bounds, such as an injection? | It passes when the other evidence shows the vulnerable condition is possible (for an injection, for example, that attacker input reaches the sink able to change its meaning), and fails if that evidence shows validation prevents it. | question | StandardCheck/StandardGates and DeepCheck/DeepGates briefs |
| `child-failure:FpCheck/DeepChecks.next.childFailed` | when one DeepCheck child fails, what happens to the others and to FpCheck? Today the whole run fails | The other DeepCheck children run to completion and FpCheck still gives the final summary, listing the failed bug as not verified (in neither the TRUE nor FALSE POSITIVE count) and noting that the exploit-chain check did not cover it. | child-failure | DeepCheck routes every stop to notVerified, which FpCheck/DeepChecks joins; FpCheck/Collect and Summarize |
| `child-failure:FpCheck/StandardChecks.next.childFailed` | when one StandardCheck child fails, what happens to the others and to FpCheck? Today the whole run fails | Don't fail the run: let the other bugs' checks finish, retry the failed one once, and if it still fails, report that bug as NOT VERIFIED (with the error and any evidence gathered), with neither a TRUE nor FALSE POSITIVE verdict, listed and counted separately in the Final Summary and left for any later exploit-chain check to treat as unverified. | child-failure | FpCheck/StandardChecks (missing, childFailed, skipIf) and StandardRetry; Summarize |
| `child-failure:DeepCheck/FlowTasks.next.childFailed` | when one SubPhase child fails, what happens to the others and to DeepCheck? Today the whole run fails | Let the sibling sub-phases finish and keep their evidence, then retry the failed one once; if it still fails, start no phase that depends on it and have DeepCheck return this bug as NOT VERIFIED (naming the missing phase and error, with no verdict, since a crashed agent is not evidence against the bug), while other bugs carry on. | child-failure | DeepCheck/FlowTasks, FlowGaps, FlowRetry, RecordStop |
| `child-failure:DeepCheck/ExploitTasks.next.childFailed` | when one SubPhase child fails, what happens to the others and to DeepCheck? Today the whole run fails | Let the siblings finish and retry the failed sub-phase once; if it still fails, do not start anything that depends on it (including 2.4 and Phase 3) and return this bug as NOT VERIFIED with the evidence so far and the missing phase, while other bugs carry on. A sub-phase that completes and disproves the claim is not a child failure: record it and continue all remaining phases. | child-failure | DeepCheck/ExploitTasks, ExploitGaps, ExploitRetry, RecordStop; SubPhase conclusion refutes goes on |
| `child-failure:DeepCheck/ImpactTasks.next.childFailed` | when one SubPhase child fails, what happens to the others and to DeepCheck? Today the whole run fails | Let the sibling finish, then have DeepCheck do the failed assessment itself (the text says Phase 3 is handled directly, not delegated); only if that also cannot be completed, return this bug as NOT VERIFIED with the evidence so far and no verdict, while other bugs carry on. | child-failure | DeepCheck/ImpactTasks, ImpactGaps, AssessDirectly, ImpactEvidence, RecordStop |
| `child-failure:DeepCheck/PocTasks.next.childFailed` | when one SubPhase child fails, what happens to the others and to DeepCheck? Today the whole run fails | Let the siblings finish and retry the failed sub-phase once; if 4.2 or 4.3 still fails, record it as not produced, with the error (not as "infeasible" unless that was shown), and continue because those PoCs are optional, but if 4.1, 4.4 or 4.5 still fails, start nothing that depends on it and return this bug as NOT VERIFIED while other bugs carry on. | child-failure | DeepCheck/PocTasks, PocGaps, PocRetry, PocEvidence, SketchRetry, VerifyRetry, RecordStop |

## Outside systems and their fakes

- material: The folder holding the code the request names and the skill's reference files. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `folder`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A standard pass can satisfy only phases 1.1 to 1.3, 2.1 to 2.3, 3.1, 3.2 and 4.1: The standard checklist has no step for the others, and its devil's advocate asks 7 of the 13 questions. (source: "Identify which phases below are already satisfied by existing evidence")
- Uncertainty left after the deep devil's advocate review goes to the gates, where a gate without clear evidence fails: The source names no step after deep verification. (source: "Cannot demonstrate attacker control or reachability")
- Bugs on the same path are verified at the same time: The source orders standard before deep, not the bugs within a path. (source: "Process all standard-routed bugs first, then deep-routed bugs")
- The chain check runs only with more than one bug that has a verdict: The source asks for it under batch triage. (source: "When verifying multiple bugs at once")

## Out of scope

- Creating and updating tasks with the task tools: The engine tracks each phase as a state and holds the dependencies. (source: "Track each phase as a task with explicit dependencies")
- The skill's allowed-tools and plugin set-up: It belongs to the source's own runtime; each agent step names its tools. (source: "allowed-tools: Read Grep Glob LSP Bash Task Write Edit AskUserQuestion TaskCreate TaskUpdate TaskList TaskGet")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `FpCheck/Understand` | verifier | normal | medium | `understood`, `unclear`, `notAVerification`, `materialUnavailable` |
| `FpCheck/Chains` | verifier | big | high | `noChain`, `chainFound`, `materialUnavailable` |
| `FpCheck/Deliver` | verifier | normal | medium | `delivered`, `noFileAsked`, `materialUnavailable` |
| `StandardCheck/DataFlow` | verifier | big | high | `traced`, `tooComplex`, `materialUnavailable` |
| `StandardCheck/Exploitability` | verifier | big | high | `examined`, `materialUnavailable` |
| `StandardCheck/Impact` | verifier | normal | medium | `assessed`, `materialUnavailable` |
| `StandardCheck/Poc` | verifier | normal | medium | `sketched`, `materialUnavailable` |
| `StandardCheck/SpotCheck` | verifier | big | high | `settled`, `uncertain`, `materialUnavailable` |
| `StandardCheck/StandardGates` | verifier | big | high | `truePositive`, `falsePositive`, `materialUnavailable` |
| `DeepCheck/Plan` | verifier | normal | medium | `planned` |
| `DeepCheck/MapFlow` | data-flow-analyzer | big | high | `mapped`, `materialUnavailable` |
| `DeepCheck/Adversarial` | exploitability-verifier | big | high | `surfaceAssessed`, `materialUnavailable` |
| `DeepCheck/AssessDirectly` | verifier | normal | medium | `assessed`, `materialUnavailable` |
| `DeepCheck/SketchPoc` | poc-builder | big | high | `pocSketched`, `materialUnavailable` |
| `DeepCheck/VerifyPoc` | poc-builder | big | high | `pocChecked`, `materialUnavailable` |
| `DeepCheck/DevilsAdvocate` | verifier | big | high | `challenged`, `materialUnavailable` |
| `DeepCheck/DeepGates` | verifier | big | high | `truePositive`, `falsePositive`, `materialUnavailable` |
| `SubPhase/AnalyzeFlow` | data-flow-analyzer | big | high | `found`, `materialUnavailable` |
| `SubPhase/VerifyExploit` | exploitability-verifier | big | high | `found`, `notApplicable`, `materialUnavailable` |
| `SubPhase/AssessImpact` | verifier | normal | medium | `found`, `materialUnavailable` |
| `SubPhase/BuildPoc` | poc-builder | big | high | `found`, `notFeasible`, `materialUnavailable` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 6280 lines of JSON; 4 process(es), 81 leaves (21 agent), 92 states with composites;
- library: 133 generated files, 49227 lines; 74 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% FpCheck
sequenceDiagram
  participant FpCheck as FpCheck
  participant FpCheck_agent as FpCheck agent
  actor role_requester as requester
  participant Shared as Run's shared data
  participant StandardCheck as StandardCheck
  participant StandardCheck_agent as StandardCheck agent
  participant DeepCheck as DeepCheck
  participant DeepCheck_agent as DeepCheck agent
  participant SubPhase as SubPhase
  participant SubPhase_agent as SubPhase agent
  Note over FpCheck: ClaimPhase
  FpCheck->>FpCheck_agent: Understand (clarification, folder, request, sentUnderstand)
  FpCheck_agent-->>FpCheck: Understand_rounds, bugs, question, sentUnderstand, stopNote
  FpCheck->>role_requester: Clarify: asks clarify
  role_requester-->>FpCheck: answers clarify
  Note over FpCheck: again: Understand —materialUnavailable→ EndNotVerified
  Note over FpCheck: again: Understand —failed→ UnderstandStopped
  Note over FpCheck: again: Clarify —clarified→ Understand
  Note over FpCheck: again: Clarify —notClarified→ Understand
  Shared-->>FpCheck: StandardChecks reads escalations/*.md
  Shared-->>FpCheck: StandardChecks reads verdicts/standard/*.md
  loop each item of vars.bugs
    FpCheck->>+StandardCheck: StandardChecks spawns StandardCheck (bug, claim, folder)
      Note over StandardCheck: EvidencePhase
      StandardCheck->>StandardCheck_agent: DataFlow (data-flow.md, bug, claim, deepBoundaries, folder)
      StandardCheck_agent-->>StandardCheck: data-flow.md, DataFlow_rounds, ambiguousChain, asyncFlow, stopped, trustBoundaries, unavailable
      StandardCheck->>StandardCheck_agent: Exploitability (data-flow.md, exploitability.md, bug, claim, folder)
      StandardCheck_agent-->>StandardCheck: exploitability.md, Exploitability_rounds, stopped, unavailable
      StandardCheck->>StandardCheck_agent: Impact (data-flow.md, exploitability.md, impact.md, bug, claim, folder)
      StandardCheck_agent-->>StandardCheck: impact.md, Impact_rounds, stopped, unavailable
      StandardCheck->>StandardCheck_agent: Poc (data-flow.md, exploitability.md, impact.md, poc.md, bug, claim, folder)
      StandardCheck_agent-->>StandardCheck: poc.md, Poc_rounds, stopped, unavailable
      Note over StandardCheck: again: DataFlow —failed→ DataFlowStopped
      Note over StandardCheck: again: Exploitability —failed→ ExploitabilityStopped
      Note over StandardCheck: again: Impact —failed→ ImpactStopped
      Note over StandardCheck: again: Poc —failed→ PocStopped
      StandardCheck->>Shared: HandOff writes escalations/*.md
      StandardCheck->>Shared: RecordStop writes unverified/standard/*.md
      StandardCheck->>Shared: RecordStop writes partial/standard/*.md
      StandardCheck->>StandardCheck_agent: SpotCheck (data-flow.md, devils-advocate.md, exploitability.md, impact.md, poc.md, bug, claim, folder)
      StandardCheck_agent-->>StandardCheck: devils-advocate.md, SpotCheck_rounds, reviewAnswers, stopped, unavailable
      StandardCheck->>StandardCheck_agent: StandardGates (data-flow.md, devils-advocate.md, exploitability.md, gate-review.md, impact.md, poc.md, bug, claim, folder)
      StandardCheck_agent-->>StandardCheck: gate-review.md, StandardGates_rounds, gates, patterns, stopped, unavailable, verdict, verdictReason
      StandardCheck->>Shared: Publish writes verdicts/standard/*.md
      StandardCheck->>Shared: Publish writes reports/standard/*.md
      Note over StandardCheck: again: EvidencePhase —dataFlowStopped→ RecordStop
      Note over StandardCheck: again: EvidencePhase —exploitabilityStopped→ RecordStop
      Note over StandardCheck: again: EvidencePhase —impactStopped→ RecordStop
      Note over StandardCheck: again: EvidencePhase —pocStopped→ RecordStop
      Note over StandardCheck: again: SpotCheck —uncertain→ HandOff
      Note over StandardCheck: again: SpotCheck —materialUnavailable→ RecordStop
      Note over StandardCheck: again: SpotCheck —failed→ SpotCheckStopped
      Note over StandardCheck: again: StandardGates —falsePositive→ Publish
      Note over StandardCheck: again: StandardGates —materialUnavailable→ RecordStop
      Note over StandardCheck: again: StandardGates —failed→ StandardGatesStopped
      Note over StandardCheck: again: SpotCheckStopped —spotCheckStopped→ RecordStop
      Note over StandardCheck: again: StandardGatesStopped —standardGatesStopped→ RecordStop
    StandardCheck-->>-FpCheck: verified | escalated | notVerified (StandardChecks joins)
  end
  Shared-->>FpCheck: DeepChecks reads escalations/*.md
  loop each item of vars.bugs
    FpCheck->>+DeepCheck: DeepChecks spawns DeepCheck (bug, claim, folder, priorEvidence)
      DeepCheck->>DeepCheck_agent: Plan (evidence.md, plan.md, bug, claim)
      DeepCheck_agent-->>DeepCheck: plan.md, Plan_rounds, satisfied
      Note over DeepCheck: FlowPhase
      Shared-->>DeepCheck: FlowTasks reads phases/*/*.md
      loop each item of constants.flowTasks
        DeepCheck->>+SubPhase: FlowTasks spawns SubPhase (bug, claim, folder, phase, work, area, evidence)
          SubPhase->>SubPhase_agent: AnalyzeFlow (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AnalyzeFlow_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: VerifyExploit (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, VerifyExploit_rounds, conclusion, stopped, unavailable
          SubPhase->>SubPhase_agent: AssessImpact (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AssessImpact_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: BuildPoc (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, BuildPoc_rounds, conclusion, stopped, unavailable
          SubPhase->>Shared: Publish writes phases/*/*.md
          SubPhase->>Shared: RecordStop writes failures/*/*.md
          SubPhase->>Shared: RecordStop writes unfinished/*/*.md
          Note over SubPhase: again: AnalyzeFlow —failed→ AnalyzeFlowStopped
          Note over SubPhase: again: VerifyExploit —found→ Publish
          Note over SubPhase: again: VerifyExploit —notApplicable→ Publish
          Note over SubPhase: again: VerifyExploit —materialUnavailable→ RecordStop
          Note over SubPhase: again: VerifyExploit —failed→ VerifyExploitStopped
          Note over SubPhase: again: AssessImpact —found→ Publish
          Note over SubPhase: again: AssessImpact —materialUnavailable→ RecordStop
          Note over SubPhase: again: AssessImpact —failed→ AssessImpactStopped
          Note over SubPhase: again: BuildPoc —found→ Publish
          Note over SubPhase: again: BuildPoc —notFeasible→ Publish
          Note over SubPhase: again: BuildPoc —materialUnavailable→ RecordStop
          Note over SubPhase: again: BuildPoc —failed→ BuildPocStopped
          Note over SubPhase: again: AnalyzeFlowStopped —analyzeFlowStopped→ RecordStop
          Note over SubPhase: again: VerifyExploitStopped —verifyExploitStopped→ RecordStop
          Note over SubPhase: again: AssessImpactStopped —assessImpactStopped→ RecordStop
          Note over SubPhase: again: BuildPocStopped —buildPocStopped→ RecordStop
        SubPhase-->>-DeepCheck: documented | stopped (FlowTasks joins)
      end
      DeepCheck->>DeepCheck_agent: MapFlow (evidence.md, trace.md, bug, claim, folder)
      DeepCheck_agent-->>DeepCheck: trace.md, MapFlow_rounds, stopped, unavailable
      Shared-->>DeepCheck: FlowEvidence reads phases/*/*.md
      Shared-->>DeepCheck: FlowGaps reads failures/*/*.md
      Shared-->>DeepCheck: FlowGaps reads phases/*/*.md
      Note over DeepCheck: again: FlowTasks —childFailed→ FlowGaps
      Note over DeepCheck: again: MapFlow —mapped→ FlowTasks
      Note over DeepCheck: again: MapFlow —failed→ MapFlowStopped
      Note over DeepCheck: again: FlowRetry —flowAgain→ FlowTasks
      Shared-->>DeepCheck: RecordStop reads phases/*/*.md
      Shared-->>DeepCheck: RecordStop reads unfinished/*/*.md
      DeepCheck->>Shared: RecordStop writes unverified/deep/*.md
      DeepCheck->>Shared: RecordStop writes partial/deep/*.md
      Note over DeepCheck: ExploitPhase
      Shared-->>DeepCheck: ExploitTasks reads phases/*/*.md
      loop each item of constants.exploitTasks
        DeepCheck->>+SubPhase: ExploitTasks spawns SubPhase (bug, claim, folder, phase, work, area, evidence)
          SubPhase->>SubPhase_agent: AnalyzeFlow (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AnalyzeFlow_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: VerifyExploit (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, VerifyExploit_rounds, conclusion, stopped, unavailable
          SubPhase->>SubPhase_agent: AssessImpact (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AssessImpact_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: BuildPoc (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, BuildPoc_rounds, conclusion, stopped, unavailable
          SubPhase->>Shared: Publish writes phases/*/*.md
          SubPhase->>Shared: RecordStop writes failures/*/*.md
          SubPhase->>Shared: RecordStop writes unfinished/*/*.md
          Note over SubPhase: again: AnalyzeFlow —failed→ AnalyzeFlowStopped
          Note over SubPhase: again: VerifyExploit —found→ Publish
          Note over SubPhase: again: VerifyExploit —notApplicable→ Publish
          Note over SubPhase: again: VerifyExploit —materialUnavailable→ RecordStop
          Note over SubPhase: again: VerifyExploit —failed→ VerifyExploitStopped
          Note over SubPhase: again: AssessImpact —found→ Publish
          Note over SubPhase: again: AssessImpact —materialUnavailable→ RecordStop
          Note over SubPhase: again: AssessImpact —failed→ AssessImpactStopped
          Note over SubPhase: again: BuildPoc —found→ Publish
          Note over SubPhase: again: BuildPoc —notFeasible→ Publish
          Note over SubPhase: again: BuildPoc —materialUnavailable→ RecordStop
          Note over SubPhase: again: BuildPoc —failed→ BuildPocStopped
          Note over SubPhase: again: AnalyzeFlowStopped —analyzeFlowStopped→ RecordStop
          Note over SubPhase: again: VerifyExploitStopped —verifyExploitStopped→ RecordStop
          Note over SubPhase: again: AssessImpactStopped —assessImpactStopped→ RecordStop
          Note over SubPhase: again: BuildPocStopped —buildPocStopped→ RecordStop
        SubPhase-->>-DeepCheck: documented | stopped (ExploitTasks joins)
      end
      Shared-->>DeepCheck: ExploitEvidence reads phases/*/*.md
      Shared-->>DeepCheck: ExploitGaps reads failures/*/*.md
      Shared-->>DeepCheck: ExploitGaps reads phases/*/*.md
      DeepCheck->>DeepCheck_agent: Adversarial (adversarial.md, evidence.md, bug, claim, folder)
      DeepCheck_agent-->>DeepCheck: adversarial.md, Adversarial_rounds, stopped, unavailable
      Note over DeepCheck: again: ExploitTasks —childFailed→ ExploitGaps
      Note over DeepCheck: again: Adversarial —failed→ AdversarialStopped
      Note over DeepCheck: again: ExploitRetry —exploitAgain→ ExploitTasks
      loop each item of constants.impactTasks
        DeepCheck->>+SubPhase: ImpactTasks spawns SubPhase (bug, claim, folder, phase, work, area, evidence)
          SubPhase->>SubPhase_agent: AnalyzeFlow (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AnalyzeFlow_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: VerifyExploit (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, VerifyExploit_rounds, conclusion, stopped, unavailable
          SubPhase->>SubPhase_agent: AssessImpact (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AssessImpact_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: BuildPoc (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, BuildPoc_rounds, conclusion, stopped, unavailable
          SubPhase->>Shared: Publish writes phases/*/*.md
          SubPhase->>Shared: RecordStop writes failures/*/*.md
          SubPhase->>Shared: RecordStop writes unfinished/*/*.md
          Note over SubPhase: again: AnalyzeFlow —failed→ AnalyzeFlowStopped
          Note over SubPhase: again: VerifyExploit —found→ Publish
          Note over SubPhase: again: VerifyExploit —notApplicable→ Publish
          Note over SubPhase: again: VerifyExploit —materialUnavailable→ RecordStop
          Note over SubPhase: again: VerifyExploit —failed→ VerifyExploitStopped
          Note over SubPhase: again: AssessImpact —found→ Publish
          Note over SubPhase: again: AssessImpact —materialUnavailable→ RecordStop
          Note over SubPhase: again: AssessImpact —failed→ AssessImpactStopped
          Note over SubPhase: again: BuildPoc —found→ Publish
          Note over SubPhase: again: BuildPoc —notFeasible→ Publish
          Note over SubPhase: again: BuildPoc —materialUnavailable→ RecordStop
          Note over SubPhase: again: BuildPoc —failed→ BuildPocStopped
          Note over SubPhase: again: AnalyzeFlowStopped —analyzeFlowStopped→ RecordStop
          Note over SubPhase: again: VerifyExploitStopped —verifyExploitStopped→ RecordStop
          Note over SubPhase: again: AssessImpactStopped —assessImpactStopped→ RecordStop
          Note over SubPhase: again: BuildPocStopped —buildPocStopped→ RecordStop
        SubPhase-->>-DeepCheck: documented | stopped (ImpactTasks joins)
      end
      Shared-->>DeepCheck: ImpactEvidence reads phases/*/*.md
      Shared-->>DeepCheck: ImpactGaps reads failures/*/*.md
      Shared-->>DeepCheck: ImpactGaps reads phases/*/*.md
      Note over DeepCheck: PocPhase
      Shared-->>DeepCheck: PocTasks reads phases/*/*.md
      loop each item of constants.pocTasks
        DeepCheck->>+SubPhase: PocTasks spawns SubPhase (bug, claim, folder, phase, work, area, evidence)
          SubPhase->>SubPhase_agent: AnalyzeFlow (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AnalyzeFlow_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: VerifyExploit (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, VerifyExploit_rounds, conclusion, stopped, unavailable
          SubPhase->>SubPhase_agent: AssessImpact (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, AssessImpact_rounds, bearing, stopped, unavailable
          SubPhase->>SubPhase_agent: BuildPoc (finding.md, bug, claim, evidence, folder, phase, work)
          SubPhase_agent-->>SubPhase: finding.md, BuildPoc_rounds, conclusion, stopped, unavailable
          SubPhase->>Shared: Publish writes phases/*/*.md
          SubPhase->>Shared: RecordStop writes failures/*/*.md
          SubPhase->>Shared: RecordStop writes unfinished/*/*.md
          Note over SubPhase: again: AnalyzeFlow —failed→ AnalyzeFlowStopped
          Note over SubPhase: again: VerifyExploit —found→ Publish
          Note over SubPhase: again: VerifyExploit —notApplicable→ Publish
          Note over SubPhase: again: VerifyExploit —materialUnavailable→ RecordStop
          Note over SubPhase: again: VerifyExploit —failed→ VerifyExploitStopped
          Note over SubPhase: again: AssessImpact —found→ Publish
          Note over SubPhase: again: AssessImpact —materialUnavailable→ RecordStop
          Note over SubPhase: again: AssessImpact —failed→ AssessImpactStopped
          Note over SubPhase: again: BuildPoc —found→ Publish
          Note over SubPhase: again: BuildPoc —notFeasible→ Publish
          Note over SubPhase: again: BuildPoc —materialUnavailable→ RecordStop
          Note over SubPhase: again: BuildPoc —failed→ BuildPocStopped
          Note over SubPhase: again: AnalyzeFlowStopped —analyzeFlowStopped→ RecordStop
          Note over SubPhase: again: VerifyExploitStopped —verifyExploitStopped→ RecordStop
          Note over SubPhase: again: AssessImpactStopped —assessImpactStopped→ RecordStop
          Note over SubPhase: again: BuildPocStopped —buildPocStopped→ RecordStop
        SubPhase-->>-DeepCheck: documented | stopped (PocTasks joins)
      end
      DeepCheck->>DeepCheck_agent: SketchPoc (evidence.md, poc.md, bug, claim, folder)
      DeepCheck_agent-->>DeepCheck: poc.md, SketchPoc_rounds, stopped, unavailable
      Shared-->>DeepCheck: PocEvidence reads failures/*/*.md
      Shared-->>DeepCheck: PocEvidence reads phases/*/*.md
      Shared-->>DeepCheck: PocEvidence reads unfinished/*/*.md
      Shared-->>DeepCheck: PocGaps reads failures/*/*.md
      Shared-->>DeepCheck: PocGaps reads phases/*/*.md
      DeepCheck->>DeepCheck_agent: VerifyPoc (evidence.md, poc-check.md, bug, claim, folder)
      DeepCheck_agent-->>DeepCheck: poc-check.md, VerifyPoc_rounds, stopped, unavailable
      Note over DeepCheck: again: PocTasks —childFailed→ PocGaps
      Note over DeepCheck: again: SketchPoc —pocSketched→ PocTasks
      Note over DeepCheck: again: SketchPoc —failed→ SketchPocStopped
      Note over DeepCheck: again: SketchRetry —sketchAgain→ SketchPoc
      Note over DeepCheck: again: SketchPocStopped —sketchPocStopped→ SketchRetry
      Note over DeepCheck: again: VerifyPoc —failed→ VerifyPocStopped
      Note over DeepCheck: again: PocRetry —pocAgain→ PocTasks
      Note over DeepCheck: again: PocRetry —optionalMissing→ PocEvidence
      Note over DeepCheck: again: VerifyRetry —verifyAgain→ VerifyPoc
      Note over DeepCheck: again: VerifyPocStopped —verifyPocStopped→ VerifyRetry
      DeepCheck->>DeepCheck_agent: AssessDirectly (adversarial.md, evidence.md, gaps.md, impact-direct.md, bug, claim, folder)
      DeepCheck_agent-->>DeepCheck: impact-direct.md, AssessDirectly_rounds, stopped, unavailable
      Note over DeepCheck: JudgePhase
      DeepCheck->>DeepCheck_agent: DevilsAdvocate (devils-advocate.md, evidence.md, poc-check.md, bug, claim, folder)
      DeepCheck_agent-->>DeepCheck: devils-advocate.md, DevilsAdvocate_rounds, challenges, stopped, unavailable
      DeepCheck->>DeepCheck_agent: DeepGates (devils-advocate.md, evidence.md, gate-review.md, poc-check.md, bug, claim, folder)
      DeepCheck_agent-->>DeepCheck: gate-review.md, DeepGates_rounds, gates, patterns, stopped, unavailable, verdict, verdictReason
      Note over DeepCheck: again: DevilsAdvocate —failed→ DevilsAdvocateStopped
      Note over DeepCheck: again: DeepGates —failed→ DeepGatesStopped
      DeepCheck->>Shared: Publish writes verdicts/deep/*.md
      DeepCheck->>Shared: Publish writes reports/deep/*.md
      Note over DeepCheck: again: Plan —planned→ FlowPhase
      Note over DeepCheck: again: Plan —failed→ PlanStopped
      Note over DeepCheck: again: FlowPhase —spent→ RecordStop
      Note over DeepCheck: again: FlowPhase —mapFlowStopped→ RecordStop
      Note over DeepCheck: again: PlanStopped —planStopped→ RecordStop
      Note over DeepCheck: again: ExploitPhase —spent→ RecordStop
      Note over DeepCheck: again: ExploitPhase —materialUnavailable→ RecordStop
      Note over DeepCheck: again: ExploitPhase —adversarialStopped→ RecordStop
      Note over DeepCheck: again: ImpactTasks —childFailed→ ImpactGaps
      Note over DeepCheck: again: PocPhase —spent→ RecordStop
      Note over DeepCheck: again: AssessDirectly —assessed→ ImpactEvidence
      Note over DeepCheck: again: AssessDirectly —materialUnavailable→ RecordStop
      Note over DeepCheck: again: AssessDirectly —failed→ AssessDirectlyStopped
      Note over DeepCheck: again: JudgePhase —materialUnavailable→ RecordStop
      Note over DeepCheck: again: JudgePhase —falsePositive→ Publish
      Note over DeepCheck: again: JudgePhase —devilsAdvocateStopped→ RecordStop
      Note over DeepCheck: again: JudgePhase —deepGatesStopped→ RecordStop
      Note over DeepCheck: again: AssessDirectlyStopped —assessDirectlyStopped→ RecordStop
    DeepCheck-->>-FpCheck: verified | notVerified (DeepChecks joins)
  end
  Note over FpCheck: SummaryPhase
  Shared-->>FpCheck: ListVerdicts reads verdicts/deep/*.md
  Shared-->>FpCheck: ListVerdicts reads verdicts/standard/*.md
  Shared-->>FpCheck: Collect reads escalations/*.md
  Shared-->>FpCheck: Collect reads partial/deep/*.md
  Shared-->>FpCheck: Collect reads partial/standard/*.md
  Shared-->>FpCheck: Collect reads reports/deep/*.md
  Shared-->>FpCheck: Collect reads reports/standard/*.md
  Shared-->>FpCheck: Collect reads unverified/deep/*.md
  Shared-->>FpCheck: Collect reads unverified/standard/*.md
  FpCheck->>FpCheck_agent: Chains (chains.md, verification.md, bugs, folder, judged)
  FpCheck_agent-->>FpCheck: chains.md, Chains_rounds, chainNote, unavailable
  Shared-->>FpCheck: Summarize reads escalations/*.md
  Shared-->>FpCheck: Summarize reads unverified/deep/*.md
  Shared-->>FpCheck: Summarize reads unverified/standard/*.md
  Shared-->>FpCheck: Summarize reads verdicts/deep/*.md
  Shared-->>FpCheck: Summarize reads verdicts/standard/*.md
  Note over FpCheck: again: Chains —noChain→ Summarize
  Note over FpCheck: again: Chains —chainFound→ Summarize
  Note over FpCheck: again: Chains —materialUnavailable→ Summarize
  Note over FpCheck: again: Chains —failed→ ChainsStopped
  Note over FpCheck: again: ChainsStopped —chainsStopped→ Summarize
  FpCheck->>FpCheck_agent: Deliver (chains.md, summary.md, verification.md, bugs, folder, request)
  FpCheck_agent-->>FpCheck: Deliver_rounds, delivered, stopNote, unavailable
  Note over FpCheck: again: StandardChecks —childFailed→ StandardRetry
  Note over FpCheck: again: DeepChecks —childFailed→ SummaryPhase
  Note over FpCheck: again: StandardRetry —again→ StandardChecks
  Note over FpCheck: again: StandardRetry —spent→ DeepChecks
  Note over FpCheck: again: Deliver —noFileAsked→ AnyVerdict
  Note over FpCheck: again: Deliver —failed→ DeliverStopped
```

