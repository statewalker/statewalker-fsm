# Evaluation: p1-party-wall (Formalize3, side2)

Total **17 / 24**. C9: not applicable (no agent states).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`; validate.txt has one `valid:` line with all 20 processes and no warning. The delivered `logs/validate-strict.txt` is clean too. |
| C2 | 0 | 8 paths shipped: 1 `noNoticeNeeded`, 6 `givenUp`, 1 `notAllowed`. All pass on shortened copies. Ends covered: e1, e6, e7, so 3 of 7 (e2, Scotland, is out of scope by the model). Minimum paths covered, counting generously: 1, 7, 8, 9, so 4 of 10 (7 and 8 share one file, `not-allowed.json`, where the court rules the work out). Paths 2, 3, 4, 5, 6 and 10 have no file. Below half, so 0. **The library itself can do them:** see Evaluator probes. |
| C3 | 2 | Every participant, decision and deadline checked is in the chart, with one gap: the 14 days before entry (d6, i16) is only text, with no wait (probe m3). A neighbour's refusal of access (g12, o10) has no route, and payment for additional works (i19) is stated in the terms but is no step. The limit of two neighbours is declared as a departure. The third surveyor, the 10 days to appoint and the lapse after a year come from the expert's answers i6, i7 and i11, so they are not inventions. |
| C4 | 3 | All people are `asks`, waits are timers (`answerBy` 14 d, `AppealWindow` 14 d, `NeighbourAppoints` 10 d, `startAt`), each neighbour has their own storylines, and results come back as shared facts. Composites have one purpose each: Notifying, Building (Settling, Working), Appointing, Awarding, Appealing, PuttingRight, Arbitrating; each has a description, an outcome and declared outputs. **Agent states: none**, so there is no tier or effort to judge and no prompt with a 'Where this state sits' section to quote. |
| C5 | 2 | Descriptions are imperatives and outcomes can be checked, but in 120 states `goal` equals `outcome` word for word, and `isAmended` joins two facts ('A neighbour and the owner agreed anew.'). |
| C6 | 3 | `Share.Write` is idempotent (an entry's `by` key is looked up before writing) and `firstWins` facts are written once. Spawn keys are fixed per visit. Loops go through a person or a timer. The two handlers import only the type `StateContext`, from `@statewalker/fsm.process` and not `/triggers`; a type import leaves no code. |
| C7 | 2 | Ends and child counts are the same on every path, in a side-by-side pair of reruns and in a sequential pair. Final files are the same except the order of entries in `facts/notices.json` (`given-up` in both pairs, `given-up-3` in the first); the set of entries is the same. |
| C8 | 2 | 3 `Compile` and 3 `Check` visits, 2077 s of machine time without the expert's wait, $11.063. One dead end is logged: 'It was a name clash: an end called `done` is never recognised.' `logs/tries` shows 24 draft checks by the writer inside its own calls; these are not counted. |
| C9 | n/a | No state has an `agent` block and there is no `paths/real-*.json`. |

## How it was rerun

1. `check.sh` as delivered, on copies a and b, one after the other: validate and build ok, then `cases: 34 finding(s)` and `LAYERS FAILED ...; the paths did not run`, exit 1.
2. `CHECK_LAYERS=0` on copy a, unmodified: the first six paths NOT ENDED at the 300 s limit, held by the 1-day wait before each end. The evaluator then stopped this run, so `no-notice-needed` and `not-allowed` have no verdict there, and copy b was not run this way.
3. Copies whose end waits are shortened by the compiler's own `short.ts`, `CHECK_LAYERS=0`: 8 of 8 PASS on both copies. Done twice: once with a and b side by side (not as the brief asked), then again one after the other.

check.sh exits 1 in step 3 too, on the AMBIGUOUS lines.

## Evaluator probes (not part of the session's work, not scored in C2)

Written by the evaluator and run on copies with the start, appeal and damage-report waits also shortened to 2.5 s.

| probe | minimum path | result |
| --- | --- | --- |
| p02 consent, access notice, done | 2 | PASS workDone |
| p03 one neighbour refuses, one surveyor for both, award | 3 | PASS workDone |
| p04 surveyor appointed for a neighbour who declines | 4 | PASS workDone |
| p04-silent the neighbour never answers (deadlines shortened too) | 4 | PASS workDone |
| p05 counter notice accepted; the terms say 'also Raise garden wall (paid by Ada Berg)' | 5 | PASS workDone |
| p06 counter notice refused, one surveyor, award | 6 | PASS workDone |
| p08 appeal, the court changes the award | 8 | PASS workDone |
| p10 emergency access, damage repaired | 10 | PASS workDone |
| m1 three neighbours | - | PASS workDone, but the third shares desk seat 2 |
| m2 the award permits nothing | 7 | PASS notAllowed |
| m3 work finished right after the access notice | - | PASS workDone: the 14 days are not held |

## The path checks

They are close to vacuous. Each file has an end and answers only. `AMBIGUOUS` is printed for all six `givenUp` paths ('its checks also pass on ...'). `given-up-4` is one declined form, and its check also holds on the other five.

## What the model could not express

- Declared: at most two neighbours in a run; one neighbour's counter notices, agreements and damage are handled one after another. The schema wants a fixed `atMost` and `many`.
- Not declared: the 14 days before entry, a neighbour who refuses access, and payment by the neighbour as a step.
- By assumption: a counter notice cannot follow a consent, though the source allows it within a month.
- RESULT.md also lists open review findings of its own, not rechecked here, such as a second counter notice reaching the owner with little of its 14 days left.

## Top three changes to the compiler

1. `compiler/explore.ts` (line 487) with `compiler/short.ts`: keep walks that needed the clock, and make an end without a path a finding. Would raise C2.
2. `compiler/explore.ts` (the `paths` mapping): give each path checks on its facts and child routes. Would end the AMBIGUOUS lines.
3. `writer/GUIDE.md` with `compiler/completeness.ts`: a period after a notice is a wait; report a fact nobody reads. Would raise C3.

## Findings

- **compiler, high**: No generated path ends in workDone, the main success end. explore.ts:487 keeps only walks with `!w.clock`, and every workDone route needs the clock (the start date 62+ days ahead, then 14 days to report damage). 43 of the 57 walks used the clock and were discarded. No COVER note names the missing end; RESULT.md says only '8 generated path(s) pass'. Eight hand-written evaluator paths to workDone all pass, so the library is sound there and only the proof is missing. *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/explore.ts: keep walks that needed the clock, with the timers they passed listed in compile.json short.only/short.expiry; compiler/short.ts: shorten those waits per path. Report every declared root end without a kept path as a finding, not a note.
- **compiler, high**: Generated paths of side-by-side libraries carry only process, expect, params and answers: no route, visits, children or files. check.sh reports all six givenUp paths AMBIGUOUS, so nothing pins that given-up-2 went through AppointForThem or given-up-3 through an unsigned agreement. *Fix:* compiler/explore.ts, the `paths` mapping (json: {process, expect, params, answers}): write checks from the walk's own `went` and final facts, e.g. files checks on facts/settled.json, awards.json, additions.json, repaired.json, and child routes.
- **compiler, medium**: The 14 days' notice of access is only a sentence. The fact `accesses` has no reader (MAPPING.md, Shared facts: who reacts '-'), no wait runs from it and the neighbour has no answer. Evaluator path m3 gives access notice and then finishes the work at once: workDone. The duty is still mapped as covered ('Gives 14 days' notice of access. | AskAccess'). *Fix:* writer/GUIDE.md (Storylines): a period the source gives after a notice is a wait in a storyline of its own. compiler/completeness.ts: report a fact no condition or step reads when its text states a number of days.
- **compiler, medium**: The departure 'At most two neighbours in one run' is not enforced: `neighbours` has no maxItems. With three the run ends workDone (evaluator path m1), but the third neighbour is given desk seat 2 (Share/handlers/main/share.ts: Math.min(w.seats, ...)), so two different people share one desk. *Fix:* compiler/weave.ts: derive maxItems on the parameter from the alongside `atMost` / role `many`, or refuse the run; do not clamp the seat silently. model.schema.json: let atMost come from a parameter.
- **skill, medium**: The skill's check.sh on the delivered folder runs no path: 34 rule findings (25 GAP, 7 DECLINE, 1 NO CASE, 1 SET FAILS) end in LAYERS FAILED. The GAP lines are leaves that wait for a shared fact (Counter/Next, Desk*/Quiet, Door*/Shut) and the DECLINE lines are doors the engine asks again, both intended. (This work folder has no FRICTION: lines to quote.) *Fix:* .claude/skills/fsm-process-from-description/scripts/cases.mjs: do not call GAP a leaf whose rules read `shared` and which has no form; do not call DECLINE a door that is meant to be asked again.
- **skill, medium**: With CHECK_LAYERS=0 on the unmodified library the first six paths came back NOT ENDED at the 300 s limit (the run was then stopped), because every end waits 1 day (ReadGivenUp and others). They pass only in the copy made by formalize3/compiler/short.ts; neither RESULT.md nor the path files say so. *Fix:* .claude/skills/fsm-process-from-description/scripts/check.sh: accept a list of waits to shorten in the path file, or a manual clock; compiler/compile.ts (report): say that the paths ran with shortened timers.
- **compiler, low**: In 120 states the goal repeats the outcome word for word (e.g. Agreement/Next, AppealPeriod/Period), though GUIDE.md says a goal is never the outcome again. Two events join two facts: UntilStart.isAmended and Start.isAmended 'A neighbour and the owner agreed anew.' *Fix:* compiler/acceptance.ts:78 (`goal: x.goal ?? x.outcome`): leave `goal` out where the model gives none, instead of copying the outcome.
- **compiler, low**: Entries of facts/notices.json come in another order from run to run (path given-up, sequential reruns); the entries themselves are the same. *Fix:* compiler/children.ts or explore.ts: compare list facts without their order and `n`, or say in the docs that list order across storylines is not fixed.
- **scenario, low**: Rubric C2 counts only the answers files a session ships. It cannot tell a library that fails a path from one that merely ships no file for it. *Fix:* criteria.md C2: score shipped paths and evaluator-written probes separately.
