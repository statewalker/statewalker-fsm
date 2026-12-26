# Evaluation: s8-onboarding, D1 (alternative D, the compiler)

**Total: 16 / 24. C9: not applicable (no agent states).**

The compiled process is mostly sound: 11 paths I wrote by hand all end as the source says. The delivered paths are not: 13 of 14 cannot end. The compiler's path generator is at fault, not the model.

Three further edge probes (`r3`): `team-refuses-withdraw` and `early-send` pass; `one-refuses-move` never completed, because my scripted answers were consumed by children the refusal then cancelled. It is evidence for the sibling finding only.

Everything was rerun on fresh copies with a frozen copy of the scripts. Copies `a` and `b` hold the session's paths. They ran at the same time, 7 paths at once and at the default 300 s limit, instead of one after the other; each path has its own home. Copies `r` and `r2` hold my paths.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh`: `validate: ok; build: ok`; `logs/validate-strict.txt`: `valid: Onboarding, TeamPreparation`; no warnings. `routes: ok`, `cases: ok (34 table leaves, 8164 cases)`. |
| C2 | 0 | 1 of 14 session paths passes, `offer-at-request-cancelled`, which is not one of the expected paths. The other 13 are NOT ENDED: `form prepareDesk ... is open and the path has no answer left for it`. None of the ten expected paths is covered and passing. |
| C3 | 1 | All stages, people and ends of the source are in the chart. Two omissions: the waits (next working day, three working days before, day one, end of week) are only form text, and the offer cannot be withdrawn while another role's form is open. Both are declared under Departures. The end `closed` is not in the source but follows the owner's answer, so it is not counted as an invention. |
| C4 | 2 | See below. |
| C5 | 2 | Imperative descriptions and one-fact events. Faults: `TakeOverMeeting`'s outcome ("buddy names another buddy, or People Ops met the new hire") is false on `meetingSkipped`; `SendEmail`'s outcome ("sent, emailWorkingDays working days before startDate") is checked by nothing; a decline by People Ops is described as "recorded that the offer is withdrawn". |
| C6 | 3 | CEL tables only, no imported code. Spawn keys are fixed per item and visit (`"team-preparation-" + item + "-v" + state.visit`), `skipIf` spares confirmed teams, and the change loop is bounded (`changeRounds` < 2, else `roundsSpent`). Every other loop has a person in it. |
| C7 | 3 | The session's 14 paths behave the same on both copies: the same one ends, the same 13 stall on the same forms, with equal instance counts and files. The score rests on reproducibility, not on the paths passing. My 11 paths on `r` and `r2`: same end, instance count and files in all 11. |
| C8 | 2 | `LOG.md`: 5 `compile.ts --check` runs (band "≤ 6"), 4 `check.sh` runs, wall 1061 s, expert 16 s, machine 1045 s (17.4 min), $2.93. It is not a 3: the writer spent all four allowed checks and ended `unverified`. |
| C9 | n/a | RESULT.md, Agent states: none. |

## C4 in detail

- People are `asks`, decisions are tables, results return through shared `teams/<team>.md`, and the desk number reaches `welcome-email.md`.
- The five-day limit is a real absolute deadline (`at: confirmBy`), recomputed after a move. A start date of 2026-12-28 escalated at once; the new date 2031-03-03 respawned the teams (6 children in all) and completed.
- Faults: waits are not timers; three different kinds of work are three routes of one child process, where the expectations ask for three children of different kinds; and a refusal cancels siblings mid-work.
- Hierarchy: `WelcomeEmail` is the only composite. It is a real phase, with a description, an outcome and declared outputs its leaves write. The other 21 leaves lie flat under the root, so the pre-start part and the first week are not visible as phases, which is also why there is no level to hang a withdrawal on.
- Agent states, tiers and efforts: none to list. There is no agent prompt, so no "Where this state sits" section to quote.

## Expectations

"Process" is what my own paths showed; "session path" is whether a delivered path covers it and passes.

