# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2854 lines) into 81 files (25350 lines). 47 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: SystematicDebugging
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (SystematicDebugging 89 pairs, 35 covering routes; 28 ms)
cases: ok (32 table leaves, 18969 cases, 33 from cases.json; 2367 ms)
  paths-needed: 39 crossings, 39 covered, 0 no path checks; keep 9 of 48 paths: as-given, check-changes-failed-unresolved, discuss-architecture-continue-agreed-unresolved, form-hypothesis-failed-unresolved, gather-evidence-revised, implement-fix-failed-unresolved, real-as-given, test-hypothesis-failed-unresolved, write-failing-test-failed-unresolved
  branches: 7 decision branches, 7 taken by a path
PASS       analyze-pattern-failed-unresolved (unresolved)
PASS       analyze-pattern-stopped-unresolved (unresolved)
PASS       as-given (resolved)
PASS       ask-help-helped-sets-unresolved (unresolved)
PASS       ask-help-helped-unresolved-asked-again (unresolved)
PASS       ask-help-helped-unresolved (unresolved)
PASS       check-changes-failed-unresolved (unresolved)
PASS       check-changes-revised (handled)
PASS       check-changes-stopped-unresolved (unresolved)
PASS       deliver-failed-unresolved (unresolved)
PASS       deliver-nothing-asked-unresolved (unresolved)
PASS       deliver-partly-delivered-unresolved (unresolved)
PASS       deliver-stopped-unresolved (unresolved)
PASS       discuss-architecture-continue-agreed-unresolved (unresolved)
PASS       discuss-architecture-fixing-stopped-2 (unresolved)
PASS       discuss-architecture-fixing-stopped-sets-2 (unresolved)
PASS       discuss-architecture-fixing-stopped (unresolved)
PASS       fix-rounds-bound-asked-again (resolved)
PASS       fix-rounds-bound (resolved)
PASS       form-hypothesis-failed-unresolved (unresolved)
PASS       form-hypothesis-not-understood-unresolved (unresolved)
PASS       form-hypothesis-stopped-unresolved (unresolved)
PASS       gather-evidence-failed-unresolved (unresolved)
PASS       gather-evidence-revised (handled)
PASS       gather-evidence-stopped-unresolved (unresolved)
PASS       handle-external-failed-unresolved (unresolved)
PASS       handle-external-stopped-unresolved (unresolved)
PASS       implement-fix-failed-unresolved (unresolved)
PASS       implement-fix-stopped-unresolved (unresolved)
PASS       question-architecture-failed (resolved)
PASS       question-architecture-revised (resolved)
PASS       question-architecture-stopped (resolved)
PASS       reproduce-failed-unresolved (unresolved)
PASS       reproduce-stopped-unresolved (unresolved)
PASS       test-hypothesis-failed-unresolved (unresolved)
PASS       test-hypothesis-refuted (handled)
PASS       test-hypothesis-stopped-unresolved (unresolved)
PASS       trace-data-flow-failed-unresolved (unresolved)
PASS       trace-data-flow-revised (handled)
PASS       trace-data-flow-stopped-unresolved (unresolved)
PASS       unresolved (unresolved)
PASS       verify-fix-failed-unresolved (unresolved)
PASS       verify-fix-stopped-unresolved (unresolved)
PASS       write-failing-test-failed-unresolved (unresolved)
PASS       write-failing-test-no-failing-test-unresolved (unresolved)
PASS       write-failing-test-revised (resolved)
PASS       write-failing-test-stopped-unresolved (unresolved)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Acceptance criteria nothing proves

- `SystematicDebugging`: A reference implementation of the pattern was read completely.
- `SystematicDebugging/Reproduce`: Errors are recorded with their line numbers, file paths and error codes.
- `SystematicDebugging/Deliver`: Each requested file has the content the request asks for.

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | SystematicDebugging | 8 | 1 | 0 |
| 1 | contracts | 8 | 0 | 0 |
| 2 | SystematicDebugging | 4 | 0 | 0 |
| 2 | contracts | 2 | 0 | 0 |

Sent to the writer:

- high `SystematicDebugging/WriteReport`: Whenever resolution is unresolved, the report prints the cause as "Not established." and leaves out hypothesis, finding and experiment.md. On TestHypothesis confirmed > WriteFailingTest noFailingTest > AskHelp declined (or externalCause > HandleExternalStopped > AskHelp declined), a cause an experiment bore out appears nowhere in the report, since tried holds only refuted hypotheses and failed fixes. The caller is told nothing was established. (it says: "The human partner stopped the work before the issue was resolved; report.md says what was found.") Suggested: On unresolved, write the last hypothesis with its verdict and finding (and what evidence.md, trace.md and experiment.md hold), marked as not fixed or not verified.
- medium `SystematicDebugging/WriteReport`: When the work is stopped at DiscussArchitecture, the report does not say so. It prints "Last question: none", or an old question the partner already answered in AskHelp. The Architecture section is blank, because direction is set to "" on a decline or a stop without text and has(vars.direction) is still true. Neither architectureVerdict nor architecture.md is reported. (it says: "The caller can rely on the issue being fixed at its root cause, or knows what was found and what stands in the way.") Suggested: Give WriteReport architectureVerdict and architecture.md, write the decision and the case, treat an empty direction as absent, and show the last question only when the stop came from AskHelp.
- medium `SystematicDebugging/WriteReport`: On handled, the Cause section prints vars.hypothesis. TestHypothesis sends externalCause when the evidence rules the code out, so the tested hypothesis may name a code cause that the test just disproved; the external cause is then in finding, which WriteReport does not read. The report then names a wrong cause under a successful end. (it says: "How the issue stands, the cause, the fix or handling with its evidence, what was tried, and the requested files.") Suggested: On handled, write finding (what the test showed about the external cause) under Cause, with the hypothesis only as what was tested.
- medium `SystematicDebugging/Deliver`: Deliver can only send delivered with the files written, or nothingAsked. When some requested files cannot be written, it has no output to name the missing ones or say why, and delivery lists only those written. The check tests only the form of the paths, so a listed file that does not exist also passes. The report then reads as if everything asked for was delivered. (it says: "The files the request asks for are in the folder, or the report says why they are not.") Suggested: Add an output for the requested files not written, each with its reason, allow delivered with it, and put it into delivery.
- medium `SystematicDebugging/ImplementFix`: architectureVerdict stays "refactor" after the refactoring round is left through AskHelp (noFailingTest, writeFailingTestStopped, implementFixStopped or verifyFixStopped). The run then investigates again and confirms a new hypothesis, but WriteFailingTest is still told to keep the same old test case, and ImplementFix that its one change is the refactoring agreed in direction. The fix no longer follows the newly confirmed cause. Suggested: Clear architectureVerdict when AskHelp sends the work back to Investigation, so refactor holds only for the round that directly follows the decision.
- medium `SystematicDebugging/Investigation`: evidence.md and trace.md of an earlier round stay when a later round answers multiComponent or deepError false and skips GatherEvidence or TraceDataFlow. AnalyzePattern, FormHypothesis, ImplementFix and HandleExternal then read them as current, with no hint that they are old. An origin the failed round got wrong can steer the new hypothesis and fix. Suggested: On the single and shallow routes empty or drop the old evidence.md and trace.md, or tell the readers to use them only when this round's multiComponent or deepError is true.
- medium `SystematicDebugging/VerifyFix`: Reproduce accepts an issue that shows only sometimes, but VerifyFix is told just to run the recorded steps, with no word on repeating them against the recorded rate. For an intermittent issue one lucky clean run gives issueResolved true and the run ends resolved. TestHypothesis has the same gap when it judges an experiment. (it says: "After the fix the test passes, no other test is broken and the issue no longer occurs.") Suggested: Tell VerifyFix (and TestHypothesis) to repeat the steps of an intermittent issue often enough, given its recorded rate, for its absence to mean something, and to record the number of runs.
- low `SystematicDebugging/DiscussArchitecture`: QuestionArchitecture goes on to the discussion on checkFailed and failed too, and the form shows whatever architecture.md holds. In a second architecture round that can be the previous round's case, shown as the current one; in a first round it can be nothing. The person is not told that the debugger's case failed. Suggested: On the checkFailed and failed routes, have the message say that the debugger gave no complete case this round and that any text shown may be old or incomplete.
- high `SystematicDebugging`: The criterion only asks that a hypothesis was tested before any fix, not that the test confirmed it or that the fix addresses it. A run that refutes its hypothesis and then patches the symptom passes. The criteria on investigation and failing test also apply only when the issue ends resolved or handled, so a run that made fixes without them and ended unresolved is never faulted. (it says: "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST") Suggested: Say that, whatever the end, every fix attempted was preceded by a completed investigation, a hypothesis confirmed by a test and a failing test case, and addresses the confirmed root cause rather than the symptom.
- high `SystematicDebugging`: No criterion carries what the root cause investigation must establish: errors read completely, the issue reproduced with exact steps, recent changes checked, evidence gathered at each component boundary, and a bad value traced to its origin. A run can go straight to a guessed hypothesis and still meet the contract. (it says: "You MUST complete each phase before proceeding to the next.") Suggested: Add a criterion that, before a hypothesis was formed, the report or its evidence shows the error messages, the exact reproduction steps and how reliably they trigger the issue, the recent changes checked, and, where they apply, the evidence per component boundary and the trace to the source of the bad value.
- high `SystematicDebugging`: Nothing promises that a fix is one single change without extra improvements or bundled refactoring, nor that a hypothesis is tested with the smallest change, one variable at a time, without stacking on a failed one. A run that bundles several changes passes every criterion, though nobody can tell which one worked. (it says: "ONE change at a time") Suggested: Add a criterion that each hypothesis test and each fix is one single change, with no unrelated improvements or refactoring bundled in, and that no change is stacked on one that failed.
- high `SystematicDebugging`: The architecture criterion covers only the decision before a fourth fix. The owner settled that the discussion is repeated after every further failed fix, and that a chosen refactoring is done in this run as the next single change, verified against the same failing test. A run that discusses once and then tries a fifth and sixth fix, or leaves the chosen refactoring undone, passes. (it says: "The architecture is discussed again after every further failed fix") Suggested: Say that from the third failed fix on, the human partner decided on the architecture before each further fix, and that a refactoring they chose was made as the next single change and verified against the same failing test.
- high `SystematicDebugging`: No criterion says what follows a failed fix while fewer than three have failed. A run may try the next fix at once without returning to the investigation, which is the thrashing the source forbids. (it says: "If < 3: Return to Phase 1, re-analyze with new information") Suggested: Add a criterion that after each failed fix the issue was investigated again with the new information before another fix was attempted, and that the report counts the failed fixes.
- medium `SystematicDebugging`: The contract never says the human partner is asked when the issue cannot be reproduced after gathering data, or when something is not understood and research gives no new hypothesis. It also does not say that a partner's redirection sends the work back to the investigation. A run may guess on in these cases and nobody would notice. (it says: "The human partner is asked, and the investigation starts again") Suggested: Add a criterion that, when the issue stays unreproducible or no new hypothesis can be found, the human partner was told what is not understood and asked for help, and the investigation started again with their answer or redirection.
- medium `SystematicDebugging`: The criterion on pattern analysis asks only that broken code was compared with working examples. It does not carry the rules on the result: every difference listed, the reference read completely, and dependencies and assumptions identified. A glance at one example is enough to pass. (it says: "List every difference, however small") Suggested: Say that the comparison lists every difference found, however small, and the dependencies, settings and assumptions involved, with any reference implementation read completely; or that it says no working example exists.
- medium `SystematicDebugging`: The handled end counts as success, yet nothing asks for evidence that the issue really is environmental, timing-dependent or external. A run that gives up its investigation early can label the issue external and end successfully. (it says: "95% of "no root cause" cases are incomplete investigation.") Suggested: Require, when the issue ends handled, that the documented investigation is complete and its evidence shows the cause is environmental, timing-dependent or external rather than merely not found.
- medium `SystematicDebugging/TestHypothesisStopped`: When TestHypothesis is refused three times (for example with experimentUndone false) or fails after editing the code, TestHypothesisStopped passes on only 'its answers did not pass the check'. After the person's help the run goes back to Reproduce, which is told to undo an interrupted fix (fix, changedFiles) but nothing about an experiment. The experimental change can stay in the code while the issue is reproduced and the next hypothesis is formed and tested on top of it. (it says: "Each hypothesis was tested by changing one variable, and the change was undone before the next step.") Suggested: Have Reproduce also look for and undo a left-over experiment change, giving it experiment.md and hypothesis as optional inputs, and say in the question that such a change may still be in place.
- medium `SystematicDebugging/ImplementFixStopped`: When ImplementFix (or HandleExternal) edited files but its answer was refused or the agent failed, the Stopped state resets fix and changedFiles to the last accepted values, or to "" and []. HandleExternalStopped does the same to changedFiles. Reproduce relies on exactly these two values to find and undo an interrupted fix, so after AskHelp helped it sees nothing, or an older fix that is already undone. The half-made change stays, and the next investigation and fix run on top of it. Suggested: Do not hide the interruption: pass on that an unrecorded change may be in place (a note or the refused values), and have Reproduce compare the folder with its state before the fix and undo what is left.
- medium `SystematicDebugging/WriteReport`: When the person declines at AskHelp after verifyFixStopped, implementFixStopped or handleExternalStopped, no state undoes the change already made in the folder. The report then says only 'No verified fix or handling is in place.' and names neither fix nor the changed files. The caller is not told that an unverified change is still in their code. (it says: "The caller can rely on the issue being fixed at its root cause, or knows what was found and what stands in the way.") Suggested: On unresolved after such a stop, write in the report that an unverified change may still be in the folder, with fix and changedFiles, or have it undone before the report.
- low `SystematicDebugging/AskHelp`: helped always sets architectureVerdict to none. When the person chose refactor or continue at DiscussArchitecture and a later round passes through AskHelp, the report prints 'Last decision: none' under Architecture, for continue even followed by 'Direction: ...'. The decision that person really took is lost from the record, and for refactor its direction is cleared too. Suggested: Keep the decision for the report in a variable of its own, and clear only the one that steers WriteFailingTest and ImplementFix.
- medium `SystematicDebugging`: review:1.contracts.1 and review:1.contracts.3 are only partly put right: the criteria that a fix addresses the confirmed root cause, and that it is one single change with nothing bundled in, apply only when the issue ends resolved and speak only of 'the fix'. A run whose failed attempts patched symptoms or bundled several changes is never faulted, whether it ends unresolved or a later fix succeeds, although those attempts count towards the three that trigger the architecture discussion. (it says: "ONE change at a time") Suggested: Say that each fix attempted, failed ones included, addresses the confirmed root cause and is one single change with no unrelated improvement or refactoring bundled in, when a fix was attempted, whatever the end.
- medium `SystematicDebugging`: review:1.contracts.5 is only partly put right: the criterion on investigating again after a failed fix applies only when fewer than three fixes have failed. Judged at the end, a run with three or more failed fixes falls outside it, so one that tried fixes 1, 2 and 3 back to back without returning to the investigation passes, which is the thrashing the rule is meant to stop. (it says: "If < 3: Return to Phase 1, re-analyze with new information") Suggested: Say that after the first and after the second failed fix the issue was investigated again with the new information before another fix was attempted, when a fix failed, however many failed in the end.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `SystematicDebugging/VerifyFixStopped`: When VerifyFix ends in checkFailed or failed, the applied fix is neither undone nor recorded in tried or fixRounds, yet the run goes AskHelp > Investigation. Reproduce then runs on code that still holds an unverified fix, so the issue may seem gone or changed, and the next fix is stacked on it. ImplementFixStopped and TestHypothesisStopped likewise leave partial changes behind, and no later state is told of them. Suggested: Record the leftover change (fix and changedFiles, or the experiment) on the stopped routes, and have Reproduce undo it before it investigates again.

