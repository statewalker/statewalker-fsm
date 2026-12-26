# Evaluation: s8-onboarding, run D2 (alternative D, compiler)

**Total 15/24. C9: not applicable (no agent states).** The compiled library works on every path I ran, but the test paths it ships do not: 1 of 11 reaches an end.

## How it was rerun

- Frozen scripts, copies `a` and `b` one after the other, `CHECK_LIMIT=60 CHECK_JOBS=11`: the limit the D driver uses. A first run at the default 300 s was stopped after more than 10 minutes, with its first four paths giving the same results.
- Copies `c` and `d`: the session's paths plus answers for `equip`, `prepareDesk` and `registerContract`, and 11 paths of mine. The library was unchanged. These are my evidence on the library; they earn the session nothing under C2.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: BeforeDayOne, Onboarding, TeamPreparation`, no warnings; build ok; `routes: ok`, `cases: ok (36 table leaves, 8889 cases)` |
| C2 | 0 | `PASS cancelled (cancelled)`; the other 10 are `NOT ENDED … form equip (root.1.1/Equip/equip) is open and the path has no answer left for it`. The passing path (a returned request declined) is not one of the ten minimum paths, so none of those is covered and passing. Escalation, withdrawal and out of stock have no path at all |
| C3 | 1 | Every stage, decision and person is in the chart, and nothing is invented without a note. Three waits exist only as message text: IT's next working day, the send date of an approved email, the end of the week. Withdrawal is not possible while the request is first being filled in. All are declared in RESULT.md "Departures" |
| C4 | 2 | Good: people are `asks`, IT/Facilities/Payroll are three parallel children joined with `skipIf` on a redo, results come back in `teams/*.md`, the team, review and day-one deadlines are timers (`at`). Gaps: the three waits above, `BeforeDayOne` doing two jobs by `track`, cancel sent as `failed`, a flat root, no declared outputs on `BeforeDayOne`, the email not an agent's and no reason given |
| C5 | 2 | Imperative descriptions, checkable outcomes. Gaps: `BeforeDayOne`'s outcome and its end `prepared` join two facts ("the email is sent, or day one has come"); `failed` at `Escalate` ("did not move the start date") hides the cancel decision |
| C6 | 3 | CEL tables only; one event at a time; spawn keys fixed per visit (`"team-preparation-" + item + "-v" + state.visit`); review bounded at 2; every other loop has a person. Minor: `confirmWorkingDays` above 10 breaks and only its description says so |
| C7 | 2 | `a` and `b` agree on result, instance count and .md files for all 11 paths, but 10 of them never end, so their ends cannot be compared. With my answers, all 22 paths of `c` and `d` agree |
| C8 | 2 | 4 `compile.ts --check` runs, 4 `check.sh` runs, 1094 s machine time, $3.33. The session finished "unverified": the writer stopped because no change to the model could clear the path findings |
| C9 | n/a | No agent states, so there is no tier, effort, prompt or "Where this state sits" section to judge |

## The library, on my paths (copies c and d, all PASS twice)

| Expected path | Result |
| --- | --- |
| happy | `completed` |
| missing field once | `completed` |
| out of stock: other model; wait | `completed`; `completed` (Equip reopens at once, no wait) |
| two review rounds, then as it stands | `completed` |
| deadline passed, new date | `completed`: Escalate once, Teams twice, start date 2030-03-18 in `welcome.md` |
| one team declines, new date | `completed`: 4 TeamPreparation children, so only the unconfirmed team repeats |
| deadline passed, cancel | `cancelled` |
| withdrawal during the parallel work | `cancelled` |
| low rating with follow-up; no buddy | `completed`; `completed` |
| contract missing; review late | `completed`; `completed` |

## The path checks

- check.sh gives no `AMBIGUOUS` lines for the session, but the check only compares paths that ran to an end, so this says nothing.
- With the added answers, no session path is reported ambiguous: `route` and `visits` tell them apart. The `vars` checks repeat the same request values everywhere and tell little.
- `paths-needed`: 39 crossings, 9 covered, 30 checked by no path (deadlines, laptop choice, contract, confirmations among them). 28 of 31 `Onboarding` pairs are unproved.

## What the model could not express

1. A wait with no one to answer: the three waits under C3.
2. An event that can end the run from any state. It is imitated by a second `BeforeDayOne` child and `failed`.
3. A form for the one person named (buddy, manager, new hire): only roles.
4. A watch that follows its sibling: if the date moves after the old one has passed, a later withdrawal cannot be reported.
5. Test paths through a child's children (the generator, not the library).

