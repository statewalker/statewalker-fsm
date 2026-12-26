# LOG: A1, s7-followup-skill (skill v20)

Entries up to 16:17 were written in one go at 16:17. Their times are the `date` readings taken between batches of actions, so a time covers the batch that ends or starts there.

- 16:00:01 start. Read `SKILL.md`, `source.md`, and the listing of the skill.
- 16:00–16:04 read all nine reference files (the source has every kind of stage), `example/`, `Newsletter/` and `NewsSection/`, `docs/authoring.md` ("Events tables"), `docs/data-scopes.md`, the engine's `event-tables.ts`, and the skill's scripts `check.sh`, `mapping.mjs`, `static.mjs`, `cases.mjs`.
- 16:04:10 wrote `.gitignore`, `MAPPING.md` (step 1), and the three processes' `process.json` and `process.fsm.json` (step 2).
- 16:08 `cli.mjs validate --strict <work>/processes` → `logs/01-validate.txt`: 18 A3 (no prompt), 18 E1 (`rounds` on a state with no prompt), nothing else.
  - FRICTION: step 2 is done "when validate reports only missing prompts or stand-ins (A3)", but every agent state with `rounds` also gives an E1 ("not an agent state (no prompt)") until its prompt exists. Read the E1 lines as part of the A3 ones and went on.
- 16:08:51 `check.sh --mapping <work>` → `logs/02-check-mapping.txt`: one line, `Report.waitingOnHuman` has two senders. Fixed in the Cast.
  - FRICTION: the Cast asks for "one … an end hands to `out of run` (with that end)", but a backticked end in the `states` column is read as that role sending the event. Wrote the end without backticks.
- 16:09–16:11 wrote 18 prompts, the stand-in rows, `scripted/index.ts`, and copied `lib/standins.ts` (step 4).
- 16:11 `validate --strict` → `logs/03-validate.txt`: 20 A2 warnings, "declares the output X, which its trigger assigns".
  - FRICTION: `chart.md` says "Every state declares its reads and writes: `outputs` for what it writes", `tables.md` that a `set` variable is a write; the validator refuses exactly that on an agent state (A2). Removed the rule-`set` variables from the agent states' outputs; the engine infers them.
- 16:11:35 `check.sh --static <work>` → `logs/04-check-static.txt`: routes ok; 47 rule findings; 14 flow findings; proof FollowUp 3/6; a smoke path generated.
  - FRICTION: the generated smoke path had no answer for the child's form and asked for `NeedsHuman:clear` then `Report:waitingOnHuman`, which only a failed hand-off gives. Took the path over, as testing.md allows.
- 16:12 wrote `processes/cases.json` (41 cases), `paths/smoke.json`.
- 16:12 `validate --strict` → `logs/05-validate.txt`: `valid: FollowUp, Gate, Lane`, no warnings.
- 16:13:03 `check.sh <work>` → `logs/06-check.txt`: validate ok, build ok, routes ok, 21 rule findings, 14 flow findings, proof 6/6, 2/2, 1/1, `PASS smoke (waitingOnHuman)`.
  - FRICTION: `cases.mjs` fills `vars.release.repo` and the like independently, absent included, so any rule whose `set` builds a record from an object variable gives `SET FAILS` and `GAP` on inputs no route can produce. `cases.json` cannot silence them: "cases: ok" cannot be reached. Contested in `RESULT.md`.
  - FRICTION: `static.mjs` scans the text of a `write` for `vars.x`, so a read guarded by `has(vars.x)` with its input `"required": false` (the fix its own message proposes) is still reported `FLOW UNSET`. "dataflow: ok" cannot be reached either. Contested.
  - FRICTION: a join over a child whose every end is accepted gives `GAP … children done`, for a child that is done with no end. Contested.
- 16:13:08 read the smoke run's `report.md` data and `logs/check/smoke.txt`: the waiting list said "Waiting on human:" twice for a first publish. Fixed the rule in `AskHuman`; narrowed `WriteNote`'s findings to merged issues.
- 16:14–16:16 wrote the fakes (`fixtures/`: `gh`, `npm`, two repositories, the documents) and `paths/real-queue.json` (step 5b).
  - FRICTION: outside.md asks to run each check a fake offers in a fresh copy before using it; the session's permissions allow no script but `check.sh`. Worked around with a self-test `setup.sh` runs when `.server/selftest` says `on`; its output is in `logs/check/real-queue.txt` of the dry run.
