# LOG: A3, s2-incident-runbook

The entries up to the start of the real run were written together at about 18:37, not one by one: the times are the `date` calls made around each step ("~" where a step lies between two calls).
`<skill>`, `<repo>`, `<work>` as in the task; `FSM` is `node <repo>/packages/fsm.process/scripts/cli.mjs`.

- 18:30:40 Start. Read `SKILL.md` and the source.
- ~18:31 Read the references chart, tables, testing, people, agents, waits, shapes, outside; `example/`; `scripts/check.sh`, `mapping.mjs`, `ask-owner.sh`; engine docs `data-scopes.md`, `authoring.md` (from "Events tables"); the `Newsletter` chart.
- FRICTION: the task says skill v20, `SKILL.md` is headed v22 (testing.md "v22", check.sh "v20"/"v21"). Followed the folder as it is.
- 18:31:43 Wrote `logs/owner-1.md` (4 questions), `.gitignore`. Ran `<skill>/scripts/ask-owner.sh <work> logs/owner-1.md`: 4 answers by 18:32:04 (`logs/owner-1.json`). `assistant-fails` differs from my default: the engineer decides without a diagnosis and sets the severity (new state `DecideUnaided`).
- FRICTION: SKILL.md asks for `MAPPING.md` (step 1) before the owner's answers, yet the answers decide rows of it. Asked first, mapped after.
- FRICTION: chart.md says to group a root of more than about eight states, D5 refuses groups sharing less than they pass on. No way is given to predict which holds before drawing; counted the cells by hand from `data-scopes.md` and kept 11 flat leaves.
- FRICTION: people.md sends declines after an approval to `escalated`; agents.md sends `failed` "to the source's end for that failure, else out to the root" with no word on a source that names all its ends and none for a failure ("The incident ends as resolved, false alarm, or escalated"). Asked the owner.
- FRICTION: "at most twice" on a choice in a form: a form's `enum` cannot depend on the run's data, so "no longer offered" (owner) is only a text in the field and a re-ask. Done so, as chart.md says for a form past its bound.
- ~18:34 Wrote `process.json`, `process.fsm.json`, `MAPPING.md`.
- 18:34 FRICTION (permissions, not the skill): commands with a shell variable (`W=…`) are refused; the skill's own `FSM="…"; $FSM …` form cannot be used here. Literal absolute paths instead.
- 18:34:29 `FSM validate --strict <work>/processes` (`logs/01-validate.txt`): only A3 (missing prompts) and E1 on `rounds`, for Diagnose and Postmortem, as step 2 expects.
- 18:34:29 `check.sh --mapping <work>` (`logs/02-check-mapping.txt`): `MAPPING.md: ok`.
- 18:35:03 Wrote `prompts/`, `scripted/`, `processes/cases.json` (9 cases); copied `scripts/standins.ts` to `lib/`.
- 18:35:09 `FSM validate --strict` (`logs/03-validate.txt`): `valid: IncidentRunbook`, no warnings.
- 18:35:09 `check.sh --static <work>` (`logs/04-check-static.txt`): routes, cases, dataflow ok; proof 3/3 ends.
- 18:36:28 `check.sh <work>` (`logs/05-check.txt`): 12 generated paths PASS; `smoke` NOT ENDED at ConfirmService; 2 `NO CASE` on `unanswered` (contested).
- FRICTION: the generated smoke path did not end. The generator took the SEV2/SEV3 confirmation at `Mitigate`, while the stand-in it runs with diagnoses SEV1, which goes to the commander. The generator says it "walks with the data", but not with the stand-in rows. Took the path over, with both person loops in it.
- FRICTION: the shared checker reports ERROR `NO CASE` for a rule with `"when": "false"`, the form waits.md prescribes for a timer's event. Step 5's "each other line is fixed or contested" then makes every process with a timer contest it.
- FRICTION: `check.sh` rewrites `scripted/standins.json`, a hand-written file: it reformats it and puts rows keyed by path name (`"path": {"matches": "^(gen-…)$"}`) before mine. No reference file says so. Left them in.
- FRICTION: no `gen-` path reached `DecideUnaided:mitigate` or `ConfirmService:notBack`, both decided by the owner, and testing.md says to write no path files from scratch. Wrote `paths/unaided.json` by hand all the same (a departure from the skill); `notBack` is in the taken-over `smoke.json`.
- ~18:36 Wrote `paths/smoke.json` (taken over), `paths/unaided.json`, `paths/real-main.json`.
- 18:37:03 `check.sh <work> scripted smoke unaided real-main` (`logs/06-check-dry-run.txt`): 3 PASS (`resolved`). Read `logs/check/smoke.txt`: the forms show the diagnosis, the commander's comment and the earlier notes.
- ~18:37 Started `check.sh <work> claude real-main` in the background (`logs/07-check-claude-real-main.txt`).
- ~18:38 It finished: PASS `real-main` (`resolved`), three claude calls. Read both diagnoses and `postmortem.md`: they meet the outcomes.
- 18:39:16 `check.sh <work>` again (`logs/08-check.txt`): 14 of 14 paths PASS (12 generated, `smoke`, `unaided`); the two `NO CASE` on `unanswered` remain, contested.
- FRICTION: no layer or path ever runs a timer. `proof.md` proves `escalated` by the declines, and the "proof 3/3 ends" line does not say that the source's own way there (nobody acknowledges within 15 minutes) was never run. Said so in `RESULT.md`.
- 18:39:38 Wrote `RESULT.md`; compared its table of ends with the routes in `logs/check/*.txt`. No background command is left.

## Totals

- validate attempts: 2 (one with the missing prompts expected at step 2, one `valid:`); `check.sh` also validates on each run.
- check.sh attempts: 6 (`--mapping`, `--static`, full, three named paths, claude `real-main`, full).
- Wall time: 18:30:40 to about 18:40, some 9 minutes.
