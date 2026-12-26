# LOG: A2, s2-incident-runbook

Entries were written in batches; times are from `date`, so actions between two readings share a range.

- 17:29:21 start. Read SKILL.md, the source, then chart, tables, testing, people, agents, waits, outside, shapes and the example.
  - FRICTION: the task names skill v20; SKILL.md's heading says v21, testing.md's says v20, and testing.md mentions v21 features. Followed the files as they are.
- 17:29–17:31 read `check.sh`, `mapping.mjs`, `ask-owner.sh`, `docs/data-scopes.md`, part of `docs/authoring.md`.
- by 17:31:03 `ask-owner.sh <work> logs/owner-1.md`: 4 questions, 4 answers, each my default (`logs/owner-1.json`).
- 17:31–17:32 checked addressee roles in `src/core/engine.ts` and `src/definitions/scopes.ts`; wrote MAPPING.md, chart, manifest, prompts, stand-ins; copied `standins.ts`.
- by 17:32:46 `cli.mjs validate --strict` (logs/01-validate.txt): 1 error (no `revise` transition on `Postmortem`), D2 and D5 on the composite `Assess`.
  - FRICTION: chart.md says a root of more than about eight states groups its phases into composites, but D5 fails `--strict` for the only group that shares cells here (`Diagnose` and `Decide`: 1 shared, 5 crossing). Ungrouped it; the root has 10 states.
  - FRICTION: tables.md says of `rounds` "sends it back (`revise`, the transition …)" beside a form's `reask`, "a self-transition it adds"; it does not say plainly that `revise` must be written by hand. Added it after the E1.
- by 17:32:46 `check.sh --mapping` (logs/02-check-mapping.txt): 1 line, an " or " in `PostmortemRoute.due`. Reworded.
- by 17:33:16 `validate --strict` (logs/03-validate.txt): `valid: Incident`. `check.sh --static` (logs/04-check-static.txt): all layers ok, 3/3 ends proved.
- by 17:33:48 added `processes/cases.json` (8 cases); `check.sh <work>` (logs/05-check.txt): 3 PASS, `walk-resolved` NOT ENDED at `ConfirmBack`.
  - FRICTION: testing.md promises a smoke path to a success end. The generated one ended `escalated`: nothing lets a chart or MAPPING.md say which ends are successes. Took `smoke.json` over (it ends `resolved`).
  - FRICTION: the generated `walk-resolved` assumed a severity other than SEV1 while the stand-in for its parameters returns SEV1. Took it over; it now also runs both rediagnoses and the refused third.
  - FRICTION: the shared generator printed 25+ "not generated" lines: it cannot build an agent output passing `Diagnose`'s check, and does not use the stand-in rows. No per-loop or per-branch path came from it past `Diagnose`.
- by 17:34:41 `check.sh <work>` (logs/06-check.txt): 4 PASS (smoke `resolved`). `check.sh <work> scripted real-rediagnose` (logs/07-check-dry-real.txt): PASS (`resolved`).
  - FRICTION: `logs/check/shared-static.txt` reports 2 errors (`NO CASE … expired`) for the `"when": "false"` timer rule that waits.md prescribes; the skill's own layer accepts it. Contested in RESULT.md.
  - FRICTION: `check.sh` prints only the count of the shared checker's errors and warnings ("2 error(s), 5 warning(s)"); their text is only in `logs/check/shared-static.txt`, which no reference file mentions. Three of those warnings were useful.
- after 17:34:41 `check.sh <work> claude real-rediagnose`, detached (logs/08-check-claude.txt): PASS (`resolved`); read its `diagnosis.md` and `postmortem.md` against the outcomes: met.
- after 17:35:04, while that run was in its last state (it runs from its own bundle), made `severity` and `affectedServices` required outputs of `Diagnose`: the shared checker's three READ BEFORE WRITE warnings were right.
- by 17:35:59 `validate --strict` (logs/09-validate.txt): valid. `check.sh <work>` (logs/10-check.txt): 4 PASS, the three warnings gone. `check.sh --mapping` (logs/11-check-mapping.txt): `MAPPING.md: ok`.
- by 17:36:47 `check.sh <work> claude real-rediagnose` on the final chart (logs/12-check-claude.txt): PASS (`resolved`). Wrote RESULT.md.
- 17:36:50 read the second run's files: outcomes met. Both background commands had exited.
  - Known blemish: `Diagnose` and `Decide` keep the deeper indentation they had inside `Assess` in `process.fsm.json`; no effect on the chart.

## Totals

- validate attempts: 3 (logs 01, 03, 09)
- check.sh attempts: 9 (2 `--mapping`, 1 `--static`, 3 full, 1 dry run of the real path, 2 real)
- wall time: 17:29:21 to 17:36:50, 7 min 29 s
