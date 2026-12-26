# LOG: A1, s8-onboarding (skill v20)

Paths are relative to the work folder; `check.sh` and `ask-owner.sh` are the skill's, `cli` is `node <repo>/packages/fsm.process/scripts/cli.mjs`. Times are read from `date` at the end of each batch of actions; several entries of one batch share its time.

## Actions

| time | what | command | result |
| --- | --- | --- | --- |
| 16:43:16 | start: read SKILL.md, the source, all nine reference files, the example, the skill's scripts | Read, `cat` | all the kinds of stage in the source need people, agents, children, outside, waits and shapes |
| 16:43–16:46 | read `docs/authoring.md`, `docs/data-scopes.md`, Newsletter, and in `src/` the table compiler, table trigger, timers, agent visits | Read, Grep, `sed -n` | how forms on an agent state, re-asks and `at` timers behave |
| 16:46:31 | three questions to the owner | `ask-owner.sh <work> logs/owner-1.md` | answered: no third review; escalate at once; `incomplete` end |
| 16:50:43 | both charts and manifests written; validate 1 | `cli validate --strict processes` → `logs/01-validate.txt` | 6 E1 errors: no `int(timestamp)` in the engine's CEL; and the missing prompt (A3 and its E1) |
| 16:52:14 | dates counted with integer arithmetic (`CountDays`, `Schedule`); prompt, stand-ins, `cases.json`, `MAPPING.md`; validate 2 | → `logs/02-validate.txt` | 2 warnings A2 (`cancelCause`, `cancelReason` declared on the agent state) |
| 16:52:14 | mapping lint | `check.sh --mapping <work>` → `logs/03-check-mapping.txt` | `MAPPING.md: ok` |
| 16:52:24 | the two outputs undeclared; validate 3 | → `logs/04-validate.txt` | `valid:`, no warnings |
| 16:52:24 | static layers | `check.sh --static <work>` → `logs/05-check-static.txt` | routes ok, dataflow ok, 7 rule findings, proof 4/6 and 2/2; smoke generated, unusable |
| 16:53:15 | `PickTeam` cases added; smoke taken over; paths `as-it-stands`, `escalation`, `real-changes` written; full check | `check.sh <work>` → `logs/06-check.txt` | 5 findings left (contested); PASS on 3 of 3 paths |
| 16:53:39 | dry run of the real path; path `unconfirmed-withdrawn` added | `check.sh <work> scripted real-changes unconfirmed-withdrawn` → `logs/07-check-dry-run.txt` | PASS `real-changes`; REFUSED `unconfirmed-withdrawn` (a race in the path, below) |
| 16:54:04 | the withdrawal moved to the review; full check | `check.sh <work>` → `logs/08-check.txt` | PASS on 4 of 4 paths |
| 16:54:04 | real agent started in the background | `check.sh <work> claude real-changes` → `logs/09-check-claude.txt` | PASS, `completed` (seen done at 16:54:31) |
| 16:55:53 | two text edits in `Onboarding` (the review form's "rounds left", `Prepare`'s `roles`); full check | `check.sh <work>` → `logs/10-check.txt` | PASS on 4 of 4 paths; the same 5 contested findings |
| 16:55:53 | real agent again, on the final charts | `check.sh <work> claude real-changes` → `logs/11-check-claude.txt` | PASS, `completed`; two agent calls |
| 16:56:38 | `RESULT.md` written, this log finished; mapping lint once more | `check.sh --mapping <work>` → `logs/12-check-mapping.txt` (its one line, saved by hand) | `MAPPING.md: ok` |

## FRICTION

- FRICTION: the generated smoke path could not run. It answers the optional `withdraw<State>` forms (which cancels the run), gives an empty name and start date for an event that needs them, and repeats one child's answers for every child although the children differ by `team`. `testing.md` says to write no path files by hand. Instead: took `smoke.json` over and wrote three more paths.
- FRICTION: nothing says how to smoke-run a process whose success route needs timers. `testing.md` says the smoke route avoids timers and `waits.md` that no test needs a short window, but here every success route waits for three dates, and the escalation is due before them. Instead: a start date in the past, and the parameter `escalationLeadDays` set to -1000 in the paths.
- FRICTION: the proof marks events of `at` timers ✗ (`static.mjs` treats only `after` as sent by the engine), although `waits.md` recommends `at` for dates. So "every end proved" (step 5) cannot be reached. Instead: contested; the smoke run took those steps.
- FRICTION: layer 2 reports GAP on a leaf that only waits for a timer, the pattern `waits.md` gives. Contested.
- FRICTION: layer 2 tries `decision: ""` on an `approval` ask and reports DECLINE; the approval's two values are not in its cases. Contested.
- FRICTION: "the next working day" needs the current day. The skill forbids reading the clock in a rule and offers only a fixed `after`; the lint flags `state.enteredAt`, which `docs/authoring.md` documents as data. Instead: used `state.enteredAt` in `PlanRetry`, contested the IMPURE line.
- FRICTION: `tables.md` lists date arithmetic as something no table can say. Integer arithmetic on the split date works, working days included. `timestamp()` exists, but `int(timestamp)` does not, and nothing says so: it cost the first validate. Instead: `CountDays` and `Schedule`, no departure except public holidays.
- FRICTION: chart.md says every state declares what it writes, but an agent state that declares a variable a rule `set`s gets warning A2, which fails `--strict`. Instead: left `cancelCause` and `cancelReason` undeclared on `WriteEmail`.
- FRICTION: `shapes.md` asks for a withdrawal form on "an agent at work", but the engine evaluates that state's rules only once the agent has returned, so the form cannot interrupt it. Kept, recorded as a limit in `RESULT.md`.
- FRICTION: a withdrawal form next to another form turns off the engine's re-ask while it is open, so a table must take every answer itself. `people.md` and `shapes.md` do not say so. Instead: explicit rules (`dateUnusable`) and a check state after the request form.
- FRICTION: `check.sh` reported "an answer breaks the form's schema" for an answer that came after its form had closed (`logs/07-check-dry-run.txt`: "gone: surface deleted"). The cause was the instant stand-in leaving the state first. Instead: moved the withdrawal in that path to a state that waits.
- FRICTION: `roles` on a state is described, but its form is not shown and the example has none. Used a list of role names, which validates; the sequence diagram gives every form of a state to the first role listed.
- FRICTION: `children.md` asks for one composite per kind in a branch child, chart.md for composites only where states share cells. Instead: `TeamPreparation` is flat.
- FRICTION: `agents.md` says a child of forms and tables cannot fail, `children.md` says to route `childFailed`. Instead: routed it to an end.

## Totals

- validate attempts: 3 (`logs/01`, `02`, `04`)
- check.sh attempts: 9 (`logs/03`, `05`, `06`, `07`, `08`, `09`, `10`, `11`, `12`): 2 `--mapping`, 1 `--static`, 4 scripted, 2 with the real agent
- owner calls: 1, three questions
- wall time: 16:43:16 to 16:56:38, 13 min 22 s