| Expected path | Process | Session path |
| --- | --- | --- |
| Happy | pass (`happy`) | `complete`: NOT ENDED |
| Missing field, then complete | pass (`missing-field`) | `complete-request-completed`: NOT ENDED, and it never submits an incomplete request |
| Out of stock, other model | pass (`other-model`) | none |
| Out of stock, wait once | ends, but with no wait (`wait-once`) | none |
| Two rounds, sent as it stands | pass, `manager-note.md` written (`two-rounds`) | `change-rounds-bound`: NOT ENDED |
| Escalation, new date | pass (`escalate-move`) | none |
| Escalation, cancel | pass (`escalate-cancel`) | none |
| Withdrawal during parallel work | only after a team declines (`team-refuses-withdraw`) | none |
| Low rating, follow-up held | pass (`low-rating`) | none (`closed` covers a refused follow-up: NOT ENDED) |
| No buddy named | pass (`no-buddy`) | none (cut by the cap of 14 routes) |

## The path checks

Each generated path pins its `route` and `visits`, which does make it distinct. The `vars` checks are mostly vacuous: they are the same sample values in every path that reaches the email. `paths-needed` lists 13 crossings nothing checks, and 65 of 67 pairs of `Onboarding` are `unproved`. No AMBIGUOUS lines appear, but only because the paths did not end.

## What the model could not express

1. A pure wait with no one to answer.
2. An event that stops the run from any step (the withdrawal). The skill's `reference/shapes.md` has a shape for it, so this is a limit of the schema, not of the engine.
3. A form for one particular person (this buddy, this manager); roles only.
4. Children of different kinds joined together; one process per spawn. The writer worked around it with `ByTeam`.

Items 1 to 3 are in Departures; 4 is there as the reason the generated paths fail.

## Top three changes

1. **`compiler/artifacts.ts` and `compiler/routes.ts`**: answer each spawned child along the route its own parameters select, and carry a decision's example back through `has(answer.x) ? ... : ""`. This accounts for all 13 failing paths (C2).
2. **`model.schema.json`, `compiler/chart.ts`, `writer/GUIDE.md`**: a `wait` step compiled to a timer (C3, C4).
3. **`model.schema.json`, `compiler/chart.ts`**: `interrupts`, compiled to the skill's withdraw form in each long-lived leaf (C3).

Close behind: `compiler/routes.ts` should cover child routes and the escalation, and stop cutting routes silently at 14.

## Findings

1. **compiler, high.** 13 of 14 generated paths cannot end. Every child of a spawn is answered along one route to `confirmed`, for a hard-coded two children when `forEach` is not `vars.<cell>` (artifacts.ts: `const n = Array.isArray(list) ? list.length : 2` and one `childRoute` for all). So each path answers `equip` twice and never `prepareDesk`, `askContract` or `registerContract`.
   Fix: alternatives/D-compiler/compiler/artifacts.ts (generatePaths, spawn branch) and routes.ts (childRoute): evaluate a literal `forEach` list, evaluate `spawn.parameters` per item, seed the child's route search with those parameter values so each decision takes the branch they select, and emit the answers per item.
2. **compiler, high.** Paths that need an incomplete request submit a complete one: `cancelled`, `complete-request-completed` and `complete-request-request-declined` expect `CheckRequest:incomplete` but answer all six fields. The slot tracker only recognises `answer.x`, `trim(answer.x)`, `string(...)` and `int(...)`; the model's `has(answer.x) ? trim(answer.x) : ""` drops the slot. RESULT.md shows it only as dozens of repeated 'no writer of newHire before it is read' notes.
   Fix: alternatives/D-compiler/compiler/artifacts.ts (formAnswers, witness): recognise the has/trim/empty idiom, or generate it from `required: false`; omit the field when the witness is "". Make 'no writer of' an error naming the path and the set expression.
