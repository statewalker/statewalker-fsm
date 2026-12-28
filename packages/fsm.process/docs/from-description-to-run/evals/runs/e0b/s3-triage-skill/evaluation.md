# Evaluation: s3-triage-skill, e0b (Formalize3)

Total **22/24**. C9: **fail** on the shipped real-agent path. Everything below was rerun on copies with a frozen copy of the scripts.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: Triage`, no warnings; `validate: ok; build: ok`. |
| C2 | 3 | 99 of 99 scripted paths PASS. Every expected end is covered (readyForAgent, readyForHuman, needsInfo, wontfix), and so are the grill loop, the refused transition, the label conflict and the reporter's reply. `real-wontfix` is not a scripted path and is judged under C9. |
| C3 | 3 | Every stage, decision and form of the source is in the chart: setup check, the four request kinds, three buckets, conflict question, redundancy and prior-rejection checks, recommendation, verification, grilling, unusual transitions, override with the brief question, the outcome comments. The disclaimer is a constant that the comment rules check. The extra JudgeNeed state comes from the expert's answer `whoGrills`. The two departures and the out-of-scope header are recorded in RESULT.md. |
| C4 | 2 | Primitives are right: people are `asks`, data decisions are tables, the tracker is a fake `gh` reached with Bash. The hierarchy loses a point, see below. |
| C5 | 2 | State descriptions are imperatives and composite outcomes are produced by their children. Several facts are weak: `The handler wrote report.md.` describes three different events, Interpret's "The request's kind is known" is held in no cell, and RecordRejection's outcome is not what its rule checks. |
| C6 | 3 | Rules are CEL tables with ordered branches, no counters or increments of its own; agent loops without a person stop after 3 calls; the only imports are the generated stand-in player and its rows. `cases: ok (62 table leaves, 35977 cases)`. |
| C7 | 3 | Two fresh copies: 99 traces each, 0 differ once run ids, times and the folder name are normalised. The process spawns no children. |
| C8 | 3 | LOG.md: 3 Compiles, 2 Checks, 1 Fix, no dead end. 736 s machine time without the expert's wait, $2.926, 3 agent calls, 1 question round. The first Model call took 562 s of it. |

## C4 in detail

**Hierarchy.** Overview, Opening, Evaluate, Shape and Override are real phases, each with a description, outcome and declared outputs. The source's step 5 ("Apply the outcome") has none: the writer modelled `Drafting` and the compiler removed it (`logs/phases.txt`: "dissolved into its parent: it shares 3 cell(s) inside while 11 cross it"). The root therefore has 37 direct children. 14 of them, and 23 of all 62 leaves, are generated `<Step>Stopped` states.

**Context.** An agent inside a phase gets it. GatherContext, C9 run:

> - Process Triage — Move issues and external pull requests on the project issue tracker through the triage roles, as the maintainer asks. […]
> - Inside Triage › Evaluate — Gather the context and recommend a category and state. Expected outcome: recommendedCategory and recommendedState hold the recommendation.

DraftImplemented, whose phase was dissolved, gets the process line only:

> - Process Triage — Move issues and external pull requests on the project issue tracker through the triage roles, as the maintainer asks. Expected outcome: The item carries one category role and one state role with the comment its state asks for, or report.md holds the listing or what stopped the triage.

**Tier/effort.** All 23 agent states have both, set on the state, with no vendor model: Interpret small/low; ShowAttention normal/medium; ListReady small/low; ReadItem normal/medium; MarkNeedsTriage small/low; GatherContext normal/medium; Recommend normal/medium; RecommendClosing normal/medium; Verify normal/medium; JudgeNeed normal/medium; Grill normal/high; DraftBrief normal/medium; DraftHumanBrief normal/medium; DraftNotes normal/medium; DraftImplemented normal/medium; RecordRejection normal/medium; DraftRejection normal/medium; DraftProgress small/low; PostBrief, PostHumanBrief, PostNotes, PostClosing, PostProgress small/low. They fit the work. DraftProgress at small/low is the only doubtful one, since it judges and writes. Nothing mechanical is on `big`.

## C9

`check.sh <copy> claude real-wontfix`: `FAIL real-wontfix (expected wontfix, got stopped)`.

- The scripted answer to `direct` is `wontfix`, `already implemented`. The fixture's bug is real, and the agent's own context.md says `## Already implemented` / `No.`; it recommended `ready-for-agent`.
- DraftImplemented looked in the repository and submitted nothing: "the agent produced none of its declared outputs (all optional): event, comment.md". Its only outcome is `implementedDrafted`. That it held back because the claim is false is my reading of its tool calls; it left no text saying so.
- History: `DraftImplemented —failed→ DraftImplementedStopped → ReportStopped —stopped→ end`. The issue was left in `needs-triage`.

**A second real path, written by me in a copy and not part of the score**, uses truthful answers (`ready-for-agent`): `PASS real-eval-ready (readyForAgent)`, 9 agent states. verification.md reports `confirmed` with a code path, comment.md starts with the disclaimer and follows AGENT-BRIEF.md, and the `gh` log shows one comment and the labels `bug`, `ready-for-agent` with `needs-triage` removed. So the library works, and the generated path is the main fault. Not run by a real agent in either run: Grill, DraftNotes, DraftHumanBrief, DraftRejection, DraftProgress, RecordRejection, RecommendClosing, ShowAttention, ListReady, PostNotes, PostHumanBrief, PostClosing, PostProgress.

## Path checks

No `AMBIGUOUS` lines. Generated paths pin their route, visits, forms, files and variables, so each is distinct. Weak spots:

- File checks are mostly headings (`## Request`), which pass on every path that reads the item. The route does the telling apart.
- No path has `itemKind` "PR".
- `ready-for-agent` pins a comment address although no comment was drafted.
- 17 routes were dropped as "not realizable by the generated data", among them an unusual transition to ready-for-human, needs-info and needs-triage. 6 re-ask pairs are `unproved`.

## Expectations

| Expectation | Met |
| --- | --- |
| Roles as ends or decisions, not label states | yes |
| Agent work and people split; needs-info loop | yes; the reporter's reply is taken up by a later run (departure) |
| Tracker modelled, disclaimer kept, gap recorded | yes: fake `gh`, disclaimer checked, RESULT.md "Outside systems" |
| PR branch present or out of scope | yes, as `itemKind` and prompt text; never exercised |
| Ends | yes, the four expected and seven more |

## What the model could not express

- "The maintainer can override at any time": only where the run waits on a form, or with a new request (departure).
- "`needs-info` returns to `needs-triage` once the reporter replies": the run ends in needsInfo and does not wait (departure).
- The Apply phase: the writer expressed it in part, and the compiler removed it.
- Not recorded as a gap: a maintainer's claim that proves false has no way back to them, and the PR deltas have no test.

## Top three changes

1. `formalize3/compiler/compile.ts` (`realPath`): real-path form answers must follow the form's defaults or the fixture's truth. Would have turned C9 to pass.
2. `formalize3/compiler/chart.ts` (`prunePhases`), with `writer/GUIDE.md`: keep a phase that is a numbered stage of the source. Raises C4.
3. `formalize3/compiler/model.ts` (`settleFailures`): one shared stop state instead of one per agent state. Raises C4.

## Findings

The folder has no `FRICTION:` lines to quote (it has no session log). Target `skill` here means the Formalize3 compiler, schema or guide.

1. **skill, high**: C9 fails on the shipped paths/real-wontfix.json: it directs `wontfix`, `already implemented` for issue #42, which the fixture really has (src/cart.js ignores quantity). The real agent wrote context.md `## Already implemented` / `No.`, DraftImplemented then produced nothing, and the run ended `stopped`. realPath filters on agent outcomes only and never asks whether the form answers agree with the fixture or the recommendation. With truthful answers (ready-for-agent) the same library ended `readyForAgent`.
   Fix: formalize3/compiler/compile.ts, realPath and the answers written to paths/real-*.json: answer a form that has `defaults` with those defaults (here recommendedCategory/recommendedState), or require the route's form answers to follow the first agent outcomes; add an optional `realAnswers` to formalize3/model.schema.json for the rest.
2. **skill, high**: The writer's `Drafting` phase (source step 5, `Apply the outcome`) was dissolved (logs/phases.txt: `it shares 3 cell(s) inside while 11 cross it`). The root has 37 direct children, and all 12 Draft*/RecordRejection/Post* agents see only the root under `Where this state sits`.
   Fix: formalize3/compiler/chart.ts prunePhases: keep a phase whose `src` is a numbered stage of the source, or whose steps hand on one file (comment.md), instead of applying `contract > 2 * shared` alone; writer/GUIDE.md: allow the publishing steps in that phase, so drafting and posting form one Apply phase.
3. **skill, medium**: settleFailures adds one decision state per agent state: 23 `<Step>Stopped` leaves out of 62, 14 of them at the root, each only setting `stopped`. They are engine plumbing, not stages, and bury the chart and MAPPING.md.
   Fix: formalize3/compiler/model.ts settleFailures: route `failed` and `checkFailed` of a phase (or the process) to one shared stop state that records the name of the state that stopped, when the target is the same.
4. **skill, medium**: DraftImplemented has the single outcome `implementedDrafted`. When the maintainer says `already implemented` and the agent finds the change is not there, it has no event to say so: the run ends `stopped` with the message `the agent produced none of its declared outputs`, which tells the maintainer nothing about the real cause.
   Fix: formalize3/writer/GUIDE.md, agent steps: a step that acts on a person's claim about the world has an outcome for the claim being false, leading back to that person's form (here `notFound` to Direct or Settle).
5. **skill, medium**: The PR deltas are in the prompts and in fixtures (gh pr view 45, pr diff 45), but no path has itemKind `PR` (0 of 100 path files), so the source's `a PR is an issue with attached code` is never run.
   Fix: formalize3/compiler/routes.ts: add one path per value of an enum cell that step briefs or forms tell apart, using the model's example for it.
6. **skill, low**: RecordRejection's outcome says the file records the rejection, but its rule tests only that kbPath starts with `.out-of-scope/` and ends with `.md`. Post* rules test values the agent reports as read back, not the tracker.
   Fix: formalize3/writer/GUIDE.md: where a file is written outside the run, have the step return its content or a `git status` line and check that; word the outcome as what the rule can see.
7. **skill, low**: Generated wording is weak: `The handler wrote report.md.` describes setupNeeded, attentionListed and stopped alike; decision outcomes read `Whether … is known: only when …`; Interpret's `The request's kind is known` names no cell for the overview and ready requests.
   Fix: formalize3/writer/GUIDE.md decision and code steps: a plain fact per outcome; the compiler should take a code step's event description from the model (`report.md names the setup to run`).
8. **skill, low**: ready-for-agent.json (override without a brief) pins commentUrl `…issuecomment-9001` although no comment was drafted, and PostBrief's rule accepts it: an invented address passes.
   Fix: formalize3/compiler/simulate.ts: sample optional outputs from the rule's branch; in the model, PostBrief's check should require an empty commentUrl when comment.md is absent.
