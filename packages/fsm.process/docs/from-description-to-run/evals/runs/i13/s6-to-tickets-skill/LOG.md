# LOG: eval i13, s6-to-tickets-skill

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i13/s6-to-tickets-skill/` (`<work>` below).

| time | action | command | result |
| --- | --- | --- | --- |
| 14:06:28 | start; install deps | `pnpm install` | done in 4.5s (two bin-link warnings for apps, harmless) |
| 14:06:40 | read the skill | `cat SKILL.md` | 6 steps, 6 engine rules |
| 14:06:50 | read source | `cat evals/scenarios/s6-to-tickets-skill/source.md` | to-tickets agent skill: gather, explore, draft, quiz, publish (local / tracker) |
| 14:07:20 | read references | `cat reference/{chart,patterns,code,testing}.md` | read whole |
| 14:08:00 | read examples | `cat examples/processes/Summarize/*`, `check.sh`, `example/` | agent shape + check.sh flow understood |
| 14:09:40 | step 1: wrote MAPPING.md (stages, moved sentences, contents, done-when, otherwise, ends, loops, people, resources, goals) | Write `MAPPING.md` | one process `ToTickets`, 11 leaves |
| 14:09:51 | step 2: wrote process.json + process.fsm.json; validate #1 | `node scripts/cli.mjs validate processes` → `logs/01-validate.txt` | only P1 (no triggers yet), as step 2 asks |
| 14:10:30 | step 3: goals check (Goals in MAPPING.md); re-read descriptions/outcomes/events | read | no change |
| 14:11:00 | wrote fakes: `processes/ToTickets/scripted/world.json` (source), `fixtures/setup.sh`, `fixtures/bin/tracker{,.cjs}`; tried them in a fresh copy (`.home/try`) | `sh setup.sh; tracker view 7; tracker create …; tracker block; tracker sub-issue` | fake builds, every op logged to `tracker/log.jsonl` |
| 14:11:25 | step 4: triggers + handlers; validate #2 | `cli.mjs validate processes` → `logs/02-validate.txt` | 2× P2: Gather/Explore return `failed` undeclared |
| 14:11:50 | declared `failed` on Gather/Explore; WriteLocal input renamed `featureSlug`→`slug` (code.md: a checked value is reassigned under another name); validate #3 | → `logs/03-validate.txt` | `valid: ToTickets` |
| 14:12:12 | prompts (Gather, Explore, Draft, PublishIssues) + stand-ins; validate #4 | → `logs/04-validate.txt` | `valid: ToTickets` |
| 14:13:11 | step 5: 9 path files; check.sh #1 | `CHECK_LIMIT=90 check.sh .` → `logs/05-check.txt` | 6 PASS, 3 FAIL: stand-in Draft read an absent `exploration.md` as present (empty iterable, no throw) → prefactor ticket added |
| 14:13:41 | fixed stand-in (explored = file has `## Prefactoring`); check.sh #2 | → `logs/06-check.txt` | 9/9 PASS, no AMBIGUOUS |
| 14:16:57 | real agent run ended | → `logs/09-check-real-claude.txt`, `logs/check/summary-claude-real-issues.txt` | PASS (published); all 5 agent visits by claude; tracker log: 10 create, native blocks, 10 sub-issues, no close/edit |
| 14:17:10 | read the real agent's outputs and the fake's record | `cat .home/real-issues/world/tracker/log.jsonl`, vars in `logs/check/real-issues.txt` | outcomes met; no check loop taken; `parentIssue` returned as a number |
| 14:18:08 | final full scripted run | `check.sh .` → `logs/10-check-final.txt` | 9/9 PASS, no AMBIGUOUS |
| 14:18:39 | step 6: RESULT.md | Write | done |

## FRICTION

- FRICTION: step 3 asks for a `Goals` section "in MAPPING.md", but MAPPING is written in step 1 and the skill does not say whether it should be a separate pass; I wrote Goals together with step 1 and re-read in step 3 (no change).
- FRICTION: code.md's stand-in example reads input files with `call.files.read`, but does not say what reading an absent optional input file gives (here: no throw, empty text). My first stand-in tested `!== undefined` and took a wrong branch on 3 paths. Did instead: test the file's content.
- FRICTION: the skill does not say whether a handler-written file (Quiz's `breakdown.md`, rendered from `ticketList` so the person sees exactly the checked list) may be a person's-step output; it validated and ran, so kept.
- FRICTION: the source's "Work the frontier" sentence sits in the publish section but describes how tickets are worked after publishing; patterns.md's "Out of scope" covers it only as "what happens after the process ends". Marked out of scope, publishing order kept blockers-first.
- FRICTION: patterns.md "Outside systems" + testing.md want the stand-in of an agent that changes a fake to write an output file describing it (`posted.md`); with the result fully in the `posted` variable I declared no file (a declared file the real agent must also write would add a rule the source lacks).
| 14:14:10 | step 5b: wrote `paths/real-issues.json` (issue #7 → explore → draft → revise "add a final ticket …" → approve → publish); ran it scripted | `check.sh . scripted real-issues` → `logs/07-check-real-scripted.txt` | FAIL: breakdown.md lacks the asked ticket (stand-in ignored that feedback) + fake-log checks (expected) |
| 14:14:22 | stand-in Draft applies "Add a final ticket titled '…'"; rerun scripted | → `logs/08-check-real-scripted.txt` | only the 3 `fixtures/tracker/log.jsonl` checks fail (what only the real agent does), as testing.md allows |
| 14:14:40 | real agent run started (background) | `CHECK_LIMIT=2400 check.sh . claude real-issues` → `logs/09-check-real-claude.txt` | running |
- FRICTION: testing.md says "run it once with the stand-ins … only checks of what the real agent does to the fakes may fail"; my real path asks a revision the stand-in did not know ("add a final ticket titled …"), so `breakdown.md` failed too. Did instead: taught the stand-in that feedback form (`logs/07` → `logs/08`). The skill could say the stand-in must handle the real path's feedback.
- FRICTION: the skill gives no rule for a type mismatch between a prompt's "bare digits" string and what the real agent returns (`parentIssue` came back as number 7). code.md does say triggers normalise ids; my consumer (RenderIssues) normalised, so it passed, but the pattern only names triggers, not handlers.
- FRICTION: the "Asked until given" pattern + "Loops a person drives" ask for two different repeat paths (same unusable answer twice; a whole round repeated); the skill is silent on whether one path may serve both. Combined them in `revise-repeat` (visits Quiz 5, Draft 3), told apart by `forms` checks.
- FRICTION: `check.sh <work> claude <path>` moves the scripted log of that path to `<path>.prev.txt`, so the scripted pre-run's log is overwritten by naming only; harmless, but `logs/check/real-issues.txt` now holds the claude run while `summary-some.txt` holds the scripted one.
- FRICTION: the skill's `$FSM validate <work>/processes` and `check.sh <work>` both validate; it does not say which counts as a "validate attempt" for RESULT.md. Counted standalone validates (4) and check.sh runs (6) separately.

## Totals

- validate attempts (standalone): 4 (`logs/01`–`04`); each of the 6 check.sh runs also validated (all ok).
- check.sh attempts: 6 (`logs/05`–`10`): 3 full scripted runs (05, 06, 10), 2 scripted runs of the real path (07, 08), 1 real-agent run (09).
- wall time: 14:06:28 → 14:19:00, about 13 minutes.
