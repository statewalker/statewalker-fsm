# Evaluation: s8-onboarding (n1, Formalize3)

**Total 18 / 24. C9: not applicable** (no agent state in any of the three processes).

The library does what the source says, including the parts no shipped path tests. It loses points on an untested main branch, one added answer, and an escalation built on reopening forms every 15 minutes.

## How this was judged

- Reruns used a frozen copy of the skill's scripts on two copies of the work folder.
- **Stock library:** 12 of 49 paths pass in each copy, 37 are `NOT ENDED`: they wait on real timers of days. `RESULT.md` says so. This run used `CHECK_LIMIT=30` and 10 paths at once; a first run at the default 300 s was stopped part-way because it idled on the same waits.
- **Shortened timers** (`formalize3/compiler/short.ts`, as `RESULT.md` describes): 49 of 49 pass in each copy (42 with waits shortened, 7 with deadlines too).
- **Six probe paths** written by the evaluator, in scratch copies only, for routes no shipped path takes. All six ended as expected; two needed a second run after the evaluator fixed the format of a declined answer.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `validate: ok; build: ok`, with two D5 warnings (`Prepare`, `Cancellation`). |
| C2 | 2 | 9 of the 10 minimum paths are covered and pass on shortened timers. Missing: escalation with a new date, then completion. As shipped, only 12 of 49 end. |
| C3 | 2 | Every stage, person, wait and parallel group is there. One invention: IT's answer `notBeforeCheckDay` and the state `AwaitCheckDay`. |
| C4 | 2 | People are forms, decisions are rules, three children run in parallel, dates are timers. The escalation polls every 15 minutes and copies `TeamWork` into `LateWork`. |
| C5 | 2 | Descriptions are imperatives and outcomes are mostly checkable. Two outcomes name events that do not exist; two event descriptions name the manager where the clock or a decision sends them. |
| C6 | 3 | Event tables only, no code files. Spawn keys are fixed per visit, and `skipIf` keeps confirmed teams from being asked again. Every loop holds a form; change rounds stop at `maxChangeRounds`. |
| C7 | 3 | On shortened timers all 49 traces match between the copies in end, children, files, visits and variables. |
| C8 | 2 | 6 `Compile` and 5 `Check` visits, 1706 s of machine time without the expert's wait, $8.105, 13 agent calls, no give-up. |
| C9 | n/a | No agent state, so no tier or effort to list and no agent prompt to quote. |

## Expectations

| Minimum path | Result |
| --- | --- |
| Happy, rating 4 | `as-given`, pass |
| Missing field once | `check-request-incomplete-sets`, pass |
| Out of stock, other model | `team-work-order-laptop-out-of-stock`, pass |
| Out of stock, wait once | `team-work-choose-laptop-waiting`, pass |
| Two rounds, sent as it stands | `revise-email-revised`, pass |
| Escalation, new date, completed | **no shipped path**; the evaluator's probe passes |
| Escalation, cancel | `late-work-head-decides-head-cancelled-head-cancelled-teams-to-tell`, pass |
| Withdrawal during parallel work | `teams-offer-withdrawn`, pass |
| Low rating with follow-up | `follow-up-missed`, `follow-up-not-held`, `follow-up-conversation-declined`, pass |
| No buddy named | `assign-buddy-buddy-assigned`, pass |

The third end, `endedWithoutSurvey`, comes from the expert's answer i10, so it is not an invention. No parameter shortens the dates, which the expectations ask for.

## Probes

| Probe | End |
| --- | --- |
| Head of People moves the date, IT confirms for the new date | completed |
| Date moved while the late team confirms | completed |
| Late team confirms first, escalation withdrawn | completed |
| Offer withdrawn during the escalation | cancelled |
| New hire does not come, date moved | completed |
| Start date already inside the five-day check, then cancelled | cancelled |

## Hierarchy (C4)

- `Completeness`, `WelcomeEmail`, `Buddy`, `Survey` and `Escalate` are real phases, with a description, an outcome and declared outputs their steps write.
- `Prepare` and `Cancellation` group steps that share almost no data (D5).
- `LateWork` has two purposes in one process: "Do a late team's part of the preparation, or ask the Head of People". That comes from the limit on spawns below.

## Path checks

- `check.sh` prints no `AMBIGUOUS` line, and most paths pin route, visits, files and variables.
- Seven groups of paths, 19 in all, share a route with another path. They differ in an optional field or in who stayed silent.
- `teams-offer-withdrawn` has no `children` check.
- 12 of 31 decision branches are taken by no path, nine of them in `LateWork`.

## What the model could not express

- **A form beside running children that ends them.** This forced the 15-minute polling, the delay of up to 15 minutes after a decision, and `LateWork`.
- **Working days in a wait.** "The next working day" is one day.
- **Reminders.** A form has one deadline, so the returned request is never chased, though the expert asked for it.
- **A particular person.** Forms go to the role buddy, manager or new hire; the message carries the name.
- **What the library lacks beyond that:** a change to the email outside its three fields, and a later answer from the manager once the laptop choice has timed out.

## Top three changes

1. **`formalize3/compiler/compile.ts` and `routes.ts`:** when a proposed path takes another branch than planned, plan again from there instead of dropping it; in `findings.ts`, do not end clean while a branch the source names is untested. (C2)
2. **`formalize3/model.schema.json` and `compiler/children.ts`:** a form beside a spawn whose answer ends it. (C4, and the reason for `LateWork`)
3. **`formalize3/writer/GUIDE.md`:** never add an answer or a state so that a path can be generated. (C3)