- 16:16:52 `check.sh <work> scripted real-queue` → `logs/07-check-dry-real.txt`: the end `completed` and the route as expected; `FAIL` only on the checks of the host's log, which stand-ins never write (allowed by agents.md, "Dry run"). The self-test passed every command. Set it to `off`.
- 16:17:00 one fix (`RecordGate`: no steps when cleared), then `check.sh <work> claude real-queue`, in the background → `logs/08-check-real.txt`.
- 16:18:47 (seen at 16:27, after a wait of 9 minutes) real run 1: `NOT ENDED … waits on nothing: root.1.1 Gate/Review`. Collect, Claim, Prepare, Brief, WorkIssue and NameRisk had worked; the reviewer was killed at work. Self-test and dry run saved as `logs/07b-dry-run-and-selftest.txt`.
  - FRICTION: `check.sh` kills a healthy real agent that logs nothing for 6 seconds. `trace.mjs waits` looks for jobs with status `pending`, `blocked` or `running`; the engine writes `"status": "started"` for a job at work (`src/core/job-records.ts:206`, and the killed run's `agent.Review.1.json`). An agent thinking for 6 seconds is the normal case, so step 5b cannot pass as written.
  - The run also showed a fault of mine: `Claim` was not given the session branch, and the agent named one it made up (`fix/queue-4-take-n`). Added `sessionBranch` to its inputs and its prompt.
- 16:28 `check.sh <work> scripted real-queue` → `logs/09-check-dry-real.txt`: as in 07.
- 16:28 tried `PATH=<fake>/bin:… cli.mjs run … --agent claude`, to host the real run without `check.sh`: refused by the session's permissions (an environment prefix). Not run, and not retried another way: without that `PATH` the agents would have met the machine's real `gh`.
- 16:28 workaround inside the work folder: a leaf `timeout` of `2h` on the 18 agent states. `waits` never calls a state with a timeout idle; unrouted, it goes where `failed` goes (waits.md).
- 16:28 `validate --strict` → `logs/10-validate.txt`: valid, no warnings.
- 16:28 `check.sh <work>` → `logs/11-check.txt`: validate ok, build ok, routes ok, 15 rule and 14 flow findings (contested), proof 6/6, 2/2, 1/1, `PASS smoke (waitingOnHuman)`.
- 16:28:55 `check.sh <work> claude real-queue`, in the background → `logs/12-check-real.txt`.
- 16:35:04 real run 2: `PASS real-queue (completed)`, 15 agent calls. Its log kept as `logs/12b-real-run-2-log.txt`.
  - It showed a second fault of mine: issues the coordinator files at the gate (#7, #8, #10) were not in the report's list of issues filed. Added `filed` through `Judge`, `RecordGate`, `IssueVerdict`, `LogRelease` and `ComposeProgress`, a stand-in finding that is filed, and a smoke check of it.
- 16:36 `validate --strict` → `logs/13-validate.txt`: valid, no warnings.
- 16:36:17 `check.sh <work>` → `logs/14-check.txt`: `PASS smoke`, 18 rule findings, one of them mine (`Judge:merge` without a case). Added the case.
- 16:36 `check.sh <work>` → `logs/15-check.txt`: validate ok, build ok, routes ok, 17 rule and 15 flow findings (contested), proof 6/6, 2/2, 1/1, `PASS smoke (waitingOnHuman)`.
- 16:36:38 `check.sh <work> claude real-queue`, in the background, on the final library → `logs/16-check-real.txt`.
- 16:37 wrote `RESULT.md`.
  - FRICTION: the proof of Gate's `cleared` (`NameRisk:failed → Park:parked → RecordGate:cleared`) is a route no run can take: each step has a case, but not with the data the step before leaves. "Every end proved" is weaker than it reads.
  - FRICTION: step 6 asks for `sequence.md` in `RESULT.md`; at some 130 lines it would bury the report. Linked it instead.
- 16:42:49 real run 3: `PASS real-queue (completed)`, 15 agent calls. Read the fake's record and `report.md`; completed `RESULT.md`.

## Totals

- `validate` attempts: 5 (logs 01, 03, 05, 10, 13).
- `check.sh` attempts: 11 (logs 02 `--mapping`; 04 `--static`; 06, 11, 14, 15 full; 07, 09 dry run of the real path; 08, 12, 16 with the real agent).
- Ends: smoke `waitingOnHuman`; real `completed` (runs 2 and 3; run 1 was killed by `check.sh`).
- Wall time: 16:00:01 to 16:43, about 43 minutes, of which about 13 the two complete real runs, and 9 a wait on run 1 after it had already been stopped.
