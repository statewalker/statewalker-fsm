# Evaluation: s11-company-creation, h7 (Formalize3)

**Total 18 / 24. C9: fail.**

The library was compiled from `model.json`. I reran it on two fresh copies with a frozen copy of the scripts, then ran seven paths of my own or with a real agent to test suspected faults. Paths named `ev-*` and `real-ev-*` are mine and exist only in the evaluation copies.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies, no warnings; `logs/validate-strict.txt` is clean too. |
| C2 | 2 | 65 of 66 scripted paths pass under `check.sh`; the last passes once its 15-day timer is shortened, as the compiler's own check does. Two minimum paths are missing and two are cut short (below). |
| C3 | 1 | Every stage, person and decision has a state. Two omissions: no client stop at the filing step, and the owners' declaration is not conditional (below). |
| C4 | 2 | Primitives and hierarchy are right. One uncleared founder waits for all the others, and a person is asked what the data already says (name release). |
| C5 | 2 | Most outcomes are checkable. Six generated leaves say only "What holds after … is recorded" (such as `DraftLicencesFailed`), and a client's stop can end as `firmStopped`. |
| C6 | 2 | Rules are pure tables, spawn keys are fixed and agent loops stop at 3 calls. The rule on revised documents refuses correct work (below). |
| C7 | 3 | 66 of 66 paths match between the copies in end, instance count and the content of every data and shared file; the deadline path also matches with shortened timers. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end. Machine time 1667 s, $4.334, 2 agent calls, 1 question round. |
| C9 | fail | The session's real path waits at `ReviewCalendar` with no answer for it. |

## C2: the minimum paths

| Expected path | Result |
| --- | --- |
| One founder, unregulated | **Missing.** One-founder forms appear only in `correct-intake-corrected-twice-*`; one ends `stopped`, the other goes on with two founders. |
| Several founders, regulated | Cut short: `trading-licences-granted-trading-granted-firm-stopped` gets to the calendar review, then declines it. |
| No employees | Cut short: `social-security-social-not-needed-firm-stopped` takes the branch, then stops at a failed formality. |
| Client stops after the name is reserved | **Missing.** No path ending `stopped` contains `nameReserved`, and no path answers a `withdraw…` form. |
| Client stops before the name is reserved | `stopped`, and others |
| Wrong shares; expired document; founder not cleared | Pass |
| Second name; all names taken | Pass |
| Three review rounds; change at signature | Pass |
| Second bank; both refuse, then online or stop | Pass |
| Remarks once; remarks twice | Pass |

The process itself handles both missing cases: my `ev-one-founder` ended `created` and `ev-stop-after-reserved` ended `stopped`.

**Quality of the path checks.** Only 2 of 66 scripted paths end `created`, both with two founders and no licence. `check.sh` reports two `AMBIGUOUS` paths: `client-file-ask-registry-name-taken-twice-elsewhere` and `declined`. It also lists 36 values that cross states with no path checking them, including `remarks`, `reviewRounds`, `renewals` and `changes.md`. The one-founder stand-in still writes an agreement "Between Ana Duarte and Ben Okafor", and nothing in the chart refuses it.

## C3 and C4: faults in the process

- **No stop at the filing step.** `cancel.before` is `Registration`, and that phase starts with `FileRegistration`, the filing itself. Its form has no `withdrawFileRegistration`. The source allows a stop "at any point before the registration is filed". Agent steps offer no stop either.
- **The owners' declaration is always created.** With four founders at 25 percent (`ev-four-at-25`), the form reads "Declaration of beneficial owners: " with no name.
- **The name release is always asked.** `ReleaseName` opens even with no name reserved, and accepts "released".
- **A decline is slow.** `founderNotCleared` needs `children.all(c, c.status == "done")`, so the other founders are still asked for documents.
- **The agreement can be lost.** With two founders, `LawyerEdit` accepts a blank agreement. In `ev-edit-no-agreement` the founders signed the articles alone and the run ended `created`. The form is prefilled, so the lawyer has to clear the field for this to happen.
- **Done well:** licences needed before registration hold back the filing, and those needed before trading hold back only the handover. The decline letter gives no reason. The review is limited to three returns, then the lawyer edits. A second return of the file goes to the partner.

