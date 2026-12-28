# Evaluation: s3-triage-skill, run f6 (Formalize3)

**Total 22 / 24. C9: pass.** The work folder is the output of the Formalize3 compiler from one `model.json`. Everything was rerun on fresh copies with a frozen copy of the scripts. An extra real-agent path for a pull request, added by the evaluator, failed (finding 1); it is not C9.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: Triage`, no warning. `cli build` prints the hash, exit 0. |
| C2 | 3 | 98 of 98 scripted paths `PASS` on both copies, no `AMBIGUOUS` line. Every expected end and loop has a path. |
| C3 | 2 | All stages, decisions, persons and loops of the source are there. One rule can be broken: an already implemented request found after `Gather` is recorded as rejected (finding 2). |
| C4 | 3 | Forms for the maintainer, CEL tables for the decisions, agents with the tools they need, draft before post. Tiers fit (below). |
| C5 | 2 | The end `workStopped` promises that `failureReport` "says why". In the PR run it gave the check's text and not the tracker's refusal (finding 3). Other descriptions, outcomes and events hold. |
| C6 | 3 | Tables read declared cells and send one event; layer 2 ran 47,344 cases clean. Every agent loop stops at 3 calls; the other loops pass through a person. No spawns, no handlers beyond the stand-ins. |
| C7 | 3 | The 98 traces (end, steps) and 140 run files and logs compared are identical on both copies once run ids and home paths are normalised. The process spawns no children. |
| C8 | 3 | `LOG.md`: 3 `Compile`, 2 `Check`, no dead end. 847 s of machine time without the expert's wait, $3.143, 3 agent calls, 1 question round. |
| C9 | pass | `check.sh <copy> claude real-as-given`: `PASS real-as-given (readyForAgent)`, 8 agent states, 94 s. |

## Expectations

| expectation | result |
| --- | --- |
| Roles are ends or decisions, not label states | met: five role ends; `StartState`, `Transition` and `Outcome` decide. The five publishing steps are one per role, near copies of each other |
| Agent work: categorise, verify, brief | met: `Identify`, `Recommend`, `Verify`, `DraftAgentBrief`, `DraftHumanBrief` |
| People: the maintainer; the reporter's answers | met: 8 forms. The reporter's reply ends the run at `needsInfo`; a later run takes `StartState:reporterBack`. Declared out of scope with its reason |
| Outside systems modelled, the gap recorded | met: the tracker is reached by agents through `gh`, with a fake; the disclaimer is checked on every `comment.md` |
| The PR branch | met in the chart (`itemKind`, "for a PR" in the briefs), but **never tested**: finding 1 |
| Ends: ready-for-agent, ready-for-human, wontfix, needs-info | met, each with passing paths |

## C9: the real run

Route: Interpret, Identify, BeginTriage, Gather, Recommend, Direct, Verify, Settle, DraftAgentBrief, PublishForAgent. The files meet their outcomes:

- `context.md` has the five sections, says where it looked for an existing implementation, and names `dark-mode.md` as the only prior rejection.
- `verification.md` reproduces the bug (99.9 for 90) and gives the code path.
- `comment.md` starts with the disclaimer and follows the structure of the brief guide.
- The fake's log shows the comment posted, `bug` and `ready-for-agent` added and `needs-triage` removed.

`real-as-given` takes no agent loop. The evaluator's extra path did (`Grill` twice): `grilling.md` held the decisions, and `GLOSSARY.md` was updated in the repository.

### The extra PR path

Request "Let us look at #57", ready-for-human, with one round of grilling. It gave `FAIL real-pr (expected readyForHuman, got workStopped)`. All steps up to `DraftHumanBrief` worked. `PublishForHuman` was called 3 times, and the fake refused every write: `pr comment 57`, `pr edit 57`, `issue comment 57`, `issue edit 57` and `api … issues/57/comments` all have `"matched": null` in `log.jsonl`.

## C4: hierarchy, context and tiers

`Attention`, `Identification`, `Evaluation` (with `Grilling` inside) and `ApplyOutcome` are real phases, each with a description, an outcome and declared outputs its leaves write. 44 of the 77 leaves are generated `<Step>Failed` and `<Step>CheckFailed` states that only set `failureReport`; they hide the process in the chart and in `MAPPING.md`.

"Where this state sits", from the prompt of `DraftAgentBrief` on the path `as-given`:

> - Process Triage — Move an issue or external pull request of the project issue tracker through the triage roles, as the maintainer asks. Expected outcome: The item carries one category role and one state role with the comment its outcome asks for, or the maintainer has the list asked for, or knows why nothing was done.
> - Inside Triage › ApplyOutcome — Write the comment the settled outcome asks for and apply its roles on the tracker. Expected outcome: appliedState holds the settled state role, read back from the tracker.
>   - variable `targetState` = "ready-for-agent" — The state role the maintainer chose for the item.
>   - variable `itemTitle` = "A 10% discount code takes only 10 cents off" — The item's title.

The context comes from the ancestors and the inputs, not from hand-written text. The "What to read" section then repeats the "Inputs" section in full.

| tier, effort | agent states | fit |
| --- | --- | --- |
| small, low | Interpret, ListReady, Identify, BeginTriage, DraftRejection, CloseRejected, PublishForAgent, PublishForHuman, PublishNotes, Close, KeepNeedsTriage | yes: extraction, labels, posting, a short comment from a file |
| small, low | DraftProgress | borderline: it condenses three files; normal would be safer |
| normal, medium | Survey, Gather, Recommend, Verify, DraftAgentBrief, DraftHumanBrief, DraftNotes, RecordRejection, DraftClosing | yes: writing and judging |
| big, high | Grill | yes: design questions and domain modelling |

No state lacks a tier or effort, and none names a vendor's model.

## The path checks

- Each scripted path pins its `route`, and `check.sh` finds none ambiguous. All 26 values that cross a state boundary are checked by some path.
- Four groups repeat the same route, forms, files, variables and answers. In `draft-closing-revised`, `interpret-revised` and `list-ready-revised` the revise round differs. `confirm-move-move-confirmed-sets` adds nothing to `ready-for-agent`, nor `confirm-close-close-confirmed-sets` to `wontfix`.
- 44 of the 98 paths end in `workStopped`, two per agent state.
- No path has a PR: `itemKind` is `issue` in all 82 paths that set it, and no stand-in row returns `PR`.
- Every path starts with "Let's look at #42", also those where `Interpret` sends `moveAsked`, `attentionAsked` or `readyAsked`.
- 22 paths were dropped as not realizable. Seven pairs stay unproved, all a form asked again.

## What the model could not express

- Declared departure: "The maintainer can override at any time" holds only at the forms, not while an agent works. A person can only act where the run waits.
- Not declared: an agent step has no way to say that the outside system refused it. The brief says "stop and say which of these you had done", but the step has one outcome, so the words are lost and the step is called again.
- Out of scope, with reasons: waiting for the reporter's reply inside a run, and issues posted during triage. Both are fair.

## Findings

1. **skill, high. The PR half of the source is untested, and its fake cannot finish it.** The fake answers `pr view 57` and `pr diff 57` but no write to #57, so no PR can reach an end with a real agent. Nothing reported it. Fix: `formalize3/compiler/completeness.ts`, a finding when an item a fake shows can be read and not written while a step writes to it, and when a value of an enum the briefs branch on (`itemKind: PR`) is played by no path; `formalize3/compiler/routes.ts`, one path per such value; `formalize3/writer/GUIDE.md`, writes and read-backs for every kind of item.
2. **skill, medium. An already implemented request can be written to `.out-of-scope/`.** `Direct` and `Settle` set `wontfixWhy` from `alreadyImplemented`, which only `Gather` writes. If `Verify`, the grilling or the maintainer finds the change exists, a wontfix enhancement still goes to `RecordRejection`; the source says "do **not** write to `.out-of-scope/`". `ConfirmClose` asks why; these two forms do not. Fix: `formalize3/writer/GUIDE.md`, a reason a person can know better than an earlier step is a form field with that value as its default.
3. **skill, medium. The failure report hides why the tracker refused.** The agent wrote "The tracker refused every write, so the item is unchanged". `failureReport` said "PublishForHuman stopped: The item must be open, with ready-for-human and its category as its only roles, and comment.md posted.." after three calls. The expert had asked for a run that says the tracker could not be reached. Fix: `formalize3/compiler/completeness.ts`, a finding when a step that writes to an outside system has no refused outcome; `formalize3/writer/GUIDE.md`, give it one, with a note routed to the failure end and no second call.
4. **skill, low. 44 generated failure states.** Fix: `formalize3/compiler/chart.ts`, set the failure's cells on the transition, or use one shared failure state that reads the sender.
5. **skill, low. Broken sentences.** Every prompt of a step using the tracker ends "A call failing for a passing reason is retried briefly, never open-endedly is reached with the `gh` command (Bash)." (`formalize3/compiler/artifacts.ts:135` appends to the whole description). Failure reports have a doubled full stop.
6. **skill, low. Duplicate paths and one request for all.** Fix: `formalize3/compiler/simulate.ts`, drop a path equal to a kept one; `formalize3/model.schema.json`, an example request per outcome of the classifying step.

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver.

## Top three changes to the compiler, its schema or the guide

1. `formalize3/compiler/completeness.ts` (with `routes.ts`): report item kinds that no path plays and fake items that cannot be written.
2. `formalize3/writer/GUIDE.md`: a person's form asks for the reason of an outcome, with the agent's finding as the default. This would have raised C3.
3. `formalize3/compiler/completeness.ts` and `formalize3/writer/GUIDE.md`: a refused outcome on every step that writes to an outside system. This would have raised C5.
