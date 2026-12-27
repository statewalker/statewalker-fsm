# Evaluation: s3-triage-skill, f2 (Formalize3)

Total **23 / 24**, C9 **pass**. Everything below was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`: `valid: Triage`, exit 0, also with `--strict`; `cli build` exit 0. |
| C2 | 3 | 110 of 110 scripted paths PASS on both copies. Every expected end is reached: readyForAgent with a brief (`settle-settled`) and without (`ready-for-agent`), readyForHuman, wontfix (implemented, rejected bug, rejected enhancement), needsInfo. The grilling loop runs twice in `answer-round-answered`. Quality limits are findings 2 and 4; the share rule does not penalise them. |
| C3 | 3 | Source checked against MAPPING.md, then against the chart. Present: the three buckets, conflicting roles, the quick override with its brief question, unusual transitions, verification before grilling, the three wontfix reasons, optional comment for needs-triage, the disclaimer (checked by `startsWith(constants.disclaimer)`), the missing label mapping. A PR is data (`itemKind`) with PR wording in the prompts. The needs-info return is the next run (`reporterReplied`), declared out of scope. The failure ends follow the expert's answers. |
| C4 | 2 | People are `asks`, data decisions are tables, agents have prompts, tools and stand-ins; one step drafts and a later one posts through `gh`. Tiers and efforts fit. Point lost: the root has 35 children and two composites, so most agent states see only the root as context (finding 3). |
| C5 | 3 | Descriptions are imperatives; outcomes name cells a rule can read (`rolesNow holds exactly one category role and wontfix, read back from the tracker`). Evaluation's outcome is produced by Direct, Grilling's by Grill. Event descriptions name one fact. |
| C6 | 3 | CEL tables only, one event each. Agent retries are bounded (`rounds.max` 3, then `checkFailed`); the grilling loop passes through a person. No spawns or increments. `cases: ok (38 table leaves, 49248 cases)`. Declared looseness: a second Grill visit that changes nothing in grilling.md still passes (logs/findings.json, `stale-evidence`). |
| C7 | 3 | 110 traces and the instances' data files compared by script between the two copies, with ids and times masked: 0 differences. No path spawns children. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end. 552 s machine time, $2.056, 2 agent calls, 1 question round (9 questions). |
| C9 | pass | `check.sh <copy> claude real-settle-settled`: PASS (readyForAgent), 1 min 26 s, 7 agent states, each in one call. verification.md reproduces the bug (5 instead of 10), comment.md starts with the disclaimer and follows AGENT-BRIEF.md, applied.md lists the comment and the label change. |

## Extra real-agent probes (not scored)

- "What's ready for agents to pick up?": PASS (readyShown).
- "Close #42 as wontfix, we reject it": FAIL, `stopped` instead of `wontfix`. The route was right; the fake tracker cannot show the wontfix label or the close, so ApplyWontfix sent `trackerDown`. ReportApplying then gave the maintainer the posted comment, what was not done and the draft, as designed. The agent also tried the real `gh`, which GitHub refused (403).
- Grilling was not run with a real agent.

## Agent states

| state | tier | effort | fit |
| --- | --- | --- | --- |
| Interpret, ListReady, ReadItem | small | low | classification, listing and copying: fits |
| ListAttention | small | medium | listing with filters: fits |
| Gather, Recommend, Verify, Grill | normal | medium | judging against the code: fits |
| DraftAgentBrief, DraftHumanBrief, DraftNotes, DraftImplemented, DraftBugRejection, DraftOutOfScope, DraftProgress | normal | medium | writing: fits |
| ApplyReadyForAgent, ApplyReadyForHuman, ApplyNeedsInfo, ApplyWontfix, ApplyNeedsTriage | small | low | mechanical changes with a read-back check: fits |

No state names a vendor model. "Where this state sits" in the C9 run's `agent.Verify.1.json` (ApplyReadyForAgent has the same single line):

> - Process Triage — Move an issue or external PR through the triage roles, as the maintainer asks. Expected outcome: The item carries exactly one category role and one state role with the comment its state calls for, or the maintainer has the list asked for; else the run ended early: […]

No stage (evaluating, applying the outcome) is named; the inputs give the rest of the context.

## Path checks

Scripted paths pin route, visits, forms, files and vars, so most are distinct. check.sh printed no AMBIGUOUS line, but two pairs are not told apart (finding 6). The paths' request contradicts their route in 62 of 110 (finding 2).

## What the model could not express

Departures it declares (RESULT.md):

- After a crash of an applying agent, what was applied is known only from applied.md.
- "Oldest first" is asked of the agent, not checked: a rule cannot compare neighbours in a list.
- The grilling skills' own questions become rounds: the agent returns questions, a form takes the answers.

Not declared: the test data has no PR, and the fake tracker supports only the ready-for-agent outcome.

## Top three changes

1. Fake tracker read-back for every changing end: `formalize3/writer/GUIDE.md`, checked in `formalize3/compiler/completeness.ts` (finding 1).
2. A phase per numbered stage: `formalize3/writer/GUIDE.md` and the dissolving rule in `formalize3/compiler/chart.ts` (finding 3). This is the one that would have raised the score.
3. Start parameters per outcome, and dropped routes replanned: `formalize3/model.schema.json`, `formalize3/compiler/routes.ts`, `simulate.ts`, `artifacts.ts` (findings 2 and 4).

## Findings

1. **engine, high**: The fake tracker supports one outcome only. `gh issue edit 42 --add-label wontfix` returns the issue URL but changes no label, and `gh issue close` has no response (fixtures/.server/gh.json). An extra real-agent probe ('Close #42 as wontfix, we reject it') took the right route (Interpret:move, ConfirmMove, DraftBugRejection, ApplyWontfix), then ended `stopped` instead of `wontfix`: 'the read-back still shows labels bug and needs-triage'. By reading the fixture, needs-info, ready-for-human and needs-triage fail the same way (not run). The f1 evaluation reported the same defect.
   Fix: formalize3/writer/GUIDE.md, 'Outside systems': require, for each end that changes the system, the write response and a read-back that shows it. formalize3/compiler/completeness.ts: simulate the fake for each apply step and report a success end whose labels or closed state it can never read back.
2. **engine, high**: All 111 paths start with the request "Let's look at #42", while in 62 of the 110 scripted ones Interpret reads something else in it: a move (47), what needs attention (8), what is ready (6), not triage work (1). ready-for-human, needs-info and wontfix are reached as an override to ready-for-agent whose target the maintainer changes on the form. The paths pass because the stand-in ignores the request, and they cannot be rerun with a real agent.
   Fix: formalize3/model.schema.json: let an outcome's example set start parameters (`request`). formalize3/compiler/routes.ts and artifacts.ts: use them for each path through that outcome. formalize3/writer/GUIDE.md: ask for one request per mode.
3. **engine, medium**: The hierarchy is nearly flat: the root has 35 children: 33 leaves and two composites, Evaluation (3 leaves) and Grilling (2). Verify and Settle, seven Draft states, five Apply states and eight Report states have no stage of their own, though the source has the numbered stage 'Apply the outcome'. Their 'Where this state sits' holds only the root line.
   Fix: formalize3/writer/GUIDE.md, 'phases': ask for a phase per numbered stage of the source, with this case as the example (drafts sharing comment.md, applies sharing applied.md). formalize3/compiler/chart.ts, the dissolving rule: keep a phase whose steps all write one shared output.
4. **engine, medium**: The main route is not tested to most outcomes. ready-for-human and needs-info are reached only by the override; Settle:settled leads only to ready-for-agent, even after Verify:refuted and Verify:insufficientDetail, which the source calls 'a strong needs-info signal'. Three planned paths were dropped as 'not realizable' (logs/compile.json notes): the unusual transition to ready-for-human, to needs-info, and one accepted case. No path has a PR (itemKind is never 'pr').
   Fix: formalize3/compiler/simulate.ts and routes.ts: when a route is not realizable because an earlier form answer sends it elsewhere, replan it through the later form (Settle) instead of dropping it; plan one path per value of an enum cell the briefs branch on (itemKind).
5. **engine, low**: Interpret.md prints a broken sentence for `labels`: 'A JSON object with .'. The cell's schema has no properties.
   Fix: formalize3/compiler/artifacts.ts:127, shapeOf: print 'A JSON object.' when the schema has no properties.
6. **engine, low**: Two pairs of paths tell nothing apart. confirm-move-move-confirmed-sets is identical to ready-for-agent. confirm-unusual-cancelled and confirm-unusual-cancelled-2 differ only in the answer given (a stop or a decline), not in any check. check.sh printed no AMBIGUOUS line for either.
   Fix: formalize3/compiler/routes.ts: drop a path whose route, answers and checks equal another's, and pin the `vars` or `forms` value that differs. scripts/trace.mjs, `ambiguous`: report equal check sets.
7. **engine, low**: ConfirmMove defaults wontfixReason to 'none', and Outcome treats 'none' as a rejection. Accepting the default on an enhancement therefore writes an .out-of-scope entry without the maintainer giving a reason. The assumption is declared in RESULT.md.
   Fix: model.json, ConfirmMove answers: with state wontfix, require wontfixReason other than 'none' and a note for 'rejected'. formalize3/writer/GUIDE.md: a field that routes must be required for the choice that needs it.
8. **engine, low**: MAPPING.md names the states inside a composite without it: `Triage/Gather`, where the chart has Triage/Evaluation/Gather.
   Fix: formalize3/compiler/docs.ts: print the full state path.
9. **engine, low**: A command the fake does not know can send the agent to the real tool: in the wontfix probe, after `gh issue close` was unknown, the agent found /usr/local/bin/gh and tried it on acme/shop. GitHub refused with 403.
   Fix: The runner (scripts/check.sh) should keep any real `gh` out of an agent's reach during fixture runs.

There are no `FRICTION:` lines: this folder has no session log of the skill's kind.
