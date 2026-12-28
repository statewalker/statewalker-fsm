# Evaluation: s3-triage-skill, r1 (Formalize3)

**Total 22 / 24. C9: pass.** Everything was rerun on two fresh copies with a frozen copy of the scripts. There is no session log, so no `FRICTION:` lines to quote.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies, no warning lines. |
| C2 | 3 | 102 of 102 scripted paths PASS on each copy (`exit 0`). Every end and loop asked for is run: ready-for-agent, ready-for-human, needs-info, wontfix (built, bug, enhancement), grilling, revision, quick move, pull request. Several outcomes are run only through the quick move (finding 5). |
| C3 | 3 | Each stage of the source is in the chart. See "Fidelity". |
| C4 | 2 | Primitives and tiers are right. The outcome phase is dissolved and the root has 37 direct children (finding 2). |
| C5 | 2 | Descriptions are imperatives and the ends are clear. Decision outcomes and generated event texts are weak, and event names are replaced by end names (finding 6). |
| C6 | 3 | Only CEL event tables. Agent checks are bounded (`rounds.max` 3, then `checkFailed`); the unbounded loops all pass through a person. The apply prompts look up what is there before acting. `routes: ok`, `cases: ok (54 table leaves)`. |
| C7 | 3 | The 102 traces and the 102 `world` folders are equal between the copies after normalising ids, times and paths; instance counts are equal. |
| C8 | 3 | 2 `Compile`, 1 `Check`, 599 s of machine time, $2.588, 2 agent calls, 1 question round, no dead end. Checks the writer ran inside its own `Model` call are not in the log. |
| C9 | pass | `PASS real-decide-outcome-chosen (triaged)`, 8 agent states. |

## Expectations

- **Roles as decisions, not states:** met. `Route` decides; the open outcomes share the end `triaged`, told apart by `state`, and wontfix has `closed`.
- **Agent work and people:** met. The reporter's reply is out of scope of one run, with the reason; a later run sees it through `reporterReplied`.
- **Outside systems:** met. Agents use `gh` with a fake; the disclaimer is checked by rule (`startsWith(constants.disclaimer)`).
- **Pull requests:** met (`itemKind`, `prsInScope`, `trackerRules`), but the fake repository undermines them (finding 1).

## Fidelity

Present: the label mapping and its missing case, the four kinds of request, three buckets and the pick, conflicting roles settled first, both codebase checks, recommendation and direction, verification, grilling, unusual transitions, the comment of each outcome, and the brief question on a quick move. Additions (`stopped`, `nothingWaiting`, `itemNotFound`, `requestUnclear`) are marked engine or assumed, or follow from the source.

## Hierarchy and context (C4)

`Request`, `Item`, `Evaluate` and `Shape` are real phases with a description, an outcome and outputs their leaves write. `Outcome` was in the model and was dissolved. From `agent.Recommend.1.json` (path `pick-picked`):

> ## Where this state sits
> - Process Triage — Triage what the maintainer asks for: show what waits, or take one issue or pull request to its category and state role. Expected outcome: The item carries one category role and one state role with the comment its state asks for, or list.md holds the list asked for; else stopped says why not.
> - Inside Triage › Evaluate — Recommend the item's category and state from its context, and take the maintainer's direction. Expected outcome: recommendation.md holds the recommendation, and category and state what the maintainer directed.
>   - variable `itemNumber` = 42 — The number of the issue or pull request being triaged.

This is good context. The draft and apply agents, at the root, get only the first line.

| Agent states | Tier / effort | Fit |
| --- | --- | --- |
| ReadConfig, Interpret, ListReady, ReadItem, ApplyForAgent, ApplyForHuman, ApplyNeedsInfo, ApplyNeedsTriage, Close, CloseOutOfScope | small / low | yes: extraction, or an action with a clear rule |
| ListAttention, Recommend, DraftAgentBrief, DraftHumanBrief, DraftNotes, DraftImplemented, DraftBugRejection, DraftOutOfScope, DraftProgress | normal / medium | yes: writing and judging |
| Explore, Verify, GrillAsk | big / high | yes: code across files, reproduction, design questions |

No state lacks a tier and none names a vendor's model.

## C9: what the agents wrote

- `verification.md`: `confirmed`, reproduced in a scratch clone, code path `src/cart.js:2`.
- `comment.md`: the disclaimer first, then a full agent brief with testable criteria.
- `fixtures/.server/log.jsonl` of the run: one `issue comment 42`, one `issue edit 42 … --add-label bug --add-label ready-for-agent`, then a read back.
- Two flaws come from the generated fixtures and answers: the brief mentions `applyDiscount`, which is not on main (finding 1), and ends with `**Maintainer's note:** Note 1` (finding 3).

14 agent states were not run by a real agent, GrillAsk among them.

## The path checks

Most paths pin route, visits, forms, final variables and headings, and check.sh printed no `AMBIGUOUS` line. Four pairs still have identical checks, and some data contradicts its own story (finding 4). File checks look at headings only; nothing scripted shows that a comment was posted or an `.out-of-scope/` file written.

## Findings

1. **high, compiler:** the fake repository stays on the pull request's branch. `compiler/artifacts.ts` line 1193: return to `main` after the commits.
2. **high, compiler:** the phase `Outcome` is dissolved and 22 `…Stopped` leaves are generated. `compiler/chart.ts` `prunePhases`: keep a phase whose removal overfills its parent; one Stopped leaf per composite.
3. **medium, compiler:** filler notes reach real agents and a posted comment. `compiler/compile.ts` line 452: omit optional fields in `real-*` paths.
4. **medium, compiler:** duplicate and contradictory paths. `compiler/simulate.ts`, `compiler/artifacts.ts`; `trace.mjs ambiguous` should report identical checks.
5. **medium, compiler:** realizable routes dropped, so most outcomes are not run after a full triage. `compiler/routes.ts` lines 343-400.
6. **low, compiler and guide:** generated event texts and renamed events. `compiler/chart.ts`, `writer/GUIDE.md`.
7. **low, guide:** the skills `grilling` and `domain-modeling` are not listed as dependencies. `writer/GUIDE.md`, `compiler/compile.ts`.

## What the model could not express

It declares no departures ("None."), and I found no stage of the source it had to drop. Limits seen:

- "The maintainer can override at any time" holds only where a form is open, not while an agent works (recorded as an assumption).
- The needs-info wait is not in the process: it spans two runs (recorded as out of scope).
- The phase "Apply the outcome" was expressed in the model and removed by the compiler.
- Effects in an outside system are checked only through what the agent returns; no rule reads the tracker.

## Top three changes

1. `formalize3/compiler/chart.ts` (`prunePhases`): keep the outcome phase and share the Stopped leaves. Raises C4.
2. `formalize3/writer/GUIDE.md`, with `compiler/chart.ts`: decision events and outcomes that state the fact; keep the model's event names. Raises C5.
3. `formalize3/compiler/artifacts.ts` line 1193: check out `main` again. No score changes here, but every scenario with a branch gets a wrong base checkout.