## Findings

None is open. The compiler dropped 5 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `unresolved` | `unresolved` | the shortest route to the end `unresolved` |
| `fix-rounds-bound` | `resolved` | loop `fixRounds` taken 2 time(s), then `threeFixesFailed` |
| `test-hypothesis-refuted` | `handled` | `TestHypothesis` sends `refuted` back to `FormHypothesis` twice, the second round with the same answers |
| `discuss-architecture-fixing-stopped` | `unresolved` | `DiscussArchitecture` sends `fixingStopped` back to `Deliver` once |
| `question-architecture-stopped` | `resolved` | `QuestionArchitectureStopped` sends `questionArchitectureStopped` back to `DiscussArchitecture` once |
| `check-changes-revised` | `handled` | the check sends a malformed answer back once: `CheckChanges`, `AnalyzePattern`, `FormHypothesis`, `TestHypothesis`, `HandleExternal` |
| `gather-evidence-revised` | `handled` | the check sends a malformed answer back once: `GatherEvidence` |
| `trace-data-flow-revised` | `handled` | the check sends a malformed answer back once: `TraceDataFlow` |
| `write-failing-test-revised` | `resolved` | the check sends a malformed answer back once: `WriteFailingTest`, `ImplementFix`, `VerifyFix` |
| `question-architecture-revised` | `resolved` | the check sends a malformed answer back once: `QuestionArchitecture` |
| `question-architecture-failed` | `resolved` | `QuestionArchitecture` sends `failed` |
| `discuss-architecture-fixing-stopped-2` | `unresolved` | `DiscussArchitecture` sends `fixingStopped`, declined |
| `discuss-architecture-fixing-stopped-sets-2` | `unresolved` | `DiscussArchitecture` sets `direction` where not `has(answer.direction)` |
| `form-hypothesis-not-understood-unresolved` | `unresolved` | `FormHypothesis` sends `notUnderstood` back to `AskHelp` once; there `Close` sends `unresolved` |
| `ask-help-helped-unresolved` | `unresolved` | `AskHelp` sends `helped` back to `Reproduce` twice, the second round with the same answers; there `Close` sends `unresolved` |
| `write-failing-test-no-failing-test-unresolved` | `unresolved` | `WriteFailingTest` sends `noFailingTest` back to `AskHelp` once; there `Close` sends `unresolved` |
| `discuss-architecture-continue-agreed-unresolved` | `unresolved` | `DiscussArchitecture` sends `continueAgreed` back to `Reproduce` once; there `Close` sends `unresolved` |
| `reproduce-stopped-unresolved` | `unresolved` | `ReproduceStopped` sends `reproduceStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `check-changes-stopped-unresolved` | `unresolved` | `CheckChangesStopped` sends `checkChangesStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `gather-evidence-stopped-unresolved` | `unresolved` | `GatherEvidenceStopped` sends `gatherEvidenceStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `trace-data-flow-stopped-unresolved` | `unresolved` | `TraceDataFlowStopped` sends `traceDataFlowStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `analyze-pattern-stopped-unresolved` | `unresolved` | `AnalyzePatternStopped` sends `analyzePatternStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `form-hypothesis-stopped-unresolved` | `unresolved` | `FormHypothesisStopped` sends `formHypothesisStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `test-hypothesis-stopped-unresolved` | `unresolved` | `TestHypothesisStopped` sends `testHypothesisStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `write-failing-test-stopped-unresolved` | `unresolved` | `WriteFailingTestStopped` sends `writeFailingTestStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `implement-fix-stopped-unresolved` | `unresolved` | `ImplementFixStopped` sends `implementFixStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `verify-fix-stopped-unresolved` | `unresolved` | `VerifyFixStopped` sends `verifyFixStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `handle-external-stopped-unresolved` | `unresolved` | `HandleExternalStopped` sends `handleExternalStopped` back to `AskHelp` once; there `Close` sends `unresolved` |
| `deliver-stopped-unresolved` | `unresolved` | `DeliverStopped` sends `deliverStopped` back to `WriteReport` once; there `Close` sends `unresolved` |
| `reproduce-failed-unresolved` | `unresolved` | `Reproduce` sends `failed`; there `Close` sends `unresolved` |
| `check-changes-failed-unresolved` | `unresolved` | `CheckChanges` sends `failed`; there `Close` sends `unresolved` |
| `gather-evidence-failed-unresolved` | `unresolved` | `GatherEvidence` sends `failed`; there `Close` sends `unresolved` |
| `trace-data-flow-failed-unresolved` | `unresolved` | `TraceDataFlow` sends `failed`; there `Close` sends `unresolved` |
| `analyze-pattern-failed-unresolved` | `unresolved` | `AnalyzePattern` sends `failed`; there `Close` sends `unresolved` |
| `form-hypothesis-failed-unresolved` | `unresolved` | `FormHypothesis` sends `failed`; there `Close` sends `unresolved` |
| `test-hypothesis-failed-unresolved` | `unresolved` | `TestHypothesis` sends `failed`; there `Close` sends `unresolved` |
| `write-failing-test-failed-unresolved` | `unresolved` | `WriteFailingTest` sends `failed`; there `Close` sends `unresolved` |
| `implement-fix-failed-unresolved` | `unresolved` | `ImplementFix` sends `failed`; there `Close` sends `unresolved` |
| `verify-fix-failed-unresolved` | `unresolved` | `VerifyFix` sends `failed`; there `Close` sends `unresolved` |
| `handle-external-failed-unresolved` | `unresolved` | `HandleExternal` sends `failed`; there `Close` sends `unresolved` |
| `deliver-partly-delivered-unresolved` | `unresolved` | `Deliver` sends `partlyDelivered`; there `Close` sends `unresolved` |
| `deliver-nothing-asked-unresolved` | `unresolved` | `Deliver` sends `nothingAsked`; there `Close` sends `unresolved` |
| `deliver-failed-unresolved` | `unresolved` | `Deliver` sends `failed`; there `Close` sends `unresolved` |
| `ask-help-helped-sets-unresolved` | `unresolved` | `AskHelp` sets `direction` where not `has(vars.direction) && !(has(vars.architectureVerdict) && va`; there `Close` sends `unresolved` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `fix-rounds-bound-asked-again` | `resolved` | loop `fixRounds` taken 2 time(s), then `threeFixesFailed`; asked again first (a needed answer left blank): `DiscussArchitecture` (speculative) |
| `ask-help-helped-unresolved-asked-again` | `unresolved` | `AskHelp` sends `helped` back to `Reproduce` twice, the second round with the same answers; there `Close` sends `unresolved`; asked again first (a needed answer left blank): `AskHelp` (speculative) |