3. **compiler, high.** No pure wait can be expressed, so 'IT tries again the next working day', 'three working days before the start date', 'on day one' and 'at the end of the week' are only words in forms that open at once. `wait-once` goes straight back to `Equip`, and a start date in 2031 completes in seconds. `emailWorkingDays` is used in one message and enforces nothing.
   Fix: alternatives/D-compiler/model.schema.json: add a step kind `wait` (`after`, or `at` with a working-day helper; the duration a parameter so tests can shorten it); compiler/chart.ts compiles it to the engine's timer; document it in writer/GUIDE.md, which now tells the writer to record it as a departure.
4. **compiler, high.** A withdrawn offer cannot be recorded 'at any point before day one'. While the three teams work, People Ops has no form for it unless a team declines or the deadline passes, though the owner's answer said they must be able to. The skill's reference/shapes.md already has the shape ('Cancel at any point': a small withdraw form in each long-lived leaf).
   Fix: alternatives/D-compiler/model.schema.json: add `interrupts: [{ from: [steps or phases], role, message, event, to }]`; compiler/chart.ts emits the withdraw form in each covered leaf; routes.ts makes one path for it.
5. **compiler, medium.** Escalation, a moved date, out of stock, wait and other model have no generated path at all: `missing` edges are never usable, child processes get no covering routes, and `routes.slice(0, 14)` silently cuts five routes (`send-email-cancelled`, `buddy-named-no-buddy`, `take-over-meeting-cancelled`, `chase-survey-still-refused`, `follow-up-complete`), so no-buddy and the held follow-up go untested.
   Fix: alternatives/D-compiler/compiler/routes.ts: allow `missing` (a child declined, or expired through `at`), add child covering routes, order source-named branches before decline loops, and report every route cut by a cap.
6. **compiler, medium.** One team refusing tears down the others: `teamMissing` fires on the first child not confirmed, and `Prepare` is left while siblings work. In my rerun Facilities declined and root.1 (IT) and root.3 (Payroll) ended `cancelled`, then began again after the move. An answer IT or Payroll is typing is refused (`gone: surface deleted`).
   Fix: alternatives/D-compiler/compiler/chart.ts (spawn join) and writer/GUIDE.md: offer `missing.siblings: finish | cancel`, and say in the guide what leaving the spawning step does to running children.
7. **compiler, medium.** The checks a path carries barely tell it apart. `vars` such as startTime, receptionContact, schedule and comment are the same sample in every path reaching the email, so any path with that end passes them. No path pins `children` or `files` (13 crossings NEEDED: escalation.md and all TeamPreparation parameters). AMBIGUOUS lines never printed for the session, because its paths did not end.
   Fix: alternatives/D-compiler/compiler/artifacts.ts: drop `vars` equal across all paths with the same end; add `children` with each child's route, and `files` for write steps.
8. **compiler, medium.** A path that cannot end costs 300 s, because the forms left open were never answered by the path. That made the writer's fourth check and the driver's final check (340 s) the largest part of the fix stage.
   Fix: alternatives/D-compiler/check.sh: before running, compare each path's answers with the forms on its route, children included, and report a missing answer statically.
9. **writer, medium.** The writer spotted the generator fault and correctly did not bend the model, but the driver has no way to accept that: the run ends `unverified`, though the writer's own corrected paths passed.
   Fix: alternatives/D-compiler/writer/GUIDE.md: say what to do with a finding on the generated path itself, and let the model give `examplePaths` answers the compiler merges.
10. **skill, low.** check.sh waits its full limit when a path leaves open a form it never answers (answered_out strict mode only counts forms the path answers at least once).
   Fix: scripts/check.sh: also stop when every open form is one the path never answers and no timer is armed.
11. **scenario, low.** 'a natural agent state' for the welcome email is optional in the expectations, but the source makes People Ops, a person, write it; this run uses a form and code, so C9 cannot apply.
   Fix: expectations.md: say a form plus code is acceptable and C9 is then n/a.

There are no `FRICTION:` lines, since no session followed the skill. The nearest is the writer's closing message (`logs/d/fix-transcript.txt`): "I judge this to be the path generator, not the model."
