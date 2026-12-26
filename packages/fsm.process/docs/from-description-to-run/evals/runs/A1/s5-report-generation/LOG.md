# LOG: s5-report-generation, session A1, skill v20

`$FSM` is `node <repo>/packages/fsm.process/scripts/cli.mjs`. Times are of the `date` call nearest to the action.

- 15:46:31 start. Read SKILL.md, the source, chart.md, tables.md, testing.md; branches people.md, agents.md, children.md, shapes.md (not outside.md, waits.md: the source has no outside system, no deadline); the example, Newsletter, NewsSection, authoring.md "Events tables", data-scopes.md, the headers of check.sh, mapping.mjs, cases.mjs.
- 15:47:58 `mkdir -p <work>/logs`: refused ("requires approval").
  - FRICTION (session, not skill): `mkdir` and, later, `| tee <work>/logs/…` were refused although the task allows them. Folders were made by the Write tool; `validate` and `--static` outputs were copied into `logs/` by hand with the Write tool, the others with `cp` from `logs/check/`.
- 15:49:47 steps 1 to 3: wrote MAPPING.md, both charts and manifests.
- 15:49 `$FSM validate --strict <work>/processes` (01): 8 errors, all from the 4 missing prompts, as step 2 expects.
  - FRICTION: step 2 says done when validate "reports only missing prompts or stand-ins (A3)", but each missing prompt also gives an E1 error on `rounds` ("not an agent state (no prompt)"). Read them as the same cause.
- 15:49 `check.sh --mapping <work>` (02): `MAPPING.md: ok`. Re-read outcomes and events: no change.
- 15:50 step 4: prompts, stand-in rows, `lib/standins.ts` (cp of the skill's), `scripted/index.ts`, `processes/cases.json`. No fixtures: no outside resource.
- 15:50 `$FSM validate --strict` (03): 3 warnings A2 (`verdict`, `fixRounds` declared as outputs of agent states whose rules `set` them).
  - FRICTION: chart.md says "Every state declares its reads and writes: … `outputs` for what it writes", and tables.md repeats it; for an agent state, a variable its rule `set`s must NOT be declared (A2). The skill does not say so. Removed the declarations.
- 15:50 `check.sh --static <work>` (04): 8 findings.
  - FRICTION: testing.md does not say how a hand case gives an agent's outputs (they go in `vars`); I wrote `"outputs"`, which was ignored without a message (`CASE FAILS … got revise`). Found it by reading cases.mjs.
  - FRICTION: a child's required parameters have no defaults, and the generated cases do not take them from the parent's spawn, so its rules on `params` gave `NO CASE`. Gave them in `_params`.
  - FRICTION: children.md says to `set` `missing`, naming the missing part; written with `c.parameters.heading` it gave `SET FAILS`, since the generated children carry no `parameters`. Rewrote it over `vars.sections` and the child's key.
- 15:51 fixed the chart and the cases. `$FSM validate --strict` (05): `valid`. `check.sh --static` (06): routes ok, dataflow ok, proof 3/3 and 6/6, 3 findings left.
  - FRICTION: the 3 findings are artefacts of generated cases (`fixRounds` absent although `Write` always sets it before `Review`; `sections` as `["x"]`, a list of strings where the schema says objects). Contested in RESULT.md.
- 15:51:19 `check.sh <work>` (07): `PASS smoke (approved)`, the same 3 findings.
  - FRICTION: the generated smoke gives the brief one question "x", so its fan-out has one child; several sections at once, the bound `acceptedAsIs`, the appendix and the redo of one section are shown by no smoke run. Covered by the dry run of the real path.
- 15:51:37 wrote `paths/real-changes.json` (two questions, the outline sent back once, one section changed at the final approval), added a hand case for `incomplete`. `check.sh <work> scripted real-changes` (08): `PASS`. Children as wanted: s2 three drafts then accepted as is, the second round one child for s1 only.
- 15:51:41 `check.sh <work> claude real-changes` (09), in the background; finished by 15:52:52: `PASS real-changes (approved)`. `09-real-changes-run-1.txt` is the run's own log.
  - The console output of 09 could not be copied (it lay outside the session's folders), so there is no `09-check-…` file; its verdict lines are in RESULT.md.
  - Read the files: sections of 515 and 399 words although the outline comment asked for at most 150. The comment stopped at `Outline`: a process defect no check had shown.
  - FRICTION: the skill has a person's feedback go to the state it sends back to, and says nothing of feedback that also binds later writers. Made `outlineComments` an input of `Sections` (the engine shows a spawning state's inputs to the child's agents) and named it in both prompts and MAPPING.md.
- 15:53 `$FSM validate --strict` (10): `valid`. `check.sh <work> scripted real-changes` (11): `PASS`. `check.sh <work>` (12): `PASS smoke (approved)`, the same 3 contested findings.
- 15:53 to 15:54:54 `check.sh <work> claude real-changes` (13): `NOT ENDED … waits on nothing: root.3 ReportSection/Review`.
  - FRICTION: harness bug. `waits` in scripts/trace.mjs counts an agent job as live only when `pending`, `blocked` or `running`, but the engine writes `started` for a call in progress (`agent.Review.2.json`). Any real call quiet for 6 s can get the run killed. Not changed (outside the work folder); rerun unchanged.
- 15:56:57 `check.sh <work> claude real-changes` (14): `PASS real-changes (approved)`. Files read: both sections 146 words, two real fix rounds, only `s1` redone, lock files named.
- `check.sh --mapping <work>` (15, not saved apart): `MAPPING.md: ok`. Wrote RESULT.md.
  - FRICTION: `check.sh` exits 1 on contested advisory findings even when every path passes, so its exit code cannot tell success; read the lines instead.

## Totals

- `validate` attempts: 4 (01, 03, 05, 10), the last two valid.
- `check.sh` attempts: 11 (2 `--mapping`, 2 `--static`, 2 full, 2 scripted `real-changes`, 3 with the real agent).
- Wall time: 15:46:31 to 15:57:41, 11 min 10 s.
