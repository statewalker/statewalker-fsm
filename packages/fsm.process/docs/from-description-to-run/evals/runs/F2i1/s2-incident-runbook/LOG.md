# LOG: F2i1, s2-incident-runbook

Start 17:19:33. The times are the `date` calls made at the end of each batch of actions. The entries were written up at 17:29 from those times and the kept outputs, not one by one as each action ended.

Short names: STATIC = `<base>/scripts/check.sh --static <work>`; PATHS = `check.sh --static --paths <work>`; K = `node <f2>/scripts/contract.mjs`; FSM = `node <repo>/packages/fsm.process/scripts/cli.mjs`.

| time | step | action | command | result |
| --- | --- | --- | --- | --- |
| 17:19:58 | read | F2 `SKILL.md`, `stub.md`, `contracts.md`, its two scripts; base `SKILL.md`, all references but `code.md`, `check.sh`, `standins.ts`, `mapping.mjs`; the Proposal example, `authoring.md`, `data-scopes.md`; the source | – | kinds of stage: person, agent, wait; no children, no outside system |
| 17:20:57 | rough | root of 5 stubs: `Page`, `Diagnose`, `Decide`, `Mitigate`, `Postmortem` | STATIC (`logs/01-static-rough.txt`), K show | `static: ok`, 5 warnings (a stub has no decline rule) |
| 17:21:24 | contracts | 7 questions to the owner (`questions-1.md`) | `ask-owner.sh` | answered in under 30 s (`questions-1.json`); all as proposed |
| 17:22:05 | contracts | the answers in the stubs: `escalated` from `Decide` and `Mitigate`, `checkFailed` and `failed` from `Diagnose`, the leaf `Escalate`, the cell `status` | STATIC (`02`), K show (`03`), `FSM scopes --flows` (`04`), `FSM sequence` (`05`) | `static: ok`; 8 edges, each a hand-off of the source; the source's order |
| 17:22:34 | contracts | `MAPPING.md` (rough) and `CONTRACTS.md` written; optional reads added to `Diagnose` (`diagnosis.md`) and `Mitigate` (`mitigation`) | STATIC (`06`), K show, K freeze | `static: ok`; frozen too early: show had no read of `diagnosis.md` by `Diagnose`, though the row did |
| 17:22:44 | contracts | the stub's rule reads `diagnosis.md` | STATIC (`07`), K show, K freeze | show agrees with the rows; 7 parts frozen |
| 17:23:42 | refine 1 | `Page` → group `PageOnCall`, `PageBackup` | K diff (`08`), STATIC (`09`) | unchanged; `static: ok` |
| 17:24:07 | refine 1 | `Diagnose` → agent leaf, prompt, stand-ins | K diff (`10`), STATIC (`11`) | 5 errors: my edit of the state had not applied (a one-space mismatch), only its transition had |
| 17:24:20 | refine 1 | the edit applied | K diff (`12`), STATIC (`13`) | unchanged; `static: ok` |
| 17:24:38 | refine 1 | `Decide` → form leaf, bound of 2 rediagnoses | K diff (`14`), STATIC (`15`) | unchanged; `static: ok` |
| 17:25:13 | refine 1 | `Mitigate` → group `RecordMitigation`, `Confirmer`, `CommanderConfirm`, `EngineerConfirm` | K diff (`16`), STATIC (`17`) | 2 CHANGED lines: + reads, + writes `var:stillWrong`; `static: ok` |
| 17:25:52 | restart 1 | from `Incident`, level 1: change-log row, `Mitigate`'s contract revised, 7 parts frozen; no sibling uses the cell, so nothing else is redone | K freeze | frozen |
| 17:25:52 | refine 1 | `Postmortem` → group `PostmortemNeeded`, `DraftPostmortem`, `Close` | K diff (`18`), STATIC (`19`) | unchanged, `STUBS none`; `static: ok`, 0 warnings |
| 17:26:41 | converge | 16 parts frozen; `MAPPING.md` in full; paths `rounds`, `real-rediagnosed` | `check.sh --mapping` (`20`), PATHS (`21`) | 1 lint line (an "or" in an event); 2 paths generated, 30 not |
| 17:26:59 | converge | the severity check spelled out per literal; the event reworded | PATHS (`22`) | 1 generated, 31 not: `Decide`'s form fails to open, `double - int` |
| 17:27:19 | converge | `int(constants.maxRediagnoses)` | PATHS (`23`) | 10 generated, 10 pass, 6 not generated; ends 3/3, branches 20/21 |
| 17:27:30 | converge | final checks | K diff (`26`), `check.sh --mapping` (`27`), `FSM sequence` (`28`) | unchanged, `STUBS none`; `MAPPING.md: ok` |
| 17:28:00 | converge | every scripted path; dry run of the real path | `check.sh <work>` (`24`), `check.sh <work> scripted real-rediagnosed` (`25`) | 10 of 11 PASS, `rounds` FAIL: the re-opened form gave no reason; dry run PASS |
| 17:28:19 | converge | `Decide`'s message shows `state.reason` | `check.sh <work> scripted rounds gen-falseAlarm-3 gen-falseAlarm-2` (`29`) | 3 PASS |
| 17:29:18 | converge | paths `diagnosis-bound`, `postmortem-missing` for the owner's answers 6 and 7, with a stand-in row each | PATHS (`30`), `check.sh <work>` (`31`) | 10 generated, 10 pass; 13 of 13 PASS |
| 17:29:48 | converge | the real agent (step 5b), run in the background | `check.sh <work> claude real-rediagnosed` (`32`) | PASS, `resolved`; 3 agent calls |
| 17:30:17 | converge | its files read; last checks; `RESULT.md` | K diff (`33`), `check.sh --mapping` (`34`) | unchanged, `STUBS none`; `MAPPING.md: ok` |

