# Evaluation: m2 / s3-triage-skill (Formalize3)

Rerun on fresh copies with a frozen copy of the skill's scripts. Copies `a` and `b`: every scripted path. Copy `c`: the session's real-agent path. Copy `d`: one realistic real-agent path written by the evaluator. **Total 21 / 24, C9 fail.**

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`: `valid: Triage`, no warning. `cli build processes --home …`: exit 0. `check.sh`: `validate: ok; build: ok`, `routes: ok (Triage 170 pairs, 72 covering routes)`, `cases: ok (42 table leaves, 26319 cases, 78 from cases.json)`. |
| C2 | 3 | 117 of 117 scripted paths `PASS`, on `a` and on `b` (exit 0). Every expected end is reached: `readyForAgent` (with a brief and without), `readyForHuman`, `needsInfo`, `wontfix` (three reasons), `needsTriage`; so is the grilling loop. The weaknesses of the paths are listed below. |
| C3 | 2 | Every stage of the source is in the chart, and the two departures are declared with reasons. One route contradicts the source: `Direct:wontfixDirected → Transition:transitionUnusual → ConfirmUnusual:transitionRefused → Settle` (`model.json:1754`) never passes `Verify`, yet `Settle` can then grill the request or make it ready for an agent. The source says "Before any grilling, check that the claim holds up". `paths/confirm-unusual-transition-refused.json` plays it: it ends `readyForAgent` with no `Verify` visit, and the form shows an empty "Verification:". The refusal should lead back to `Direct`, or through `Verify`. |
| C4 | 2 | People are forms, data decisions are CEL tables, agent steps have stand-ins and the tools they need, and tiers fit (table below). Gaps: (1) the source's step 5, "Apply the outcome", is no composite. The model declares it (`model.json:549`) and the compiler dissolved it (`logs/data.txt`: "it shares 4 cell(s) inside while 10 cross it"), so `Outcome` and its eight draft and post steps sit loose at the root while their sibling `CloseItem` is a composite. Their agents are shown only the process. (2) `DraftPointer` has one outcome, so an agent that finds no implementation can only fail (see C9). |
| C5 | 2 | Descriptions are imperatives, and most outcomes name checkable cells. Two faults. (1) `HandOver`'s outcome, "what was and was not changed", is false on some routes. `model.json:3061` infers "needs-triage was applied when the triage started" from `rolesNow` being set, but an answer that failed its check sets it too. In the rerun of `apply-ready-for-agent-check-failed`, a quick move that never visits `MarkInTriage`, `handover.md` says "State when the run stopped working on it: none (needs-triage was applied when the triage started)". (2) `unreachable` is sent for "The tracker did not carry out a call" and also for any failed step or check (`EndUnreachable`, `EndUnreachable2`): two facts under one name. |
| C6 | 3 | No trigger code: event tables only, one event each, with no impure or non-deterministic rule reported. Agent retries stop at 3 (`rounds.max`), and every other loop passes a person. No spawns or counters. |
| C7 | 3 | `a` against `b`, for 117 paths: same end, same single instance, and 1781 data and world files identical once run ids and the copy's path are masked. No differences. |
| C8 | 3 | `LOG.md`: 2 `Compile` (validate attempts), 1 `Check`, no dead end, 622 s of machine time without the expert's wait, $2.458, 2 agent calls, 1 round of questions. |
| C9 | **fail** | `check.sh c claude real-as-given`: `FAIL real-as-given (expected wontfix, got handedOver)`. |

## C9: why it failed

The path is at fault more than the chart. `paths/real-as-given.json` answers `Direct` with `wontfix`, `implemented`, `"Direction 1"` for a bug that the fixture really has (`src/cart.js` ignores its discount).

- The real `Recommend` wrote "State: `ready-for-agent`" and "**Not already implemented.**"
- The path then told the run that the change exists. `DraftPointer`, asked where, answered nothing: `the agent produced none of its declared outputs (all optional): event, comment`. The engine sent `failed`, then `HandOver` ran.
- The stand-in plays "This already exists: see `src/cart.js`", which is untrue of the fixture, so the scripted run hid this.

`handover.md` was then wrong. Under "What stopped it" it says "No refusal. Added the needs-triage label to acme/shop issue #42…": `MarkInTriage` succeeded and still filled `failure`, which `HandOver` reads as the cause.

**Check that the chart itself works** (evaluator's path `real-eval`: direct ready-for-agent, grill, answer one round, apply): `PASS real-eval (readyForAgent)`, 10 real agent calls, `GrillRound` twice. The files hold what the outcomes ask:

- `verification.md` ran `total([10], 1)` and got 10.
- `grillNotes.md` records the floor at zero, and `GLOSSARY.md` was updated.
- The brief starts with the disclaimer and has acceptance criteria.
- The fake's state is `["triage42","commented42","agent42"]`.

This does not change C9, which is scored on the session's own path. `ApplyReadyForAgent` reported a fake's flaw: read-backs of the comments did not show the brief, because the fake's `--json` answer gives a placeholder comment body (`fixtures/.server/gh.json`).

RESULT.md opens with "Verified" and the driver logged `formalized`, although no real-agent trial ran (`logs/metrics.json` has no `Trial`). RESULT.md does say so further down. The README ties `formalized` to a passed trial.

## Agent states: tier and effort

| Tier, effort | States | Fit |
| --- | --- | --- |
| small, low | `Interpret`, `ListAttention`, `ListItems`, `ReadItem`, `MarkInTriage`, `ApplyRole`, `ApplyReadyForAgent`, `ApplyReadyForHuman`, `ApplyNeedsInfo`, `ApplyNeedsTriage`, `RecordRejection`, `Close` | yes: classification, extraction, copying, posting with checked read-back |
| normal, medium | `Gather`, `Recommend`, `Verify`, `GrillRound`, `DraftAgentBrief`, `DraftHumanBrief`, `DraftNotes`, `DraftProgress`, `DraftPointer`, `DraftDecline`, `DraftRejection` | yes: exploring, judging and writing |

All are set on the state; none has a vendor's `agent.model`.

## Context given to an agent

`DraftPointer`, real run:

> ## Where this state sits
> - Process Triage — Move an issue or external PR through the triage roles, or show the maintainer which ones need attention. Expected outcome: The item carries one category role and one state role with the comment its state asks for, or list.md shows the items asked about, or notice says why nothing was done, or handover.md holds the work of a run that stopped.
> - Inside Triage › CloseItem — Draft the comment the reason for closing asks for, post it and close the item as wontfix. Expected outcome: rolesNow holds wontfix as the item's one state role, commentUrl its comment, and closed that it is closed.

This is good context, with `closeReason` and `labelNames` shown below it. The root's steps, `MarkInTriage` for example, get only the first line. The kept composites (`Evaluate`, `Grill`, `CloseItem`) each have one purpose, a description, an outcome and declared outputs their leaves write.

## The path checks

- Most paths pin their route, visits, `vars` and files. `check.sh` printed no `AMBIGUOUS` line, and 9 pairs are `unproved`, all form re-asks.
- **Requests contradict routes.** All 118 paths start with `"Let's look at #42"`, but 64 play `Interpret` as `moveAsked` (51), `attentionAsked` (7) or `listAsked` (6). They pass only with stand-ins, so none could serve as a real-agent path.
- **A false text is pinned.** Six `*-check-failed` paths require "(needs-triage was applied when the triage started)" in `handover.md`. None of the six visits `MarkInTriage`.
- **File checks are weak.** For most files they pin only headings that every path shares.
- **No PR is exercised.** No path has `itemKind: "pr"`, and the fake tracker answers only `pr list`, with an empty list. The PR branch exists only as prompt text.

## What the model could not express

Declared departures:
- The reporter's reply does not move an item from `needs-info` to `needs-triage`; the next run finds the reply.
- "Override at any time" is a new run, or another state chosen in a form.

Not declared:
- A re-evaluated `needs-info` item never gets the `needs-triage` label during its new triage: `RequestKind` marks only unlabeled items.
- An outcome's values cannot be limited to that outcome, and a rejected answer's values stay in the run's variables. That is what makes the hand-over false.
- A model cannot say what a person answers on the real-agent path, nor give a parameter a different example per route.

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill (compiler) | high | The real-agent path takes every person's first answer, whatever the fixture shows. | `formalize3/compiler/compile.ts` (real path) and `routes.ts` (`asGivenRoute`): take the answers from a model field the writer fills to suit the fixture. Add it to `model.schema.json` and `writer/GUIDE.md`. |
| skill (compiler) | high | `failure` is offered to every outcome and rejected answers keep their values, so `handover.md` states false causes and changes. | `compiler/artifacts.ts`: say in the prompt that a cell only one outcome requires is returned with that event alone. `compiler/chart.ts`: do not keep cells of a rejected answer or of another outcome. |
| skill (compiler) | medium | A numbered stage of the source is dissolved by a count of cells, and only a note says so. | `compiler/chart.ts` (`prunePhases`): keep a phase that quotes a stage and writes the ends' results; otherwise send `PHASE` to the writer. |
| skill (model) | medium | A refused unusual wontfix reaches `Settle` without `Verify`. | `model.json`: route it to `Direct`. `writer/GUIDE.md`: when the source puts one step before another, check every route, send-backs included. |
| skill (model) | medium | `DraftPointer` has no outcome for "no implementation found". | `model.json`: add one, leading back to the maintainer. `writer/GUIDE.md`: an agent asked to find something always has a "not found" outcome. |
| skill (compiler) | medium | 64 paths start from a request that contradicts their route. | `model.schema.json`: an optional parameter example per outcome. `compiler/artifacts.ts` (where `params` is filled): use it. |
| skill (driver) | medium | "Verified" and `formalized` are given without a trial. | `formalize3/formalize.ts` and `compiler/compile.ts` (report): use another word when the trial was skipped. |
| skill (model) | low | The fakes hold no PR, and the read-back of a posted comment is a placeholder. | `writer/GUIDE.md`: one item per kind the source names, and kept text in every read form. |

There are no `FRICTION:` lines to quote, since the driver writes this LOG.md. The nearest is the writer's own: "The check has 51 findings, mostly unrouted system failures, optional reads and path examples".

## Top three changes

1. **Real-agent path from answers the writer gives** (`compiler/compile.ts`, `compiler/routes.ts`, `model.schema.json`): fixes C9.
2. **Values kept per accepted outcome** (`compiler/chart.ts`, `compiler/artifacts.ts`): fixes the false hand-over, C5.
3. **Do not dissolve a stage of the source by cell count** (`compiler/chart.ts`, `prunePhases`): fixes the flat root, C4.
