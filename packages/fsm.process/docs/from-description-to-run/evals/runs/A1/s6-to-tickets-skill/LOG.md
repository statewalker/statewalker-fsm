# LOG

Several actions were sent together, so entries between two `date` calls carry the time of the call
that closed them ("by"). This file was first written at 16:40, from the session's own record, not
entry by entry as each action happened.

- 16:33:19 start. Read SKILL.md and the source; listed the skill folder.
- by 16:33:37 read reference/ chart, tables, testing, people, agents, outside, shapes, children (not waits: the source has no wait or deadline); the example; `standins.ts`, `check.sh`, `mapping.mjs`; `docs/authoring.md`.
- by 16:34:47 read `static.mjs` (how the smoke path picks parameters) and the Newsletter chart.
- by 16:37:21 wrote `.gitignore`, `MAPPING.md`, `process.json`, `process.fsm.json`, four prompts; copied `standins.ts`.
- by 16:37:21 `cli.mjs validate --strict <work>/processes` → `logs/01-validate.txt`: P6 (stand-ins not written yet), A2 on `Fetch.status`, D2 on `codebase.md` and `reference.md`.
- by 16:37:21 `check.sh --mapping <work>` → `logs/02-mapping.txt`: `MAPPING.md: ok`.
  - FRICTION: D2 told me to declare `reference.md` lower although `Explore` and `Draft` read it. `scopes.ts` counts an optional input **variable** of a leaf as a read, but an optional input **file** as none (lines 452-457). The skill asks for `"required": false` on inputs some routes lack, so a file shared that way cannot be declared in `cells`. I removed both files from the root's `cells`; the leaves still declare them.
  - FRICTION: chart.md says every state declares what it writes; A2 refuses an agent state declaring a variable its own rule `set`s (`status`). I left it undeclared on `Fetch` and declared it in the root's `cells`. The skill does not mention A2.
- by 16:39:10 fixed both; wrote the stand-ins, `cases.json`, the fakes (`fixtures/`) and `setup.sh`.
- by 16:39:10 validate → `logs/03-validate.txt`: `valid: ToTickets`.
- by 16:39:10 `check.sh <work>` → `logs/04-check.txt`: 10 rule findings, proof 1/7, FAIL smoke (got `noSource`).
  - FRICTION: testing.md says a case's `_params` sets start parameters. `cases.mjs` reads `_params` only at the top of the file, one set per process; inside a case it is ignored. An agent's outputs have no documented place: an `outputs` key is ignored too. Both must go in the case's `vars`. Found by reading `cases.mjs`; I moved them there.
  - FRICTION: a decision reading only parameters gets `NO CASE` for each branch its defaults do not take, and the proof fails with it, until each has a hand case. testing.md mentions this only for rules reading several inputs together.
  - FRICTION: the generated smoke path uses the parameters' defaults, not values fitting its route: `conversation` with default `""` sent it to `noSource`. I made `conversation` required, without default, with an `examples` value (`static.mjs` reads `examples`; the skill does not say so).
- by 16:40:02 `check.sh <work>` → `logs/05-check.txt`: 3 findings, proof 7/7, PASS smoke.
  - FRICTION: once a `real-*` path exists, its parameters become the base of every hand case (`pathParams`), so a case that leaves a parameter out to mean "not given" silently gets the path's value. I wrote `""` in the cases. The truly absent parameter (`has()` false) is then in no hand case.
- by 16:40:02 wrote `paths/real-github.json`; dry run `check.sh <work> scripted real-github` → `logs/06-check-dry-run.txt`: FAIL, got `checkFailed`. My fault: a `Publish` stand-in row matched on `feedback`, which `Publish` does not get.
- by 16:40:29 matched that row on `tickets`; made the `partlyPublished` rule check its record's shape (SET FAILS); `check.sh <work>` → `logs/07-check.txt`: all ok, proof 7/7, PASS smoke.
- by 16:40:29 dry run → `logs/08-check-dry-run.txt`: PASS real-github.
  - FRICTION: agents.md says to copy the smoke path for the real run. The generated smoke path takes the local-files branch and passes one agent state of four; outside.md wants the real path to take the main chain acting on the outside system. I wrote `real-github` by hand for that.
- 16:40:36 added the checks on the fake tracker's record to `real-github`; started `check.sh <work> claude real-github` in the background → `logs/09-check-claude.txt`.
- by 16:41:05 it stopped: `NOT ENDED … waits on nothing: ToTickets/Explore`, with the agent at work (its log kept in `logs/09-real-github-stopped.txt`).
  - FRICTION (blocking): `trace.mjs` line 282 takes a job as running when its status is `pending`, `blocked` or `running`; the engine writes `started` (`job-records.ts` line 206; `agent.Explore.1.json` showed it). So `check.sh … claude` stops any agent state quiet for six seconds. Neither `CHECK_LIMIT` nor any documented option turns this off. Workaround: `trace.mjs` never calls a leaf with a `timeout` idle, so I added `"timeout": "30m"` to the four agent states for the real run only.
- by 16:41:45 tried `cp -r` to make a separate work folder for that: refused by the permissions (flags). Edited the chart in place instead; kept both versions in `workaround-real/`.
- 16:41:45 `check.sh <work> claude real-github` → `logs/10-check-claude.txt`: PASS real-github (published), finished by 16:43:30.
- by 16:43:44 restored the chart from `workaround-real/process.fsm.delivered.json` (`diff`: the four timeout lines only); `check.sh <work>` → `logs/11-check.txt`: all ok, proof 7/7, PASS smoke.
- by 16:43:52 read the real run's tickets, tracker record and files against the outcomes.
- by 16:44:19 wrote `RESULT.md`; then corrected one quotation in it and finished this log.

## Totals

- `cli.mjs validate` attempts: 2 (1 clean). `check.sh` also validates on each full run.
- `check.sh` attempts: 9: `--mapping` 1; full 4 (2 passing smoke with every layer ok, 1 passing smoke with findings, 1 failing); scripted dry run 2 (1 passing); real agent 2 (1 stopped by the harness, 1 passing).
- Wall time: 16:33:19 to about 16:44:30, 11 minutes.