## FRICTION

1. FRICTION: `validate --strict` and STATIC passed a form message whose arithmetic fails at run time (`constants.x - int(…)`: a chart constant is a CEL double, so `no such overload: dyn<double> - int`). No reference says so. The form would never have opened in any run; only `--paths` showed it, at the very end. Instead: `int(constants.maxRediagnoses)`. STATIC should evaluate entry expressions (messages, defaults, writes) as it does rules.
2. FRICTION: `authoring.md` ("On a revisit (a self-loop such as `invalid`, a send-back), each form's message gets the reason the previous visit ended with … whether the leaf has an events table or a trigger") does not hold for a table leaf: `src/core/instance.ts` appends it only after a `reask`. A rule's own `reason` on a self-loop is silently not shown, and chart.md's pattern for a bound ("an event back to the same form, `facts: { reason }`") depends on it. Only a hand-written path with a `forms` check found it. Instead: `${state.reason}` in the message.
3. FRICTION: a group has no scope of its own, so a cell only its members share (`stillWrong`) shows as a change of the group's contract and costs a restart, though no part outside it is affected. A composite is refused (D5), and the revised contract cannot be tried on the stub first (one stub using a root cell alone breaks D2), so the refinement had to come before the revision. Instead: logged as restart 1. `contract.mjs` could treat a cell read and written only by a group's members as inside it.
4. FRICTION: an optional file input is no read for `scopes.ts` (an optional variable is, on a leaf), so K show left `diagnosis.md` out of `Diagnose`'s reads, and the refined rule would have been a false CHANGED. `stub.md` does not say a stub must test such a file. Instead: the stub's rule reads it.
5. FRICTION: the generator solves `containsLoose(files[…], "literal")` but not `containsLoose(files[…], outputs.severity)`, a natural check of a file against a variable: 30 of 32 paths "not generated", with a message naming neither the function nor the operand. Instead: one clause per severity.
6. FRICTION: a file no state reads (`postmortem.md`, the process's own product) is in no contract, even when declared in the root's `outputs`: a refinement could drop it and K diff would say nothing. Instead: noted in its row.
7. FRICTION: a deadline (`"deadline": "15m"`) takes no parameter, and a rule may not read the clock, so with tables only the 15 minutes cannot be shortened for a test (`waits.md` asks for a parameter and a clock trigger). The expiry is proved by the rule cases only; the runs take the same route by a refusal. In `RESULT.md`.
8. FRICTION: step 3 has the several acts of a part drawn as stubs and then refined. When each is plainly one act, that is a second drawing of the same leaf. Instead: written as real leaves at once, their rows added and frozen after.
9. FRICTION: `stub.md` says a decline is never in a stub and is a later contract change, while step 2 says to ask now what changes a contract. Followed step 2: the declines' ends were in the contracts before the freeze, which avoided restarts.
10. FRICTION: `testing.md` says to run with a short `CHECK_LIMIT` (30), but an environment prefix is outside this session's permissions: two calls were refused. Instead: the default limit.

## Totals

- validate attempts: 0 calls of their own; 19 inside `check.sh` (14 static, 5 path runs), 1 with errors
- check.sh attempts: 22 (10 `--static`, 4 `--static --paths`, 3 `--mapping`, 5 path runs, one of them with the real agent); 2 more calls were refused by the permissions and did not run
- contract diffs: 8 (1 with changes)
- restarts: 1 (level 1, owner `Incident`)
- sub-agents used: 0
- owner calls: 1 (7 questions)
- wall time: 17:19:33 to 17:30:30, about 11 minutes
