# LOG — eval i14 s8-onboarding

Start: 08:00:00

- 08:00:00 pnpm install at repo root — `pnpm install` — done in 12.5s (warnings: missing dist bins for dap/lsp, irrelevant: the CLI runs from source via scripts/cli.mjs).
- 08:00:30 Read the skill SKILL.md — `cat .claude/skills/fsm-process-from-description/SKILL.md` — 6 steps, 6 engine rules.
- 08:01:00 Read source.md — `cat evals/scenarios/s8-onboarding/source.md` — 6 steps, parallel group of 3 teams, deadlines in working days, bounded review, survey.
- 08:01:30 Read reference/chart.md, patterns.md, code.md, testing.md — `cat` — ok.
- 08:02:30 Read examples Trip, Stay, Summarize, skill example Talk, check.sh — `cat` — ok.
- 08:03:16 Created work folder, .gitignore (.home/), logs/ — `mkdir -p …; echo .home/ > .gitignore` — ok.
- 08:03:16 FRICTION: the skill's date pattern ("a start parameter in epoch milliseconds … test paths give it as \"$NOW+<ms>\"") does not fit a date a person types into a form (the start date is a field of the manager's request, and the Head of People gives a new one). `$NOW` only replaces a whole quoted string, so a form answer cannot be "now + N" as a date string. Instead: the forms take a date string (format date); two test-knob start parameters `startAtMs` and `movedStartAtMs` (epoch ms, no default) override the parsed dates, and `workingDayMs` (default 86400000) scales "working day"; weekends are skipped only at the real day length.
- 08:05:04 Step 1: wrote MAPPING.md (stages, moved sentences, contents, done-when, otherwise, ends, loops, declines, people, Cast, resources, Goals draft) — `cat > MAPPING.md` — ok.
- 08:05:04 FRICTION: source says 'at most two rounds' of review; skill gives no reading of 'round' for a person's review bound. Read as: two change requests honoured, a third is answered with 'as it stands' (ReviewWelcome at most 3 visits).
- 08:05:04 FRICTION: patterns.md 'Declines' does not cover a decline inside a parallel child whose parent's join has its own deadline. Decided: a team's decline ends its child notConfirmed and the join waits for the five-day escalation.
- 08:07:20 Step 2: generated the four charts with a scratch generator (scratchpad gen.mjs, not committed) — `node gen.mjs .` — processes/{Onboarding,ItSetup,FacilitiesSetup,PayrollSetup}.
- 08:07:20 validate #1 — `$FSM validate processes` → logs/01-validate.txt — only P1 errors, plus one A3 (agent state without prompt).
- 08:07:20 FRICTION: SKILL step 2 says "Done when validate reports only P1 errors (no trigger yet)", but an agent state also reports A3 (no prompt) until step 4. Accepted A3 as expected at this step.
- 08:07:20 Step 3: goals checked against the chart (MAPPING.md Goals): every fact has a state, every state serves a fact; no change.
- 08:10:53 Step 4: wrote triggers, handlers (4 processes), prompts/WriteWelcome.md, scripted/onboarding.ts — validate #2 → logs/02-validate.txt — `valid: FacilitiesSetup, ItSetup, Onboarding, PayrollSetup`, no warnings.
- 08:11:01 Step 5: wrote 13 path files in paths/ — `cat > paths/*.json` — all parse.
- 08:13:52 check.sh #1 (scripted, all paths, CHECK_LIMIT=90) — `check.sh .` → logs/03-check.txt — 13/13 PASS, no AMBIGUOUS (2m34s).
- 08:14:26 check.sh #2 real-happy with stand-ins — `check.sh . scripted real-happy` → logs/04-check-real-happy-scripted.txt — PASS.
- 08:15:40 check.sh #3 real-happy with the real agent — `check.sh . claude real-happy` → logs/05-check-real-happy-claude.txt — PASS (27s; WriteWelcome visited twice by claude, revision applied).
- 08:15:40 Read the real agent's welcome.md and job files (.home/real-happy/runs/*/instances/root/jobs/agent.WriteWelcome.{1,2}.json) — `cat`, `node -e` — four parts present in the shape the prompt fixed; visit 2 read the previous draft before rewriting and added the Elm Street sentence.
- 08:15:40 Step 6: wrote RESULT.md — `cat > RESULT.md` — ok.
- 08:15:40 FRICTION: patterns.md "Cancel at any point" asks for one path per kind of withdrawn leaf, including "an agent at work". The scripted stand-in finishes at once, so no path can answer `withdrawWriteWelcome` while the agent works. Listed as untested in RESULT.md.
- 08:15:40 FRICTION: the skill says nothing about what a declined withdraw form means. Decided: a decline of a withdraw form is not a withdrawal and changes nothing.
- 08:15:40 FRICTION: testing.md says to prefer a real path "through an agent loop". The only agent loop here guards a format rule that no honest input breaks, so the real path took the person-driven review loop instead (a revise round with a change the inputs do not suggest), as testing.md allows.

## Totals

- validate attempts: 2 explicit (+3 run inside check.sh)
- check.sh attempts: 3 (1 scripted all paths, 1 real-happy with stand-ins, 1 real-happy with claude); paths 13/13 PASS scripted, real-happy PASS with claude
- wall time: 08:00:00 → 08:15:40
- total: about 16 minutes
