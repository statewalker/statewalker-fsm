# LOG: A3b, s3-triage-skill

Entries are ordered by time. They were written into this file in two batches (19:37 and at the end), from the times of
the commands and of the files in `logs/`, not one by one as each action ended.

- 19:17:35 start. Read `SKILL.md`, the source, then the nine reference files, `example/`, the scripts, `docs/authoring.md` ("Events tables", "State hierarchies").
- FRICTION: the task names skill v20; `SKILL.md` and `testing.md` say v22, and the example's smoke path says v20. Followed the text as it is on disk.
- 19:20:15 wrote `logs/owner-1.md` (two questions: what is an unusual change; who decides after the verification).
- 19:20:17 `ask-owner.sh <work> logs/owner-1.md`: answered in 16 s: `unusual` b (a direct move of an unlabeled item is not flagged), `afterVerify` a (the maintainer decides).
- 19:23 wrote `process.json`, `process.fsm.json` (composites Survey, Locate, Evaluate, Outcome).
- 19:23:38 `validate --strict` (01): A3 and E1 for the 8 missing prompts as expected; D2 on six cells; D5 on Locate and Outcome.
- FRICTION: chart.md asks to group a root of more than about eight states into composites, and D5 refuses two of the four natural groups. Kept those flat (its own escape clause), so the root has 13 children; said in `MAPPING.md`.
- FRICTION: D2 does not count an input marked `"required": false` as a use, so a file written in one state and optionally read in another cannot be declared in the common parent's `cells`, against chart.md ("a file that two states use is declared in the cells of their nearest common parent"). Removed the five files from `cells`.
- FRICTION: `validate` prints its findings on stderr, so `validate … | tee log` saves an empty file. Restored 01 and 02 by hand from the terminal output.
- 19:26 wrote `MAPPING.md`, 8 prompts, stand-ins, `processes/cases.json`; copied `standins.ts`.
- FRICTION (order): `MAPPING.md` was written with the prompts, after the first chart, not before it as step 1 asks; the stage table was worked out first but not saved.
- 19:26:53 `validate --strict` (02): five D2 warnings. 19:27:02 (03): `valid: Triage`.
- 19:27:05 `check.sh --static` (04): 5 rule findings (cases reading several inputs), proof 1/12. Added cases and `_params`.
- 19:27:34 `check.sh --static` (05): 1 finding (a case expected `reask`, an agent's is `revise`), proof 5/12.
- FRICTION: testing.md says `expect` is "the event, `wait` or `reask`"; for an agent state the send-back is `revise`, which it does not say.
- 19:28:19 `check.sh` (06): 1 of 4 paths passed; the shared generator could build only `unconfigured`.
- FRICTION: shapes.md prescribes one object parameter without default for a value set the source may lack (`labels`); both generators fill it with `{}`, which takes `unconfigured`, so nothing past `Setup` is generated, and `_params` in `cases.json` does not reach the generator. It worked once hand-written paths gave the parameter.
- FRICTION: the shared checker does not read a case's `"outputs"` (testing.md documents them), and reported 6 `CASE FAILS` the first checker passes. Moved the outputs into `vars`.
- FRICTION: the shared checker reports `MISSING OUTPUT` for a file written by two `write`s with complementary `when`s. Merged them into one.
- 19:30 changed the chart: `ConfirmMove` before `Gate` (one check fewer in `Gate`), `override` listed before `triage`; stand-in rows made explicit.
- 19:30:47 `check.sh --static` (07): all ok, proof 5/12.
- FRICTION: the proof cannot walk any end behind an agent state whose rule reads an earlier variable: `cases.mjs` evaluates a stand-in row without the row's `when` values, so the row produces no event, and `static.mjs` walks such a state only with those rows. A chart cannot fix that. Contested in `RESULT.md`; each such end is run by a path instead.
- FRICTION: the skill says "write no path files from scratch", but the generator could make none for the domain ends. Wrote them by hand.
- 19:32 wrote the fakes (`fixtures/`: a `gh` for issues and pull requests, a checkout, three documents), `smoke.json`, 10 `gen-*` paths and `real-triage.json`.
- FRICTION: outside.md asks to run each check a fake offers before use; this session may not run `node` on its own files, so the fake `gh` was first exercised by the real run. No `git init` either (no git in this session): the checkout is a plain folder.
- 19:33:49 `check.sh` (08): every path passed.
- FRICTION: the shared generator deletes every `paths/gen-*.json` before generating, also one without `"generated": true` (`shared/smoke.mjs`, line 1034), although testing.md says to take a generated path over by deleting that key. It deleted the 10 paths just written. Rewrote 9 of them as `own-*`.
- FRICTION: `static.mjs` counts only `gen-*` and the smoke as covering an end, so a taken-over `walk-<end>.json` would be written over too (read in the code, not tried).
- FRICTION: the generator merges its own rows into `scripted/standins.json` (about 50 gated blocks ahead of the session's rows), which makes the delivered file hard to read.
- 19:35:52 `check.sh` (09): 27 paths of 27 passed; proof 6/12.
- 19:36:00 `check.sh <work> scripted real-triage` (10, the dry run): PASS.
- 19:36:03 `check.sh <work> claude real-triage` (11) started in the background.
- 19:36 `check.sh --mapping`: `MAPPING.md: ok` (output not saved to a file). Read `logs/check/smoke.txt`: the forms show the assessment, the report, the grilling notes.
- 19:38 `check.sh <work> claude real-triage` (11): `PASS real-triage (readyForAgent)`, about 2 min. Read its forms, the fake tracker's log (one comment, one label change) and the checkout's diff (GLOSSARY.md, one ADR).
- 19:38:58 `check.sh <work> claude real-attention` (12): `PASS real-attention (withdrawn)`, for `Search`, which the first real path does not run. It had no scripted dry run first, unlike `real-triage`.
- 19:39 wrote `RESULT.md`. No background command is left running.

## Totals

- validate attempts: 3 (01 to 03)
- check.sh attempts: 10 (3 `--static`, 3 full, 1 dry run, 2 with the real agent, 1 `--mapping`)
- wall time: 19:17:35 to 19:40, about 22 min