## Findings

1. **skill, high.** No shipped path takes the source's 'moves the start date and the process continues with the new date'. The path generator gave up (RESULT.md COVER: 'Onboarding/DecideDate: no generated path sends moved', 'Onboarding/WhoMustKnow: no generated path sends newDateToTell (a path made for it stops: CheckRequest sends incomplete, not complete)', 'WhatDecided: ... WhoMustKnow sends newDateToTell, not nobodyToTell'), layer 2 also reports NO CASE for moved, and the run still ended 'formalized'. 12 of 31 decision branches are untested. The library itself is right: the evaluator's probes for a moved date, a withdrawn escalation and a moved no-show all ended completed.
   Fix: formalize3/compiler/compile.ts (with routes.ts): when a proposed path stops at 'X sends A, not B', plan again from there with A as the event taken instead of dropping the path. formalize3/compiler/findings.ts: after TRIES, keep an untested branch whose src is a source sentence as an open finding, so the end is not a clean 'formalized'.
2. **skill, high.** A child cannot see its sibling's result, and a deadline is the only way to look again, so LateWork reopens every open form each quarter of an hour (after: 15m on OrderLaptop, ChooseLaptop, PrepareDesk, AskContract, RegisterContract, HeadDecides). By the library's timers an unanswered Head of People form reopens up to 96 times a day; the end of the escalation can lag 15 minutes; and TeamWork is written a second time as LateWork, with six extra ...Late states. MAPPING.md Departures: 'opens anew every quarter of an hour'.
   Fix: formalize3/model.schema.json (spawn) and compiler/children.ts: let a spawn step hold a form of its own beside the children, with answers that leave the spawn and a join that fires when the needed children confirm. Teams then keeps its children open past confirmBy and the Head's form sits beside them; LateWork goes away.
3. **skill, medium.** The writer added an answer the source does not have: IT may say 'sure not to be ready before the five-working-day check' (TeamWork/OrderLaptop notBeforeCheckDay, state AwaitCheckDay). It is listed as an assumption, but the writer's log points to the path generator as the reason: 'Only the contract route can now reach a late team, and the path generator doesn't use it. I'm testing three placements of the explicit answer in parallel.' (LOG.md:62)
   Fix: formalize3/writer/GUIDE.md: say that no answer, state or event may be added to make a path reachable; report the gap instead. compiler/routes.ts: let a form's own deadline inside a child (checkDayCame) be a way to 'late' in the shortened-deadlines copy.
4. **skill, medium.** The shipped library's own paths do not run as shipped: stock check.sh passes 12 of 49; the other 37 stop at real timers (30 of them at AwaitSendDay). They pass only in copies made by compiler/short.ts, and no parameter shortens a wait.
   Fix: formalize3/compiler/chart.ts and artifacts.ts: compile the waits and working-day offsets from parameters (defaults = the source's values) and have the generated paths set them, so check.sh <work> passes on the library itself.
5. **skill, medium.** Paths are many but repeat each other: seven groups share one route (19 of 49 paths), e.g. as-given = completed = review-email-approved-sets, and four variants of an incomplete request that is then withdrawn. teams-offer-withdrawn has no 'children' check, so the path for a withdrawal during parallel work never pins that three children were spawned (its trace shows TeamWork: 3).
   Fix: formalize3/compiler/artifacts.ts: always write 'children' when the route visits a spawn. compiler/routes.ts: merge paths that differ only in an optional field, and spend the paths on untested branches.
6. **skill, low.** Outcomes name events that no longer exist after the compiler renamed them: LateWork/StillOpen says 'On escalationOver ...' but sends stopped; Onboarding/TeamsInvolved says 'not set on noTeamToTell' but sends cancelled. The same text is repeated in the state's goal and acceptance.
   Fix: formalize3/compiler/chart.ts: when an event is sent under its end's name, rename it in outcome, goal and acceptance too.
7. **skill, low.** The welcome email is a fixed template with three fields, and ReviseEmail offers only startTime, receptionContact and schedule, so a change the manager asks for elsewhere cannot be made. MAPPING.md does not say why the email is a person's form and not an agent's draft. The review's finding on this was left open.
   Fix: formalize3/writer/GUIDE.md: a text a person reviews needs a revise step that can change all of it; say in assumptions why drafting is a person's or an agent's work.
8. **skill, low.** Validate warns D5 twice: 'Prepare' shares 0 cells inside and 8 cross it; 'Cancellation' shares 1 and 6 cross it. The compiler dissolved the phase Sending for the same reason but kept these two.
   Fix: formalize3/compiler/chart.ts: apply the dissolve rule to every phase D5 names, or return D5 to the writer as a finding.
9. **engine, low.** The schema has one deadline a form and waits in days only: 'the next working day' became one day, and the returned request gets no reminder although the expert asked for them (both listed as departures).
   Fix: formalize3/model.schema.json: a working-day unit for wait.after and deadline.after, and a repeating reminder on a form.
10. **engine, low.** Under load check.sh once printed 'waits on nothing: Onboarding/undefined' for complete-request-resubmitted while inspect showed the run waiting on the open request form; run alone it stopped at AwaitSendDay in both copies.
   Fix: .claude/skills/fsm-process-from-description/scripts/trace.mjs (waits): do not call a run idle while its current state is not known yet or a form is open.

Findings marked `skill` are about Formalize3 (compiler, schema, writer's guide). There are no `FRICTION:` lines to quote: the driver writes `LOG.md`, and the one relevant remark of the writer is quoted in finding 3.