Notes:
- no writer of resolution before it is read
- path resolved dropped: not realizable by the generated data (Close sends unresolved, not resolved)
- path handled dropped: not realizable by the generated data (Close sends unresolved, not handled)
- path ask-help-helped-once dropped: not realizable by the generated data (Close sends unresolved, not resolved)
- path reproduce-revised dropped: not realizable by the generated data (Close sends unresolved, not resolved)
- path fix-rounds-twice dropped: not realizable by the generated data (Close sends unresolved, not resolved)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `hypothesisLimit` | How many hypotheses may be refuted before the debugger asks for help? | No set number. Each refuted hypothesis is followed by a new one, and the debugger asks for help when it doesn't understand something and further research gives it no new hypothesis to test. The limit of 3 counts failed fixes, not refuted hypotheses. | owner | TestHypothesis.refuted always leads to FormHypothesis, with no bound; FormHypothesis.notUnderstood leads to AskHelp; the only counted loop is fixRounds, on VerifyFix.fixFailed. |
| `notReproducible` | When the issue still cannot be reproduced after the debugger gathered what data it could, who supplies more? | The human partner is asked, and the investigation starts again | owner | Reproduce.notReproduced leads to AskHelp, whose answer helped leads to Investigation. |
| `refactorWhere` | When the human partner chooses to refactor the architecture, is the refactoring done in this run? | Yes, as the next single change, verified against the same failing test | owner | DiscussArchitecture.refactorAgreed leads to Implementation: WriteFailingTest keeps the same test case and sees it fail, ImplementFix makes the refactoring in direction the one change, VerifyFix runs the test. |
| `afterFourthFix` | After the architectural discussion, what happens when a further fix fails too? | The architecture is discussed again after every further failed fix | owner | The loop fixRounds is never reset: once spent, every failed fix sends threeFixesFailed to Architecture. |

