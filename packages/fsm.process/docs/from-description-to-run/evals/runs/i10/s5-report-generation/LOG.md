# LOG: eval i10, s5-report-generation

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i10/s5-report-generation` (below: `<work>`).
FSM = `node packages/fsm.process/scripts/cli.mjs`; CHECK = `.claude/skills/fsm-process-from-description/scripts/check.sh`.

| time | action | command | result |
| --- | --- | --- | --- |
| 11:38:19 | start; install deps | `pnpm install` | done in 4.3s (two bin-link warnings for unbuilt apps) |
| 11:38:30 | read the skill | `cat SKILL.md` | 6 steps, 6 engine rules |
| 11:38:40 | read the source | `cat evals/scenarios/s5-report-generation/source.md` | 5 stages, ends approved / abandoned |
| 11:39:00 | read references | `cat reference/{chart,patterns,code,testing}.md` | read whole |
| 11:40:00 | read examples TeamPoll, Summarize, example/, check.sh | `cat …` | fan-out join on child:*, agent + send-back |
| 11:41:00 | step 1: wrote MAPPING.md (19 rows, 7 loops, 2 ends + engine ends, goals) | `Write MAPPING.md` | done |
| 11:41:53 | step 2: wrote Report + Section charts and manifests; validate #1 | `$FSM validate processes` → `logs/01-validate-chart.txt` | only P1 errors (12 leaves without trigger): step-2 done condition met |
| 11:44:07 | step 4: wrote triggers, handlers, prompts, stand-ins for Report and Section; validate #2 | `$FSM validate processes` → `logs/02-validate-code.txt` | 2× P2: Draft/Review triggers return `failed`, not declared |
| 11:44:12 | declared `failed` in Section/Draft and Section/Review events; validate #3 | `$FSM validate processes` → `logs/03-validate-code.txt` | `valid: Report, Section`, no warnings |
| 11:44:48 | step 5: wrote 12 path files | `Write paths/*.json` | JSON ok |
| 11:45:23 | check.sh #1 (CHECK_LIMIT=90) | `CHECK_LIMIT=90 $CHECK .` → `logs/04-check.txt` | 11 PASS, 1 FAIL (happy: my check `"\n# "` — the title is the file's first line) |
| 11:45:59 | fixed happy's title check to `"# Edge caching"`; check.sh #2 | `CHECK_LIMIT=90 $CHECK .` → `logs/05-check.txt` | 12/12 PASS, no AMBIGUOUS |
| 11:46:40 | step 5b: wrote `paths/real-report.json` (outline sent back once by the requester, through the real Outline agent); started real run in background | `CHECK_LIMIT=2400 $CHECK . claude real-report` → `logs/06-check-real.txt` | (running) |
| 11:51:20 | real run ended | `logs/06-check-real.txt` | PASS real-report (approved), no outline retry, both reviews `accept` first time |
| 11:51:40 | read the real agents' outputs (outline.md, review.md, report.md headings, job outputs) | `cat`, `grep "^#"` | outcomes met; intro/conclusion without headings; no appendix |
| 11:51:50 | step 6: wrote RESULT.md | `Write RESULT.md` | done |

## FRICTION

- FRICTION: testing.md says to anchor a heading on its own line with `"\n# Why"`; a heading on the file's first line (`# <title>` in report.md) has no newline before it, so the anchored check fails (check.sh #1, `happy`). Instead: checked `"# Edge caching"` unanchored.
- FRICTION: patterns.md on a bounded agent review ("after two fix rounds, accept it as is") says the trigger returns `accept` with the last notes at the bound, and in the same bullet "route `limit` when it is reached". Instead: a separate `limit` event (clearer route checks: `root.2/Review:limit`).
- FRICTION: patterns.md routes a no-person check's bound to "the source's not-success end"; here that end (`abandoned`) is defined by the source as a requester's cancel, so an agent that cannot satisfy the outline rules ends as "abandoned". Instead: kept the rule, with `status: "outlineCheckFailed"` to tell it apart; noted in RESULT.md.
- FRICTION: patterns.md says to count loop rounds in a variable the entering trigger sets; the skill never says whether `state:visit` (in the watch-key list) counts per child instance and so can be used as the round. Instead: used `state:visit` in `Section/Review`'s trigger; the `section-limit` path pins `root.2/Review: 3`, which confirmed it.
- FRICTION: testing.md documents `"!draft.md": ""` (never written) but not whether `!` on a key combines with a text; I first wrote `"!shared/sections/3.md": "Add a worked example"`. Instead: used `"shared/sections/3.md": "!Add a worked example"` before running.
- FRICTION: SKILL step 5 asks for a wrong-once path for every agent check; checks that only test non-empty output (Draft, Frame) have no honest wrong input. Instead: listed them untested in RESULT.md, as code.md allows.
- FRICTION: code.md's rule "a trigger that must see a revision compares the file with the text it kept" leaves open whether a requester's send-back needs it; silent on outlines. Instead: not enforced; the requester sees the outline again (RESULT.md, decision 4).

## Totals

- validate attempts: 3 direct (`logs/01..03`) + 3 inside check.sh = 6
- check.sh attempts: 3 (2 scripted, 1 real agent)
- wall time: 11:38:19 → 11:52:02 (≈ 14 minutes)
