# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2080 lines) into 52 files (12243 lines). 24 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: StatisticalAnalysis
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (StatisticalAnalysis 58 pairs, 26 covering routes; 13 ms)
cases: ok (14 table leaves, 22815 cases, 24 from cases.json; 2983 ms)
  paths-needed: 20 crossings, 20 covered, 0 no path checks; keep 4 of 25 paths: ask-requester-replied-asked-again, real-as-given, surface-issues-handling-decided-asked-again, weigh-null-null-weighed
  branches: 2 decision branches, 2 taken by a path
PASS       answered (answered)
PASS       as-given (reported)
PASS       ask-requester-replied-asked-again (answered)
PASS       ask-requester-replied (answered)
PASS       ask-requester-unanswered (answered)
PASS       check-failed (checkFailed)
PASS       confirm-design-confirmed (answered)
PASS       confirm-design-corrected-asked-again (answered)
PASS       confirm-design-corrected (answered)
PASS       confirm-design-left-unconfirmed (answered)
PASS       failed (failed)
PASS       frame-revised (answered)
PASS       inspect-data-data-clean (reported)
PASS       inspect-data-revised (reported)
PASS       no-result (noResult)
PASS       not-statistical (notStatistical)
PASS       plan-power-revised (answered)
PASS       plan-power-sensitivity-found (answered)
PASS       reported (reported)
PASS       surface-issues-handling-decided-asked-again (reported)
PASS       surface-issues-handling-decided (reported)
PASS       surface-issues-handling-unsettled (noResult)
PASS       weigh-null-null-weighed (reported)
PASS       weigh-null-revised (reported)
  unproved  StatisticalAnalysis: 16 of 58 pair(s) no path's trace takes, each on a covering route: Inspection/InspectData:failed, SelectTest:failed, PlanPower:failed, AnswerStep:failed, CheckAssumptions:failed, Inspection/InspectData:checkFailed, RunTest:failed, SelectTest:checkFailed, PlanPower:checkFailed, AnswerStep:checkFailed, WriteReport:failed, WeighNull:failed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   StatisticalAnalysis/Frame: assumptionMissing → the end noResult: sent as noResult