## Outside systems and their fakes

- workspace: The folder holding the material the request names, and the skill's technique documents under skill/. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `folder`.

## Departures (what the model cannot express)

- The human partner's redirections ("Stop guessing", "Is that not happening?") are heard only where the human partner is asked: each answer giving help returns the work to Phase 1.: The model has no event for a remark made while an agent is working. (source: "When you see these:")
- The red flags are not watched as thoughts: the order of the steps, the failing test required before a fix, and the count of failed fixes rule out what they describe.: No rule can read what an agent is thinking; a debugger that does not understand says so and the work returns to Phase 1 through the human partner. (source: "ALL of these mean: STOP. Return to Phase 1.")

## Assumptions and ambiguities

- The experiment is undone after each test, and a fix that failed is undone before the next analysis: The failing test must come before the fix, and no fix may be added on top of another. (source: "DON'T add more fixes on top")
- Fixes tried before the run are not counted; the request tells the debugger about them: The run can count only the fixes it verified itself. (source: "You've already tried multiple fixes")
- An issue that shows only sometimes counts as reproduced, with its rate recorded: Timing-dependent issues must be able to reach the handling the source gives them. (source: "Does it happen every time?")
- An agent step that gives no accepted result asks the human partner for help; the case on the architecture goes to the discussion without its document: The source tells the debugger to ask for help rather than pretend, and no fix may pass the discussion by. (source: "Ask for help")
- Every end leaves a report.md in the run's results, beside the files the request asks for: The caller needs to know how the issue stands, also when the request asks for no file. (source: "Document what you investigated")

