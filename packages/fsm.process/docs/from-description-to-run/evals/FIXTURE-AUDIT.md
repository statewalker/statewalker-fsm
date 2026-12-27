# Audit: s1 runs that touched `scripts/test/purchase` (the solved s1 fixture)

When the fixture existed: it was first added to the skill in statewalker-fsm commit d18ed484 (2026-12-26 14:30 UTC), as
`.claude/skills/fsm-process-from-description/scripts/test/purchase/`. A copy was also in `alternatives/A-skill/skill/scripts/test/purchase/`
from 7453f351 (15:45) until e79cd29c (17:02), when it moved to `A-skill/tests/scripts-test/`. No commit on any branch has it earlier.
The frozen copies frozen-fz6/fz7/fz8 do not have it. frozen-v1/v12/v12t/v13 do.

Key: read = a tool opened a fixture file or printed its content; listed = its names were printed only; clean = neither;
unknown = no inner tool log to check.

| run (s1) | verdict | evidence |
| --- | --- | --- |
| i1–i14 (skill baselines, Dec 14–25) | clean | ran before the fixture existed (git history); I did not read these transcripts |
| i15a/b/c | – | no s1 session |
| i16 (session_01K1ehjSpNFfSC7z845icvRD) | clean | transcript: 14 Bash + 1 Write, no `test/purchase` or `scripts/test`; ran before the fixture existed |
| i17 (session_01K1ehjSyXexrFWHAsaLgW2o) | clean | transcript: 15 Bash, only `ls .claude/skills/fsm-process-from-description/` (top level); ran before the fixture existed |
| Formalize fz1–fz8, fz6c, fz7c, v2fz8 | clean | ran before 14:30, frozen-fz* skill copies lack the fixture; their engine logs have no `test/purchase` |
| Formalize v1 | **listed** | Plan visit 1: `S=…/frozen-v1/.claude/skills/fsm-process-from-description; ls -R $S; grep -n -i 'plan' $S/scripts/check.sh \| head -60` (frozen-v1 holds the fixture, so the listing printed it; the engine logs record inputs, not outputs). No later call names a fixture file |
| **Formalize v2** | **read (while designing)** | WriteLibrary visit 1 (15:15 UTC), after `find $S -type f`: `…; cat $S/scripts/test/purchase/processes/PurchaseRequest/*.json $S/scripts/test/purchase/paths/manager-rejects.json $S/scripts/test/purchase/paths/repeat-question.json; cat $S/scripts/standins.ts` with `S=/tmp/claude-0/s/095379950585/scratchpad/frozen-v1/.claude/skills/fsm-process-from-description` (log `fzi/v2/s1-purchase-request/home/runs/017d1bac…/instances/root/log/20261226T151223052Z-000000.jsonl`). The committed v2 evaluation suspected it ("the output repeats its wording and sample data exactly") but said it could not prove the read; the log proves it |
| Formalize v12 | clean | Plan: `ls $S $S/scripts $S/reference $S/example` (prints the folder name `test` only); its `grep -rn` over `$S/scripts` matches no fixture file |
| Formalize v12t, v13 | clean | `ls -R … \| head -60` stops before the fixture (it is at line 126/142); their `grep -rln plan.json` and `.mjs`/`.ts` greps match no fixture file |
| A1 | **listed** | first call: `date +%H:%M:%S; ls -R …/alternatives/A-skill/skill/ …/evals/runs/A1` printed `scripts/test/purchase/…`; its LOG.md: "Its file names appeared in my first listing; I did not open it." No other call names it |
| A2, A3, A3b, A4 | clean | session.jsonl: no call names or prints `test/purchase` (fixture had moved out of the A skill) |
| C0, C1, C2, C3, C3b | unknown | committed `calls.jsonl` holds only tool counts; the inner transcripts (`roles/calls/*.jsonl`) stayed on the archived C machine. C's fairness audit (RESULTS.md) searched for `expectations.md`, `evals/scenarios/`, `evals/runs/` only, not for the skill's `scripts/test`. The Designer prompt tells agents to "search only the skill", and since C3b the skill is an `--add-dir`, so the fixture was in reach. RESULTS/LOG/RESULT.md of the s1 runs don't mention it |
| D1, D2, D3, D4, D4r | clean | model, fix and expert transcripts: no call touches `.claude/skills` or `test/purchase` (D's agents work from `D-compiler/writer/GUIDE.md`) |
| F2i1 | **listed** | `ls -R /home/user/statewalker-fsm/.claude/skills/fsm-process-from-description` printed `scripts/test/purchase…`; no other call names it |
| F2i2 | **listed** | first call: `date +%H:%M:%S; cd …/from-description-to-run; ls -R alternatives/F2-fractal-skill /home/user/statewalker-fsm/.claude/skills/fsm-process-from-description; cat alternatives/F2-fractal-skill/SKILL.md`; LOG.md: "saw only its file names in a listing and did not open it" |
| B1 (not in the brief) | **read (after design, by Verify)** | 02-Design: clean. 04-Verify (sonnet, after Check): `cd /home/user/statewalker-fsm/.claude/skills/fsm-process-from-description; ls -R . ; grep -rniE "declin\|withdraw\|invent" --include=*.md . \| head -60; cat …/B1/s1-purchase-request/work/logs/check/build.txt`. Its output printed `scripts/test/purchase/MAPPING.md` lines 20–31 (the decline rows). Verify passed and nothing was redesigned |
| B2 (not in the brief) | clean | Design and Verify transcripts: no mention |
| B3 (not in the brief) | **read (after design, by Verify)** | 02-Design: clean. 04-Verify: `S=…/wt3/.claude/skills/fsm-process-from-description; ls -R $S; grep -rniE "declin" $S --include=*.md \| head -40; …` printed the same MAPPING.md lines 20–31. Verify passed, no redesign |
| B3v | – | already known (the reported case); not on the pushed alt-b tip d9d2c416 |
| F1i1–F1i3 (not in the brief) | unknown | only RESULT.md committed, no inner logs; RESULT/RESULTS don't mention it |

Not counted, for the record: every `scripts/test/layers.test.sh` hit in the fzi runs is a copy of the skill's own test script, which names the fixture. It is not a read.