Of these, 1 to 4 are departures the session declared, and so is 5. It did not declare that no agent writes the email.

## Top three changes to the compiler

1. `compiler/artifacts.ts`: answer the forms of grandchildren (recursion at a child's `join` hop). Raises C2 and C7 most.
2. `compiler/routes.ts`: route through `childFailed` and `missing`, and cover child branches at every depth.
3. `model.schema.json`, `compiler/chart.ts`, `writer/GUIDE.md`: a `wait` step kind. Raises C3 and C4.

## Findings

The session has no `FRICTION:` lines; the quotes come from `logs/d/fix-transcript.txt`.

1. **skill, high.** Compiler (alternative D), not the skill: 10 of the 11 generated paths are NOT ENDED. They stop at Equip, PrepareDesk and RegisterContract in root.1.1 to root.1.3, because the generator writes answers for the forms of a spawned child but not for those of the child's own children. With three answers added per path (equip, prepareDesk, registerContract) all 11 pass on an unchanged library. The writer reported it: "the compiler's path generator doesn't write answers for a child process's own children".
   Fix: alternatives/D-compiler/compiler/artifacts.ts, the spawn branch of the path builder (the loop over `ihops`, which handles only form, decision and agent hops): make it recursive, so a `join` hop of a child emits the answers and rows of each grandchild's route.
2. **skill, high.** Compiler: no generated path covers the escalation, a withdrawal, the stock question or the missing contract. search() never takes a childFailed edge (compiler/routes.ts:85 returns false), so Prepare:childFailed, the only way a withdrawal or a Head of People cancel ends the run, can never be generated. Children get covering routes only one level down.
   Fix: alternatives/D-compiler/compiler/routes.ts: allow childFailed and missing edges, with a child route that reaches that end, and apply childCovering at every spawn depth. Fail or report by name every child branch no path takes.
3. **skill, high.** Model schema: a pure wait cannot be expressed (`deadline` exists only beside a form), so three waits of the source are only words in a form message: IT tries again the next working day, the approved email goes out three working days before the start, the survey is at the end of the week. In the runs Equip reopens at once, and the survey opens as soon as the buddy answers. The engine can do it (reference/waits.md: `after`, `at`).
   Fix: alternatives/D-compiler/model.schema.json, compiler/model.ts and compiler/chart.ts: add a step kind `wait` with `at` or `after` (CEL or a parameter), an event and a description; name it in writer/GUIDE.md and drop "a pure wait with no one to answer" from its list of departures.
4. **skill, medium.** Withdrawal has no primitive of its own. BeforeDayOne does two unrelated jobs chosen by a `track` parameter, and a withdrawal or a cancel is sent as `failed` to stop the sibling. An engine failure in the preparation therefore ends the run `cancelled` and writes cancelled.md. Before the request is complete, only a declined ReturnRequest can cancel; once a moved date comes after the old one has passed, the watch is gone. The last three are recorded as departures.
   Fix: alternatives/D-compiler/model.schema.json and compiler/chart.ts: a process-level interruption (a form or notice open beside a set of steps, its event routed from their parent), and a join that settles on a named child end while stopping the siblings; describe it in writer/GUIDE.md.
5. **skill, medium.** The welcome email, natural agent work, is a People Ops form plus a template; neither MAPPING.md nor RESULT.md says why no agent writes it.
   Fix: alternatives/D-compiler/writer/GUIDE.md: for drafting text from data, choose an agent, or record in `assumptions` why a person types it.
6. **skill, medium.** Hierarchy: Onboarding is flat (13 leaves, no phases for the request, the first week or the survey), and BeforeDayOne declares no `outputs`: welcomeSent, currentStart and welcome.md stop there. After a move the root still holds the old startDate, which RecordCancellation prints as the requested start date.
   Fix: alternatives/D-compiler/writer/GUIDE.md (the phases rule, "Never a phase by topic alone") and compiler/chart.ts: keep source sections as phases when they have one checkable outcome, and declare child outputs the parent's outcome names.
7. **skill, low.** RESULT.md lists the path complete-request-completed in its table of generated paths although it was dropped (its own Notes say so) and no file exists: 12 rows, 11 files.
   Fix: alternatives/D-compiler/compiler/compile.ts (--report): build the table from the emitted paths, not the routes.
8. **engine, low.** check.sh waits out the whole CHECK_LIMIT (300 s by default) for a path stuck on a form it never answers; the early stop covers only forms the path answers at least once. With the default limit one copy was not done after 10 minutes.
   Fix: .claude/skills/fsm-process-from-description/scripts/check.sh: stop early when an open form is named by no answer in the path, no job runs and no timer is armed.
