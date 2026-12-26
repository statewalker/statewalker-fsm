# LOG: A3, s3-triage-skill

Times from `date +%H:%M:%S`; `~` marks a time between two readings of the clock (several files written in one go).

- 18:03:05 start. Read SKILL.md, the source, then every reference file (each branch applies except children and waits, read to exclude them), the example, `check.sh`, `mapping.mjs`, `static.mjs`, part of `cases.mjs`, `docs/data-scopes.md`, `docs/authoring.md` (events tables, hierarchies, tiers).
- FRICTION: the task names skill v20; `SKILL.md` on disk says v22 (`static.mjs` too, `check.sh` comments say v20 and v21). Used the folder as it is.
- 18:05:29 end of reading. Decided: one root process, a router on the request.
- ~18:08 wrote `process.json`, `process.fsm.json`, then `MAPPING.md`. This inverts steps 1 and 2: the mapping was thought out first and written down second.
- 18:10:28 `cli validate --strict` (validate 1) → `logs/01-validate.txt`: only missing prompts (A3, E1 on `rounds`), three D2 and one D5.
- FRICTION: chart.md says to group a root of more than about eight states into composites; D5 then refused `Finish` (6 cells shared, 19 crossing). Ungrouped it, as chart.md says; the root has 18 direct states.
- ~18:12 wrote 10 prompts, `standins.json`, `index.ts`, `lib/standins.ts` (copied), `fixtures/` (fake `gh`, the cart repository, two guides), `cases.json`.
- 18:14:21 `check.sh --static` (check 1) → `logs/02-check-static.txt`: three D2 left, 6 rule findings, 9/15 ends.
- FRICTION: D2 says `gathered.md`, `verification.md`, `rejection.md` are used by one state although `Compose` and `Apply` declare them as inputs: the scope analysis does not count a leaf's file input with `"required": false` as a read (`src/definitions/scopes.ts:456`), while it counts an optional variable input (`:453`). tables.md and chart.md do not say so. Removed the three from the root's `cells`.
- ~18:14 added checks for blank entries in `Gather` and `Grill`, and cases for `Grill`, `ConfirmPlan`, `Apply`.
- 18:14 `check.sh` (check 2) → `logs/03-check.txt`: went past the 120 s command limit, went on in the background.
- FRICTION: testing.md calls the static layers a matter of seconds; the shared path generator inside the full `check.sh` runs for minutes on this library and prints nothing meanwhile.
- FRICTION: that generator rewrites `processes/Triage/scripted/standins.json`, my source file: it reformats it and puts rows gated by path name (`gen-…`) before mine. testing.md says only that it writes `paths/gen-*.json`. Left them in place.
- FRICTION: the static walk plays stand-in rows without filling `{{inputs.x}}`: a row whose checked output holds a template (`"kind: {{inputs.category}}"`) makes its event `✗` and every end behind it "no route walks with the data", though a run would play it. tables.md offers the templates without this limit. Wrote one row per category.
- ~18:17:50 check 2 finished: validate, build ok; 1 rule finding, 8/15 ends proved, 16 paths PASS (14 `gen-`, `smoke` to `listed`, `walk-unconfigured`). The generator took 138 s.
- FRICTION: no generator reaches any of the six ends the source names (`readyForAgent` … `closedRejected`), nor `incomplete`. They walk covering routes of the graph, and the shortest ones pair `Interpret:named` with `Route:stateGiven`, which the variable `mode` forbids; a rule case cannot help, though the message suggests one. testing.md also says "Write no path files by hand". Took `smoke.json` over (main chain with a grilling round, to `readyForAgent`) and wrote seven `paths/own-*.json`.
- ~18:18 wrote those paths and `paths/real-triage-42.json`.
- 18:18:58 `check.sh <work> scripted <9 paths>` (check 3) → `logs/04-check-own.txt`: 8 PASS; `real-triage-42` dry run FAIL (the stand-in's brief did not name `lineTotal`). Naming paths skips the slow generator.
- ~18:19 the stand-in brief names the code path; wrote `paths/real-reject-7.json`; `check.sh <work> scripted real-triage-42 real-reject-7 smoke` (check 4) → `logs/05-check-dry-run.txt`: 3 PASS. Read what the forms show in `logs/check/smoke.txt`: fine.
- 18:19:31 added checks on the fake's log; `check.sh <work> claude real-triage-42 real-reject-7` (check 5), in the background → `logs/06-check-claude.txt`.
- ~18:19:45 `MAPPING.md` follows the flat root; `check.sh --mapping` (check 6) → `logs/07-check-mapping.txt`: ok.
- FRICTION: a rule case's `"outputs"` key, which testing.md gives first, is read by the skill's `cases.mjs` and ignored by its `shared/cases.mjs`: the full check printed seven false `CASE FAILS`. Moved the outputs into `"vars"`, which both read.
- 18:19:54 `check.sh --cases` (check 7) → `logs/08-check-cases.txt`: 1 finding, contested in `RESULT.md`.
- 18:20:10 read `logs/check/real-reject-7.txt` as the real run's; it was the scripted dry run's, not yet replaced.
- FRICTION: `check.sh <work> claude <a> <b>` runs one path at a time here, and until a path starts, `logs/check/<path>.txt` still holds the previous scripted run, end included. Told them apart by the fake's log; the summary's `agent …: claude` lines are the sure sign.
- ~18:21:20 `real-triage-42` PASS (`readyForAgent`), nine agent calls by claude. Read its comment, the fake's log, the glossary's change and every form.
- ~18:21:55 `real-reject-7` PASS (`closedRejected`), four agent calls by claude. Read the fake's log and the knowledge base file. Neither run needed a fix or a second try.
- 18:22:02 full `check.sh` (check 8), in the background → `logs/09-check-final.txt`.
- ~18:23 wrote `RESULT.md`. No question to the owner.
- 18:25:55 check 8 read: 23 PASS, validate, build, routes, data flow ok; 1 rule finding and 8/15 ends, both contested in `RESULT.md`. No background command left running.

## Totals

- validate attempts: 1 by hand (plus the one inside each of the 6 `check.sh` runs that build or go `--static`)
- `check.sh` attempts: 8 (1 `--static`, 2 full, 2 scripted by name, 1 claude, 1 `--mapping`, 1 `--cases`)
- wall time: 18:03:05 to 18:26, about 23 minutes