## Out of scope

- When to use the skill, and when not to skip it: It decides whether the process is started, which the caller has done; no issue takes a shorter way through it. (source: "Use for ANY technical issue")
- The table of common rationalizations: It argues for the process and asks for no work of its own. (source: "Common Rationalizations")
- The shell example of instrumenting a signing pipeline: It illustrates the instrumentation the GatherEvidence brief asks for. (source: "Example (multi-layer system)")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `SystematicDebugging/Reproduce` | debugger | normal | medium | `reproduced`, `notReproduced` |
| `SystematicDebugging/CheckChanges` | debugger | normal | medium | `changesChecked` |
| `SystematicDebugging/GatherEvidence` | debugger | normal | medium | `evidenceGathered` |
| `SystematicDebugging/TraceDataFlow` | debugger | normal | medium | `traced` |
| `SystematicDebugging/AnalyzePattern` | debugger | normal | medium | `compared` |
| `SystematicDebugging/FormHypothesis` | debugger | big | high | `formed`, `notUnderstood` |
| `SystematicDebugging/TestHypothesis` | debugger | normal | medium | `confirmed`, `refuted`, `externalCause` |
| `SystematicDebugging/WriteFailingTest` | debugger | normal | medium | `testFails`, `noFailingTest` |
| `SystematicDebugging/ImplementFix` | debugger | big | high | `implemented` |
| `SystematicDebugging/VerifyFix` | debugger | normal | medium | `verified`, `fixFailed` |
| `SystematicDebugging/QuestionArchitecture` | debugger | big | high | `questioned` |
| `SystematicDebugging/HandleExternal` | debugger | normal | medium | `externalHandled` |
| `SystematicDebugging/Deliver` | debugger | normal | medium | `delivered`, `partlyDelivered`, `nothingAsked` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2854 lines of JSON; 1 process(es), 32 leaves (13 agent), 37 states with composites;
- library: 81 generated files, 25350 lines; 47 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% SystematicDebugging
sequenceDiagram
  participant SystematicDebugging as SystematicDebugging
  participant SystematicDebugging_agent as SystematicDebugging agent
  actor role_human_partner as human partner
  Note over SystematicDebugging: Investigation
  SystematicDebugging->>SystematicDebugging_agent: Reproduce (baseline.md, experiment.md, reproduction.md, direction, folder, help, hypothesis, leftover, request, sentReproduce, sentReproduce2, tried)
  SystematicDebugging_agent-->>SystematicDebugging: baseline.md, reproduction.md, Reproduce_rounds, howOften, leftover, leftoverUndone, question, sentReproduce, sentReproduce2
  SystematicDebugging->>SystematicDebugging_agent: CheckChanges (changes.md, reproduction.md, folder, help, request)
  SystematicDebugging_agent-->>SystematicDebugging: changes.md, CheckChanges_rounds, acceptedDeepError, acceptedMultiComponent, deepError, multiComponent
  SystematicDebugging->>SystematicDebugging_agent: GatherEvidence (changes.md, evidence.md, reproduction.md, folder)
  SystematicDebugging_agent-->>SystematicDebugging: evidence.md, GatherEvidence_rounds
  SystematicDebugging->>SystematicDebugging_agent: TraceDataFlow (changes.md, evidence.md, reproduction.md, trace.md, folder, multiComponent)
  SystematicDebugging_agent-->>SystematicDebugging: trace.md, TraceDataFlow_rounds
  Note over SystematicDebugging: again: Reproduce —failed→ ReproduceStopped
  Note over SystematicDebugging: again: CheckChanges —failed→ CheckChangesStopped
  Note over SystematicDebugging: again: GatherEvidence —evidenceGathered→ Depth
  Note over SystematicDebugging: again: GatherEvidence —failed→ GatherEvidenceStopped
  Note over SystematicDebugging: again: TraceDataFlow —failed→ TraceDataFlowStopped
  SystematicDebugging->>role_human_partner: AskHelp: asks askHelp
  role_human_partner-->>SystematicDebugging: answers askHelp
  SystematicDebugging->>SystematicDebugging_agent: AnalyzePattern (changes.md, evidence.md, pattern.md, reproduction.md, trace.md, deepError, folder, multiComponent)
  SystematicDebugging_agent-->>SystematicDebugging: pattern.md, AnalyzePattern_rounds
  SystematicDebugging->>SystematicDebugging_agent: Deliver (architecture.md, changes.md, evidence.md, experiment.md, no-root-cause.md, pattern.md, reproduction.md, trace.md, verification.md, deepError, direction, failedFixes, fix, folder, hypothesis, hypothesisVerdict, multiComponent, request, resolution, testCommand, testFinding, tried)
  SystematicDebugging_agent-->>SystematicDebugging: Deliver_rounds, deliveredFiles, delivery, listing, missingFiles
  Note over SystematicDebugging: Hypothesis
  SystematicDebugging->>SystematicDebugging_agent: FormHypothesis (changes.md, evidence.md, pattern.md, reproduction.md, trace.md, deepError, direction, folder, help, multiComponent, request, tried)
  SystematicDebugging_agent-->>SystematicDebugging: FormHypothesis_rounds, acceptedHypothesis, acceptedHypothesisVerdict, hypothesis, hypothesisVerdict, question, testFinding
  SystematicDebugging->>SystematicDebugging_agent: TestHypothesis (experiment.md, pattern.md, reproduction.md, folder, howOften, hypothesis, tried)
  SystematicDebugging_agent-->>SystematicDebugging: experiment.md, TestHypothesis_rounds, acceptedHypothesisVerdict, experimentUndone, experimentVariables, finding, hypothesisVerdict, ruledOut, testFinding, tried
  Note over SystematicDebugging: again: FormHypothesis —failed→ FormHypothesisStopped
  Note over SystematicDebugging: again: TestHypothesis —refuted→ FormHypothesis
  Note over SystematicDebugging: again: TestHypothesis —failed→ TestHypothesisStopped
  Note over SystematicDebugging: Implementation
  SystematicDebugging->>SystematicDebugging_agent: WriteFailingTest (reproduction.md, architectureVerdict, folder, hypothesis, testCommand)
  SystematicDebugging_agent-->>SystematicDebugging: WriteFailingTest_rounds, acceptedTestCommand, question, testCommand, testExitBefore
  SystematicDebugging->>SystematicDebugging_agent: ImplementFix (pattern.md, trace.md, architectureVerdict, deepError, direction, folder, hypothesis, testCommand)
  SystematicDebugging_agent-->>SystematicDebugging: ImplementFix_rounds, acceptedChangedFiles, acceptedFix, changedFiles, fix
  SystematicDebugging->>SystematicDebugging_agent: VerifyFix (reproduction.md, verification.md, changedFiles, failedFixes, fix, fixRounds, folder, howOften, hypothesis, testCommand, tried)
  SystematicDebugging_agent-->>SystematicDebugging: verification.md, VerifyFix_rounds, brokenTests, failedFixes, finding, fixAtCause, fixRounds, fixUndone, issueResolved, issueRuns, resolution, testExitAfter, tried, unrelatedChanges
  Note over SystematicDebugging: again: WriteFailingTest —failed→ WriteFailingTestStopped
  Note over SystematicDebugging: again: ImplementFix —failed→ ImplementFixStopped
  Note over SystematicDebugging: again: VerifyFix —failed→ VerifyFixStopped
  SystematicDebugging->>SystematicDebugging_agent: HandleExternal (changes.md, evidence.md, experiment.md, no-root-cause.md, reproduction.md, trace.md, deepError, finding, folder, hypothesis, multiComponent, ruledOut, tried)
  SystematicDebugging_agent-->>SystematicDebugging: no-root-cause.md, HandleExternal_rounds, acceptedChangedFiles, changedFiles, resolution
  Note over SystematicDebugging: Architecture
  SystematicDebugging->>SystematicDebugging_agent: QuestionArchitecture (architecture.md, pattern.md, verification.md, folder, request, tried)
  SystematicDebugging_agent-->>SystematicDebugging: architecture.md, QuestionArchitecture_rounds, caseNote
  SystematicDebugging->>role_human_partner: DiscussArchitecture: asks discussArchitecture
  role_human_partner-->>SystematicDebugging: answers discussArchitecture
  Note over SystematicDebugging: again: QuestionArchitecture —failed→ QuestionArchitectureStopped
  Note over SystematicDebugging: again: QuestionArchitectureStopped —questionArchitectureStopped→ DiscussArchitecture
  Note over SystematicDebugging: again: Investigation —traced→ AnalyzePattern
  Note over SystematicDebugging: again: Investigation —reproduceStopped→ AskHelp
  Note over SystematicDebugging: again: Investigation —checkChangesStopped→ AskHelp
  Note over SystematicDebugging: again: Investigation —gatherEvidenceStopped→ AskHelp
  Note over SystematicDebugging: again: Investigation —traceDataFlowStopped→ AskHelp
  Note over SystematicDebugging: again: AskHelp —helped→ Investigation
  Note over SystematicDebugging: again: AnalyzePattern —failed→ AnalyzePatternStopped
  Note over SystematicDebugging: again: Deliver —partlyDelivered→ WriteReport
  Note over SystematicDebugging: again: Deliver —nothingAsked→ WriteReport
  Note over SystematicDebugging: again: Deliver —failed→ DeliverStopped
  Note over SystematicDebugging: again: Hypothesis —notUnderstood→ AskHelp
  Note over SystematicDebugging: again: Hypothesis —formHypothesisStopped→ AskHelp
  Note over SystematicDebugging: again: Hypothesis —testHypothesisStopped→ AskHelp
  Note over SystematicDebugging: again: AnalyzePatternStopped —analyzePatternStopped→ AskHelp
  Note over SystematicDebugging: again: DeliverStopped —deliverStopped→ WriteReport
  Note over SystematicDebugging: again: Implementation —noFailingTest→ AskHelp
  Note over SystematicDebugging: again: Implementation —verified→ Deliver
  Note over SystematicDebugging: again: Implementation —fixFailed→ Investigation
  Note over SystematicDebugging: again: Implementation —writeFailingTestStopped→ AskHelp
  Note over SystematicDebugging: again: Implementation —implementFixStopped→ AskHelp
  Note over SystematicDebugging: again: Implementation —verifyFixStopped→ AskHelp
  Note over SystematicDebugging: again: HandleExternal —externalHandled→ Deliver
  Note over SystematicDebugging: again: HandleExternal —failed→ HandleExternalStopped
  Note over SystematicDebugging: again: Architecture —refactorAgreed→ Implementation
  Note over SystematicDebugging: again: Architecture —continueAgreed→ Investigation
  Note over SystematicDebugging: again: Architecture —fixingStopped→ Deliver
  Note over SystematicDebugging: again: HandleExternalStopped —handleExternalStopped→ AskHelp
```

