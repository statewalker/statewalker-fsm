# LOG — eval i13, s5-report-generation

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i13/s5-report-generation` (`<work>`).
FSM = `node packages/fsm.process/scripts/cli.mjs`; CHECK = `.claude/skills/fsm-process-from-description/scripts/check.sh`.

| time | action | command | result |
| --- | --- | --- | --- |
| 14:06:26 | start; read SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 4 reference files |
| 14:06:30 | read the source | `cat evals/scenarios/s5-report-generation/source.md` | 5 stages, 2 ends (approved, abandoned) |
| 14:06:36 | pnpm install | `pnpm install` | done in 5.5s (bin warnings for apps only) |
| 14:06:40 | created work folder, `.gitignore` (`.home/`) | `mkdir -p <work>/logs` | ok |
| 14:07:00 | read references chart/patterns/code/testing, check.sh | `cat reference/*.md scripts/check.sh` | read |
| 14:07:53 | read examples Summarize, TeamPoll, DocSite, DocSection | `cat examples/processes/...` | DocSite/DocSection is the closest shape (fan-out of sections, review) |
| 14:08:03 | step 1: wrote MAPPING.md (stages, moved sentences, contents, done-whens, otherwise, ends, loops, people, resources, declines, Goals) | Write `MAPPING.md` | 17 stage rows, 6 loops, 5 ends (2 source + 3 engine) |
| 14:09:26 | step 2: process.json for Report and Section | heredoc | ok |
| 14:10:00 | step 2: wrote Report/process.fsm.json (8 leaves) and Section/process.fsm.json (4 leaves) | Write | ok |
| 14:10:14 | validate #1 (chart only) | `$FSM validate <work>/processes` → `logs/01-validate-chart.txt` | only P1 (12 leaves without trigger), as step 2 expects |
| 14:10:30 | step 3: Goals in MAPPING.md (written with step 1); re-read descriptions/outcomes/events | — | no change |
| 14:10:40 | step 4: Report triggers, declared Brief/ApproveOutline counter outputs (outlineTries, outlineComments) | Write, python edit | ok |
| 14:11:10 | step 4: Report handlers, 4 prompts, 2 stand-in files, Section triggers + handler | Write / heredoc | ok |
| 14:12:14 | validate #2 | `$FSM validate <work>/processes` → `logs/02-validate-code.txt` | `valid: Report, Section`, no warnings |
| 14:12:50 | step 5: wrote 12 path files | heredoc | all valid JSON |
| 14:13:32 | check.sh #1 (all scripted paths) | `CHECK_LIMIT=90 check.sh <work>` → `logs/03-check.txt` | 12/12 PASS, no AMBIGUOUS |
| 14:14:00 | read section-bound and final-changes report.md | `cat .home/<path>/runs/*/instances/root/data/report.md` | appendix and changed section as expected |
| 14:13:54 | checked the claude CLI answers | `claude -p "Reply with the word ok"` | ok |
| 14:14:00 | step 5b: wrote `paths/real-changes.json` (2 questions, outline approved, final changes to section 2 asking for an "In short:" opening, then approve) | heredoc | ok |
| 14:14:09 | check.sh #2: real path with stand-ins | `check.sh <work> scripted real-changes` → `logs/04-check-real-scripted.txt` | PASS (approved) |
| 14:14:20 | check.sh #3: real path with the claude agent (background) | `CHECK_LIMIT=2700 check.sh <work> claude real-changes` → `logs/05-check-real-claude.txt` | PASS (approved); every agent state run by claude; the reviewer accepted every draft (no fix loop) |
| 14:16:30 | read the real run's report.md, outline.md and Review job outputs | `cat .home/real-changes/runs/*/instances/root/data/*.md` | outcomes met; "In short:" opening in section 2 round 2 |
| 14:18:40 | step 6: wrote RESULT.md | heredoc | ok |
| 14:19:04 | end; commit and push the work folder | `git add <work>; git commit; git push` | see below |

## FRICTION

- FRICTION: code.md says a reviewer's fix request needs the "unchanged file" check too ("an unchanged file goes back as `fix` again, counted in the bound"), but in a writer/reviewer pair the file is written by the writer (Draft) and `fix` is the reviewer's event; the skill does not say which trigger checks it or with which event. Did: Draft's trigger sends its own `unchanged` (Draft → Draft, reason "Check: …") and shares the `fixRounds` counter with Review, so it counts in the two-round bound.
- FRICTION: the real-agent step prefers "a path through an agent loop forced by real input the agent also reads", but there is no honest input that makes an AI reviewer ask for fixes; the real reviewer accepted all three drafts, so the source's central review loop (and its two-round bound) ran with stand-ins only. Did: forced the loop the person drives instead (final changes to a named section), which respawns a child and reruns Frame.
- FRICTION: rule 1 lets an agent's later visit pass with a required output *variable* unchanged; for the reviewer, a second visit that submits nothing is read as repeating its previous `verdict`/`notes`. The skill's remedy (keep the accepted text, compare) covers files only. Did: nothing beyond the prompt; noted in RESULT.md as a risk, not tested.
- FRICTION: the source says only the named sections "go through step 3 again before the report is assembled again" and is silent on the introduction/conclusion; the skill has no pattern for "regenerate the derived parts". Did: Frame runs again in every round (its outputs only need to exist on later visits, so it may keep them).
- FRICTION: SKILL.md says to copy `example/` out first; it is unclear whether that is a required step or a suggestion for learning the format. Did: read it, did not copy it (own paths were written from testing.md).
- FRICTION: counting an invalid reviewer verdict "in the loop's bound" (code.md) means a reviewer that answers badly once gets only one real fix round of the source's two; the skill gives the rule but not this consequence. Did: followed the rule, recorded the reading in RESULT.md.

## Totals

- validate attempts: 2 own (`logs/01`, `logs/02`), plus one inside each check.sh run (3).
- check.sh attempts: 3 (12/12 scripted PASS first time; real path scripted PASS; real path claude PASS).
- wall time: 14:06:26 → 14:19:04 (about 13 minutes).