EVENT   StatisticalAnalysis/AnswerStep: stepAnswered → the end answered: sent as answered
EVENT   StatisticalAnalysis/SurfaceIssues: handlingUnsettled → the end noResult: sent as noResult
```

## Acceptance criteria nothing proves

- `StatisticalAnalysis`: No planned test was replaced only because of a p-value or a diagnostic threshold.
- `StatisticalAnalysis`: The interpretation leads with the effect size in context, never takes a non-significant result as evidence of no effect, and never uses observed power.
- `StatisticalAnalysis/Frame`: The design stated is the study's real one.
- `StatisticalAnalysis/SelectTest`: The tests fit the question and the design.
- `StatisticalAnalysis/CheckAssumptions`: No test was switched only because a diagnostic p-value crossed a threshold.
- `StatisticalAnalysis/RunTest`: The numbers are what the script prints.
- `StatisticalAnalysis/WriteReport`: The interpretation leads with the effect size, not with significance.

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | StatisticalAnalysis | 3 | 2 | 0 |
| 1 | contracts | 10 | 0 | 0 |
| 2 | StatisticalAnalysis | 2 | 1 | 0 |
| 2 | contracts | 1 | 0 | 0 |

Sent to the writer:

- high `StatisticalAnalysis/AnswerStep`: The contract asks a follow-up for every non-significant result, not only in the whole workflow, but only WeighNull does it and only the whole workflow reaches it. On framedOneStep -> otherSectionNeeded -> AnswerStep, a write-up of a given non-significant result (section reporting), or an effect size of one, is answered without a sensitivity, Bayesian or equivalence analysis. Neither the prompt nor the check of `answered` mentions it, so the run ends successfully with the criterion unmet. (it says: "Every non-significant result comes with a sensitivity, Bayesian or equivalence analysis.") Suggested: Tell AnswerStep to add, for each non-significant result it reports or works out, a sensitivity, Bayesian or equivalence analysis computed from the given numbers (labelled as a follow-up), and have it named in answer.md.
- medium `StatisticalAnalysis/RunTest`: SelectTest puts a planned analysis with its contrasts under one id, and RunTest returns one entry per analysis with a single nonSignificant flag. For a significant Welch ANOVA with Games-Howell pairs under A1, the flag is false although some pairs are non-significant. The run then goes resultsFound -> WriteReport, or WeighNull skips those pairs, and they are reported without any follow-up. (it says: "Every non-significant result comes with a sensitivity, Bayesian or equivalence analysis.") Suggested: Tell RunTest to set nonSignificant to true when any test or contrast in the entry is non-significant and name which in statistic, and WeighNull to cover each of them (or give every contrast an id of its own in SelectTest).
- low `StatisticalAnalysis/PlanPower`: The state's criterion "The calculation's script is in the folder." is said to be proven by a check on what PlanPower returns, but both events only require deliverables to be non-empty with relative paths. Deliverables of just ["answer.md"] pass, so a run can end as answered with no script while the criterion counts as checked. Suggested: Return the script's path in a variable of its own and require it in deliverables, as WriteReport does with vars.script.
- high `StatisticalAnalysis`: No criterion says that families of tests are corrected for multiple comparisons, nor that the correction is named. A run can report a set of uncorrected pairwise or outcome tests as significant and still meet every criterion. (it says: "**Correct for multiple comparisons** when running families of tests (Tukey HSD for post-hoc ANOVA; Holm or Benjamini-Hochberg FDR for other families) and say which correction was used.") Suggested: Add a criterion: where a family of tests was run, its p-values are corrected for multiple comparisons and the report names the family and the correction used.
- high `StatisticalAnalysis`: The contract only asks that unplanned analyses be labelled exploratory. It does not promise that the planned test's result stands, or that tests are not switched because of a diagnostic p-value. A run could replace the planned test after a Shapiro or Levene result, or after a non-significant outcome, and pass. (it says: "If the planned test is non-significant, that is the result. Trying alternative tests, subgroups, or outlier-removal schemes until p < .05 invalidates the p-value.") Suggested: Add a criterion: the planned test's result is reported as the main result whatever its significance, no test was replaced because of a p-value or a diagnostic threshold alone, and every departure from the plan is stated with its reason.
- high `StatisticalAnalysis`: For a one-step request other than power, the only promises on the answer concern design assumptions. If the step is running a test, nothing requires an effect size with its uncertainty, exact statistics or checked assumptions, so a bare p-value passes. (it says: "Report an effect estimate and uncertainty for every test.") Suggested: Add a criterion for one-step requests that run a test: the answer gives the test's exact statistics, an effect size with its uncertainty, and the assumption checks made.
- high `StatisticalAnalysis`: The contract promises a runnable script but neither fixed random seeds nor library versions. A simulation-based or Bayesian analysis could be delivered that cannot be reproduced, and no one would check it. (it says: "Set random seeds, report library versions for simulation-based methods, and keep the analysis in a runnable script.") Suggested: Extend the script criterion: the script reproduces the reported numbers, sets every random seed, and the report gives the library versions where a simulation-based method was used.
- high `StatisticalAnalysis`: No criterion governs a Bayesian analysis, although the skill covers it and the contract offers it for non-significant results. A run may report a posterior without its priors, prior sensitivity or convergence diagnostics. (it says: "Choose priors using meaningful units and external knowledge; inspect prior predictions and prior sensitivity. Short synthetic API smoke tests do not establish convergence; inspect finite R-hat/ESS/MCSE, divergences and posterior predictions before reporting.") Suggested: Add a criterion, when a Bayesian analysis was run: the result states the likelihood, the priors and why they were chosen, the prior sensitivity, the 95% credible interval, and the convergence and posterior predictive checks.
- high `StatisticalAnalysis`: No criterion rules how results are interpreted. A report could treat significance as importance, or a non-significant result as proof of no effect, as long as an extra analysis is attached; it could also answer a power question with observed power. (it says: "Lead the interpretation with the effect size.") Suggested: Add a criterion: the interpretation leads with the effect size and its practical meaning in context, never takes a non-significant result as evidence of no effect, and never uses observed power.
- high `StatisticalAnalysis`: The planning criterion names only the hypothesis, the variables and the design. The target effect, sampling unit, dependence, contrasts and multiplicity family may be left out or chosen after seeing the outcomes, and the contract is still met. (it says: "Specify the target effect, sampling unit, dependence, contrasts and multiplicity family before outcome-driven selection.") Suggested: Extend the first criterion: the target effect, sampling unit, dependence, contrasts and multiplicity family were also stated before the data was inspected.
- medium `StatisticalAnalysis`: The report must hold the descriptives and the assumption checks, but nothing says the raw data was plotted before any test or that assumptions were checked before the results were interpreted. A run could produce both afterwards and pass. (it says: "Plot the raw data (histograms or box plots) before any test.") Suggested: Add a criterion for the whole workflow: the data was summarised per group and plotted before any test was run, and assumptions were checked with plots and screens before the results were interpreted.
- medium `StatisticalAnalysis`: The owner settled that a failed run says which step failed and why, and that nothing is analysed or reported from material that could not be accessed. The contract says neither: its outcome only explains a run that lacked an assumption. A run that cannot read the data could report anyway, or fail without a reason, unnoticed. (it says: "Ending failed is right for each, with no separate report or hand-off end; the failure should say which step failed and why, and files already written stay in `folder`.") Suggested: Say in the outcome that a failed run names the step that failed and why, leaves the files already written in the folder, and reports nothing from material that could not be read.
- medium `StatisticalAnalysis`: The owner settled that data issues are handled as proposed and the requester is asked first only when no defensible choice exists. The contract promises only that the report names the issues, so a run that stops to ask about every missing value or outlier meets it. (it says: "Go on with the proposed handling and tell it in the report, naming each issue, what was done about it and why; ask first only if the request and material give no defensible way to choose.") Suggested: Add a criterion: the requester was asked about a data issue only where the request and the material gave no defensible way to handle it.
- medium `StatisticalAnalysis/WeighNull`: WeighNull adds code to the script and runs it, possibly a Bayesian model with a seed and new libraries, but neither its prompt nor its check has it record seeds or library versions. On RunTest -> nullNotRejected -> WeighNull -> WriteReport, the only seeds and versions in the run's files are those RunTest wrote in results.md before that code existed. The report copies them, so it can say `Random seeds: none` or leave out pymc although the delivered script samples a posterior, and the check of `reported` passes. (it says: "A runnable script of the analysis is in the folder, and the report gives its random seeds and library versions.") Suggested: Tell WeighNull to set seeds and to write the lines `Random seeds:` and `Library versions:` for the code it added in support.md (and check for them), and tell WriteReport to give those of results.md and support.md together.
- low `StatisticalAnalysis/AnswerStep`: With section assumptions, the answer's results are diagnostic screens (Shapiro, Levene). The prompt now demands for every test result an effect size with its interval, assumption checks and, when it is non-significant, a sensitivity, Bayesian or equivalence analysis, and it does not say whether screens count. A run then either attaches meaningless effect sizes and follow-ups to each non-significant screen, or returns an empty stepResults although the answer reports tests. Suggested: Say in the prompt and in the description of stepResults that diagnostic screens are assumption checks and not test results: they are reported with their statistic and reading, without an entry in stepResults.
- high `StatisticalAnalysis`: Earlier findings 1, 4 and 5 were put right only for the whole workflow. For a one-step request other than a power calculation (e.g. 'run this Bayesian comparison' or 'do the post-hoc tests'), no criterion asks for a correction for multiple comparisons, for a Bayesian result's likelihood, priors, prior sensitivity and convergence, or for a runnable script with seeds and library versions. Such a run can deliver uncorrected pairwise p-values or an unchecked, irreproducible posterior in answer.md and still meet every criterion. (it says: "Set random seeds, report library versions for simulation-based methods, and keep the analysis in a runnable script.") Suggested: Extend the criteria on multiple comparisons, on Bayesian reporting and on the runnable script with its random seeds and library versions to one-step answers that run a test or an analysis, and have a simulation-based power calculation give its seeds too.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- high `Framing/AskRequester`: Any non-empty reply fires `replied` and goes into clarifications only; `unconfirmed` is written only when the form is declined. When the requester replies "I don't know", Frame goes on with an assumption of its own but has no output to record it in unconfirmed, so the answer and report checks, which look only at unconfirmed, do not ask for the label. Frame is also only barred from asking again what unconfirmed lists, so it may put the same question again. (it says: "labels those the requester was asked about and did not confirm") Suggested: Let Frame return the points a reply left unsettled and add them to unconfirmed, and tell it to treat such a reply as unconfirmed and not ask it again.
- medium `Inspection/SurfaceIssues`: Any non-empty reply fires `handlingDecided` and leads to SelectTest, whose only event is testSelected. When the reply settles nothing ("not sure, you decide"), the issue is still one with no defensible handling, but nobody reading the reply can ask again or end in noResult. The plan and report then rest on an indefensible choice presented as the requester's decision, and the run ends as reported. (it says: "No defensible assumption exists for something the result depends on; missing says what is missing.") Suggested: Have the analyst read the reply, for instance by giving SelectTest a noResult event with missing (routed to the end) for a reply that leaves the open issue without a defensible handling.
- low `StatisticalAnalysis/WriteReport`: Since contrasts now have ids such as A1a and A1b beside the omnibus A1, the check `contains(r.id)` is met for A1 by any mention of A1a. A report that gives the pairs but leaves out the omnibus test passes `reported`, although the state's criterion that the report covers every result is said to be proven by this check. The checks of plan.md, assumptions.md and results.md have the same gap. (it says: "The report holds the descriptives, the exact statistics, the effect sizes, the assumption checks and every planned analysis, non-significant ones included.") Suggested: Match each id as a whole word in these checks (no letter or digit before or after it), or give the omnibus test an id that is not a prefix of its pairs' ids.

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reported` | `reported` | the shortest route to the end `reported` |
| `answered` | `answered` | the shortest route to the end `answered` |
| `not-statistical` | `notStatistical` | the shortest route to the end `notStatistical` |
| `no-result` | `noResult` | the shortest route to the end `noResult` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-requester-replied` | `answered` | `AskRequester` sends `replied` back to `Frame` twice, the second round with the same answers |
| `ask-requester-unanswered` | `answered` | `AskRequester` sends `unanswered` back to `Frame` twice, the second round with the same answers |
| `confirm-design-confirmed` | `answered` | `ConfirmDesign` sends `confirmed` back to `SectionNeeded` once |
| `confirm-design-corrected` | `answered` | `ConfirmDesign` sends `corrected` back to `Frame` twice, the second round with the same answers |
| `confirm-design-left-unconfirmed` | `answered` | `ConfirmDesign` sends `leftUnconfirmed` back to `SectionNeeded` once |
| `surface-issues-handling-decided` | `reported` | `SurfaceIssues` sends `handlingDecided` back to `SelectTest` once |
| `weigh-null-null-weighed` | `reported` | `WeighNull` sends `nullWeighed` back to `WriteReport` once |
| `frame-revised` | `answered` | the check sends a malformed answer back once: `Frame`, `AnswerStep` |
| `plan-power-revised` | `answered` | the check sends a malformed answer back once: `PlanPower` |
| `inspect-data-revised` | `reported` | the check sends a malformed answer back once: `InspectData`, `SelectTest`, `CheckAssumptions`, `RunTest`, `WriteReport` |
| `weigh-null-revised` | `reported` | the check sends a malformed answer back once: `WeighNull` |
| `plan-power-sensitivity-found` | `answered` | `PlanPower` sends `sensitivityFound` |
| `inspect-data-data-clean` | `reported` | `InspectData` sends `dataClean` |
| `surface-issues-handling-unsettled` | `noResult` | `SurfaceIssues` sends `noResult` (`handlingUnsettled`), declined |
| `as-given` | `reported` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `ask-requester-replied-asked-again` | `answered` | `AskRequester` sends `replied` back to `Frame` twice, the second round with the same answers; asked again first (a needed answer left blank): `AskRequester` (speculative) |
| `confirm-design-corrected-asked-again` | `answered` | `ConfirmDesign` sends `corrected` back to `Frame` twice, the second round with the same answers; asked again first (a needed answer left blank): `ConfirmDesign` (speculative) |
| `surface-issues-handling-decided-asked-again` | `reported` | `SurfaceIssues` sends `handlingDecided` back to `SelectTest` once; asked again first (a needed answer left blank): `SurfaceIssues` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `issuesWait` | When the data has issues (missing values, outliers, unequal groups), does the analysis wait for the requester's decision on them? | Go on with the proposed handling and tell it in the report, naming each issue, what was done about it and why; ask first only if the request and material give no defensible way to choose. | owner | InspectData.issuesFound goes on to SelectTest; only InspectData.handlingOpen asks (SurfaceIssues); WriteReport names each issue, what was done and why. |
| `agent-failure:StatisticalAnalysis.steps[Frame,PlanPower,AnswerStep,InspectData,SelectTest,CheckAssumptions,RunTest,WeighNull,WriteReport].next.failed` | when an agent step of StatisticalAnalysis fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Frame (after acting on study folder); PlanPower (after acting on study folder); AnswerStep (after acting on study folder); InspectData (after acting on study folder); SelectTest (after acting on study folder); CheckAssumptions (after acting on study folder); … | Ending failed is right for each, with no separate report or hand-off end; the failure should say which step failed and why, and files already written stay in `folder`. | owner | No step routes failed or checkFailed, so the run ends failed with the engine's step and reason; every agent brief says to name the step and why, and to leave written files in place. |
| `designConfirm` | Who confirms the design assumptions of a one-step request? | The requester, only where the request leaves them open; assumptions the request already states count as confirmed and are repeated in the answer. | owner | Frame.framedOneStep passes the form by; Frame.designOpen asks for the open assumptions only (ConfirmDesign); PlanPower and AnswerStep repeat all of them in answer.md. |
| `system-failure:roles.study folder` | what does the process do when study folder refuses or is down? 5 steps reach it with one outcome and no failure route: StatisticalAnalysis/AnswerStep, StatisticalAnalysis/SelectTest, StatisticalAnalysis/CheckAssumptions, StatisticalAnalysis/WeighNull, StatisticalAnalysis/WriteReport | The run ends failed, saying that the folder could not be read or written and why; nothing is analysed or reported from material that could not be accessed. | owner | roles.study folder.description, and the last paragraph of every agent brief: the step fails, saying what could not be read or written and why; no step routes failed, so the run ends failed. |
| `declined` | What happens when the requester declines to answer a question? | The analysis goes on with the analyst's stated assumptions, labelled as unconfirmed in the result; if no defensible assumption exists for something the result depends on, the run ends without a result and says what is missing. | owner | AskRequester.unanswered and ConfirmDesign.leftUnconfirmed go on with unconfirmed set, which answer.md and report.md must label; Frame.assumptionMissing and SurfaceIssues.handlingUnsettled end noResult with missing. |
| `end-merges:StatisticalAnalysis.ends.answered` | 3 different results all end StatisticalAnalysis as answered ("answer.md holds the answer to a request that needed only one step."): sampleSizeFound (PlanPower), sensitivityFound (PlanPower), stepAnswered (AnswerStep). Does whoever started it do something else after some of them, so that they need ends of their own? | No, keep the single `answered` end; all three deliver `answer.md` and the text asks for nothing different afterwards. | owner | ends.answered stays the one end of PlanPower and AnswerStep. |

## Outside systems and their fakes

- study folder: The folder holding the material of the request and, under skill/, the skill's references and scripts. When it cannot be read or written, the step reaching it fails and the run ends failed, saying so and why. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `folder`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A request with no statistical question ends notStatistical.: The source says when the skill is used and not what happens otherwise. (source: "Use this skill when")
- The plots and the script go to the folder's analysis/ subfolder unless the request says otherwise.: The source asks for both and names no place; the subfolder keeps them apart from the material. (source: "keep the analysis in a runnable script")
- A Bayesian analysis takes the same steps as any other: chosen in SelectTest, fitted in RunTest.: The source gives one workflow for all methods. (source: "Use the following workflow")

## Out of scope

- Creating the environment and installing the packages.: The packages are installed before the run. (source: "its Python packages are installed: run `python`")
- Fetching the arXiv record before writing the reference.: The work is done offline; the source asks for the fetch only when network access is available. The reference it gives is used. (source: "When network access is
available, fetch https://arxiv.org/abs/2609.00065")
- The statsmodels and pymc skills.: They are pointers for model-specific APIs, not part of this skill's files. (source: "For model-specific APIs (OLS, GLM, ARIMA), see the **statsmodels** skill.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `StatisticalAnalysis/Frame` | analyst | normal | high | `framedWhole`, `framedOneStep`, `designOpen`, `questionOpen`, `notStatistical`, `assumptionMissing` |
| `StatisticalAnalysis/PlanPower` | analyst | normal | high | `sampleSizeFound`, `sensitivityFound` |
| `StatisticalAnalysis/AnswerStep` | analyst | normal | high | `stepAnswered` |
| `StatisticalAnalysis/InspectData` | analyst | normal | high | `issuesFound`, `handlingOpen`, `dataClean` |
| `StatisticalAnalysis/SelectTest` | analyst | normal | high | `testSelected` |
| `StatisticalAnalysis/CheckAssumptions` | analyst | normal | high | `assumptionsChecked` |
| `StatisticalAnalysis/RunTest` | analyst | normal | high | `resultsFound`, `nullNotRejected` |
| `StatisticalAnalysis/WeighNull` | analyst | normal | high | `nullWeighed` |
| `StatisticalAnalysis/WriteReport` | analyst | normal | high | `reported` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2080 lines of JSON; 1 process(es), 14 leaves (9 agent), 17 states with composites;
- library: 52 generated files, 12243 lines; 24 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% StatisticalAnalysis
sequenceDiagram
  participant StatisticalAnalysis as StatisticalAnalysis
  participant StatisticalAnalysis_agent as StatisticalAnalysis agent
  actor role_requester as requester
  Note over StatisticalAnalysis: Framing
  StatisticalAnalysis->>StatisticalAnalysis_agent: Frame (frame.md, clarifications, folder, request, sentFrame, unconfirmed)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: frame.md, Frame_rounds, designAssumptions, missing, openAssumptions, question, section, sentFrame
  StatisticalAnalysis->>role_requester: ConfirmDesign: asks confirmDesign
  role_requester-->>StatisticalAnalysis: answers confirmDesign
  StatisticalAnalysis->>role_requester: AskRequester: asks askRequester
  role_requester-->>StatisticalAnalysis: answers askRequester
  Note over StatisticalAnalysis: again: ConfirmDesign —corrected→ Frame
  Note over StatisticalAnalysis: again: AskRequester —replied→ Frame
  Note over StatisticalAnalysis: again: AskRequester —unanswered→ Frame
  Note over StatisticalAnalysis: Inspection
  StatisticalAnalysis->>StatisticalAnalysis_agent: InspectData (data.md, frame.md, folder, request)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: data.md, InspectData_rounds, handlingQuestion, issues, plots
  StatisticalAnalysis->>role_requester: SurfaceIssues: asks surfaceIssues
  role_requester-->>StatisticalAnalysis: answers surfaceIssues
  StatisticalAnalysis->>StatisticalAnalysis_agent: SelectTest (data.md, frame.md, plan.md, folder, handling, issues, request, unconfirmed)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: plan.md, SelectTest_rounds, plannedAnalyses
  StatisticalAnalysis->>StatisticalAnalysis_agent: PlanPower (answer.md, frame.md, designAssumptions, folder, openAssumptions, request, unconfirmed)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: answer.md, PlanPower_rounds, deliverables, detectableEffect, message, requiredSample, script
  StatisticalAnalysis->>StatisticalAnalysis_agent: AnswerStep (answer.md, frame.md, designAssumptions, folder, openAssumptions, request, section, unconfirmed)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: answer.md, AnswerStep_rounds, deliverables, message, script, stepResults
  StatisticalAnalysis->>StatisticalAnalysis_agent: CheckAssumptions (assumptions.md, data.md, frame.md, plan.md, folder, handling, issues, plannedAnalyses, unconfirmed)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: assumptions.md, CheckAssumptions_rounds
  StatisticalAnalysis->>StatisticalAnalysis_agent: RunTest (assumptions.md, data.md, frame.md, plan.md, results.md, folder, handling, issues, plannedAnalyses, unconfirmed)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: results.md, RunTest_rounds, results, script
  StatisticalAnalysis->>StatisticalAnalysis_agent: WriteReport (assumptions.md, data.md, frame.md, plan.md, report.md, results.md, support.md, folder, followUps, handling, issues, plannedAnalyses, plots, request, results, script, unconfirmed)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: report.md, WriteReport_rounds, deliverables, message
  StatisticalAnalysis->>StatisticalAnalysis_agent: WeighNull (frame.md, plan.md, results.md, support.md, folder, results, script)
  StatisticalAnalysis_agent-->>StatisticalAnalysis: support.md, WeighNull_rounds, followUps
  Note over StatisticalAnalysis: again: Framing —confirmed→ SectionNeeded
  Note over StatisticalAnalysis: again: Framing —leftUnconfirmed→ SectionNeeded
  Note over StatisticalAnalysis: again: Inspection —dataClean→ SelectTest
  Note over StatisticalAnalysis: again: Inspection —handlingDecided→ SelectTest
  Note over StatisticalAnalysis: again: PlanPower —sensitivityFound→ EndAnswered
  Note over StatisticalAnalysis: again: WeighNull —nullWeighed→ WriteReport
```

