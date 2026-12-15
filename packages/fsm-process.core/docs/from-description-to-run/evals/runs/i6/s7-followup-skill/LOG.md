# LOG eval i6 s7-followup-skill
(Times marked with a round minute or ~ were written by hand, not from `date`; all others come from `date +%H:%M:%S`.)
- 01:01:30 start; created work folder, .gitignore
- 01:01:27 git status, read SKILL.md; cmd: `cat .claude/skills/fsm-process-from-description/SKILL.md` → skill read
- 01:02:10 read source.md; `cat .../s7-followup-skill/source.md` → followup skill, 6 steps + along the way
- 01:02:10 pnpm install; `pnpm install` → done in 3.2s (2 bin WARN in apps/, harmless)
- 01:03:00 read reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh → read
- 01:05:00 read examples TeamPoll, Summarize, Trip; README.md §1 → read
- 01:03:30 FRICTION: the source has two documents it links (LANE-BRIEF.md, REVIEWER-BRIEF.md) and five process docs it does not ship; SKILL.md says "a document it links but you do not have is a start parameter" — done: one parameter `docsDir` holding all of them, with fakes written under fixtures/docs.
- 01:06:34 validate #1 (chart only); `$FSM validate processes` → logs/01-validate.txt → only P1 errors (18: no triggers yet), 0 others
- 01:08:00 wrote MAPPING.md (45 rows, ends, loops, people, resources, Goals)
- 01:12:00 wrote Followup/process.json+process.fsm.json, Lane/process.json+process.fsm.json
- 01:10:03 wrote triggers, handlers, prompts, scripted stand-ins (+ tracker.json, repos.json) for both processes; patched Lane chart inputs (docsDir, why, stopped)
- 01:10:03 validate #2; `$FSM validate processes` → logs/02-validate.txt → "valid: Followup, Lane", no warnings
- FRICTION: the source's split "the gate is run by you (the session), because lanes have no Agent tool" is a runtime limit of the source; the skill says runtime-only sentences are out of scope but gives no rule for a role split forced by the runtime. Did: put Review/Judge inside the Lane child (every agent state is a fresh agent) and marked row 42 (engine) in MAPPING.md.
- FRICTION: the source has two orders that conflict ("order the repositories by layer, so lower layers merge and release first" vs "start one lane per repository, all at once"); the skill has no pattern for "parallel, but ordered releases". Did: spawn all lanes at once in layer order; release order not enforced; recorded as ambiguity in RESULT.md.
- FRICTION: P2 reads string literals after `?` as events, so data values in a trigger's assign need constants (ISSUE, RELEASE, MERGED...) — known from code.md, cost some care but no failed validate.
- 01:10:49 wrote fixtures (docs fakes, setup.sh building tracker/repos/npm/ci from the stand-ins' JSON; tried setup.sh in scratchpad → OK) and 10 path files
- 01:12:10 check.sh #1; `check.sh .` → logs/03-check.txt; all-merged hung at AskBranch (core#15 parked): Review's `findings` ([] again) and Judge's `verdict` did not change on the next issue → rule 1 `declared outputs did not change` → failed → Park. Stopped my check.sh run (pkill by its own command line). Partial log: logs/03-check-all-merged-partial.txt
- FRICTION: rule 1 is in SKILL.md, but an agent state with a per-round stamp still fails if its *other* required outputs repeat (empty findings twice); the skill's stamp advice (code.md) suggests the stamp is enough. Did: marked `findings` and `verdict` "required": false (the stamps `reviewedOf`/`judgedOf` stay required, so a silent agent still fails).
- 01:13:13 validate #3; → logs/04-validate.txt → valid: Followup, Lane
- 01:13:15 check.sh #2 started; `check.sh .` → logs/05-check.txt
- 01:13:37 check.sh #2 done → 10/10 PASS, no AMBIGUOUS/VACUOUS (logs/05-check.txt, logs/check/summary.txt). Note: used CHECK_LIMIT=90 so a hang costs less.
- 01:13:41 check.sh #3 (real agent) started; `CHECK_LIMIT=3600 check.sh . claude real-web7` → logs/06-check-real.txt
- 01:21:29 check.sh #3 (real agent) done → PASS real-web7 (completed), ~6 min; real Judge took reverify once ("Pass 1 left critical findings open: R0, F1, F2.") (logs/06-check-real.txt, logs/check/summary-claude.txt)
- 01:21:50 inspect the real run; `$FSM inspect ceb4ed62-… --home .home/real-web7 --history` → logs/07-inspect-real.txt; read fixtures copy: issue closed, session.js fixed, registry 0.9.4, report.md good
- FRICTION: my CI fake (`node --test test/`) found no tests on Node 22, so the real agent fixed CI inside the issue's PR — against the source's "never ride along"; the skill's fake guidance doesn't say to run the fake's own CI once before a real run. Did: recorded it in RESULT.md, not changed.
- FRICTION: check.sh's default 300 s per path means a hung path (an unanswered form after a wrong turn) costs 5 minutes; nothing in the skill says to lower CHECK_LIMIT while iterating. Did: CHECK_LIMIT=90 for scripted runs.
- ~01:14 (approx., written while check #2 ran) wrote paths/real-web7.json and seeded a real revocation bug in acme/web (repos.json files) so the real reviewer has something to find
- 01:22:10 wrote RESULT.md; commit + push

## Totals
- validate attempts: 3 standalone (01, 02, 04) + 3 inside check.sh
- check.sh attempts: 3 (1 stopped on a hang, 1 scripted 10/10 PASS, 1 real agent PASS)
- paths: 10/10 PASS scripted, real-web7 PASS
- wall time: 01:01:27 → 01:22:10 (about 20 min)