**Hierarchy.** The phases (`IntakeStage`, `Licences`, `Name`, `Documents`, `Bank`, `EarlyLicencesStage`, `Reservation`, `Registration`, `AfterRegistration`, `TradingLicencesStage`, `Calendar`) each have one purpose, a description, an outcome and declared outputs.

**Agent states.**

| State | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `DraftLicences` | normal | medium | Fits |
| `DraftDocuments` | normal | medium | Fits |
| `DraftCalendar` | normal | medium | Fits |

Context from the ancestors reaches the agent. From the `DraftDocuments` prompt in `ev-one-founder`:

> - Part of the process CompanyCreation — Set up a private limited company for a client, and settle the bill and the reserved name when the client stops. […]
> - Started by its state CompanyCreation › RunFile — Take the client's file from the intake to the handover. […]
> - Process ClientFile — Take one client's file from the intake form to the company file, so that the company can trade. […]
> - Inside ClientFile › Documents — Draft the legal documents, have the lawyer review them and all founders sign them. […]

## C6: a correct revision is refused

`processes/ClientFile/process.fsm.json:3296` accepts a revision only if `files["articles.md"] != vars.sentDraftDocuments`. In `real-ev-agreement-only` the lawyer wrote: "The articles are fine: do not change them. In the shareholders' agreement, add a clause 4 on what happens when a founder leaves." The agent added "## 4. A founder leaving". The run then went `documentsReturned`, `revise`, `revise`, `checkFailed`, and stopped at `DocumentsFailed` with "the step must change articles.md where the reason asks".

## C9: real agent

| Path | Result |
| --- | --- |
| `real-client-file-calendar-failed-calendar-by-hand` (the session's) | NOT ENDED at `ReviewCalendar`. The path answers `calendarFailed`, which a working agent never opens. |
| `real-ev-happy` (mine: same answers, calendar approved) | PASS (`created`). Articles, agreement and calendar match the intake data and the outcomes. |
| `real-ev-agreement-only` (mine: regulated, agreement comment) | NOT ENDED, for the C6 reason. `DraftLicences` applied the case manager's correction. |

So the session's C9 failure is in the generated path. The agent steps work, apart from the revision rule.

## What the model could not express

Departures the model or compiler states:

- The 30-day reservation is checked, and renewed once, just before the filing. No timer runs beside the other steps.
- Forms go to a role with the person's name in the message, not to one person.
- No path plays the calendar refused at every round.
- A stop turned down during `CheckIdentity`, `Sign` or `PayIn` is not offered again there.

Not stated:

- No stop while an agent works, or at the filing step.
- One child's result cannot end the group early.
- A failed child of `RunFile` still ends the whole run as `childFailed`. The expert answered that a failure should not end the client's company creation; the writer covers agent failures and undone formalities only.

Founders are typed in one text field; the model lists this as an assumption ("A form has no repeated fields").

## Top three changes

1. `formalize3/compiler/chart.ts` (`keptOf` and its rule): accept a revision when any file the step writes changed, optional files included. Raises C6 and makes review loops work with real agents.
2. `formalize3/compiler/compile.ts` (choice of `happy`), with `routes.ts` and `simulate.ts`: choose the real path by the agents' first outcomes in child processes too; generate withdraw paths, one-item lists, and one path to success per branch. Raises C2 and C9.
3. `formalize3/writer/GUIDE.md` (`cancel`, `spawn`): `before` names the first step after the act; a conditional task is left out of the list when it does not apply. Raises C3.

## Findings

All ten are in `evaluation.json`, each with its fix. There are no `FRICTION:` lines to quote, since `LOG.md` is written by the driver. The nearest is the writer's note there: "the check found no test path for the assistant's calendar being refused at every attempt."
