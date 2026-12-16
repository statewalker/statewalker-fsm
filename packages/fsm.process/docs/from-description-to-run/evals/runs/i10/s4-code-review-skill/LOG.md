# LOG: eval i10, s4-code-review-skill

Start: 11:38:17 (first command, `pnpm install`).

| time | action | command | result |
| --- | --- | --- | --- |
| 11:38:17 | Install dependencies | `pnpm install` | Done in 4.9s; two WARN lines about missing `dist/node/bin.js` bins in apps/ (not used) |
| 11:38:20 | Read the skill and the source | `cat SKILL.md source.md` | code-review skill: pin fixed point, find spec, find standards, two parallel sub-agents, aggregate |
| 11:38:40 | Read reference/chart.md, code.md, patterns.md, testing.md, check.sh | `cat reference/*.md scripts/check.sh` | read whole |
| 11:39:30 | Read examples Trip, Summarize, TeamPoll | `cat examples/processes/...` | spawn/join shapes |
| 11:40:02 | Created work folder, `.gitignore` (`.home/`), LOG.md | `mkdir -p …; echo .home/ > .gitignore` | ok |
| 11:41:54 | Step 1: wrote MAPPING.md (stages, report contents, done-when, ends, loops, people, resources, out of scope, goals) | Write MAPPING.md | 3 processes planned: CodeReview root + StandardsReview, SpecReview children |

FRICTION: patterns.md says a child's agent `timedOut` must be "routed to `failed`", but a transition cannot target an engine event and a child ending on `timedOut` is a completed child. Did instead: a small leaf (`StandardsTimedOut`, `SpecTimedOut`) whose trigger returns `failed` at once.
FRICTION: patterns.md says a check loop with no person sends `checkFailed` "routed where the source's not-success end is"; the source's only not-success ends are "bad ref / empty diff", which do not fit a sub-agent's unusable count. Did instead: a new root end `checkFailed` with `failedAxis` saying which axis.

| time | action | command | result |
| --- | --- | --- | --- |
| 11:41:54 | (note) the two LOG rows above were first appended to `~/LOG.md` and folders made in `~/processes` because a `cd $W` ran with `W` unset; moved the rows here and deleted `~/processes` (empty) at 11:42:40 | `cat ~/LOG.md >> LOG.md; rm -r ~/processes` | fixed; nothing outside the work folder remains |
| 11:42:50 | Step 2: wrote CodeReview chart (10 leaves) and the StandardsReview / SpecReview charts (check, timed-out, publish) | Write process.json, process.fsm.json ×3 | JSON ok |
| 11:43:08 | validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 errors (16, no triggers yet): step 2 done |
| 11:43:30 | Step 3: Goals section in MAPPING.md checked against the charts: every fact has a child, every child serves a fact | read MAPPING.md Goals | ok |
| 11:44:00 | Step 4: wrote triggers, handlers, prompts (5 agent states), stand-ins; fake builder `fixtures/build.mjs` + `setup.sh` from `scripted/repos.json` | Write … | tried the fake in `.home/tryfx`: 6 repos + tracker built, diffs non-empty |
| 11:44:58 | validate #2 | `$FSM validate processes` → logs/02-validate.txt | `valid: CodeReview, SpecReview, StandardsReview`, no warnings: step 4 done |
| 11:45:36 | Step 5: wrote 17 path files (every end, every loop, same-answer-twice for each person loop, wrong-once and bound for the check loops, declines, failed) | node generator → paths/*.json | 17 files |
| 11:45:38 | check.sh #1 | `CHECK_LIMIT=90 check.sh .` → logs/03-check.txt | 17 PASS, 2 AMBIGUOUS (spec-file vs ask-fixed-point, spec-issue vs ask-tracker) |
| 11:46:45 | Pinned `visits` AskTracker/AskFixedPoint 0 on spec-issue, spec-file, spec-path; check.sh #2 | `CHECK_LIMIT=90 check.sh .` → logs/04-check.txt | 17/17 PASS, no AMBIGUOUS: step 5 done |
| 11:48:00 | Step 5b: wrote paths/real-spec-issue.json (case `issue`: the spec comes from issue #12 via the tracker doc; both children run); started the real run | `CHECK_LIMIT=2400 check.sh . claude real-spec-issue` → logs/05-check-real.txt | running (5 agent states) |

FRICTION: SKILL.md step 4 wants each outcome fact "checked by its trigger", but `FindStandards`' fact "CONTRIBUTING.md is on the list whenever it exists" lives in the repository, which a trigger cannot read (no `file:` key reaches a parameter's path). The skill is silent on a fact only an outside resource can show. Did instead: the prompt asks for it, the trigger checks only that the list is a list of paths, and RESULT.md lists the check as untested.
FRICTION: SKILL.md rule 3 lists the CLI tools (`Bash`, `Read`, `Write`, `Skill`) for `agent.tools`, while patterns.md ("Agent work") adds `read_data`, which SKILL.md never mentions. Did instead: followed patterns.md and the examples (`read_data` first), validate accepted both.
FRICTION: testing.md asks for a wrong-once path "per agent check", and SKILL.md step 5 allows listing the rest "with many checks"; no rule says how many is many. With 5 agent states, did wrong-once / bound paths only for the two review checks that feed the summary line (the facts a later step reads) and listed Pin, FindSpec, FindStandards checks as untested in RESULT.md.
| 11:48:44 | Real run #1 ended | logs/05-check-real.txt | PASS real-spec-issue (reported) in ~45 s; all 5 agent states real (job files checked: outputs from claude) |
| 11:51:30 | Read the real files (spec.md, report.md, both reviews) against MAPPING outcomes | cat …/data/*.md → logs/06-real-report-first.md | outcomes met; flaw: `worst` ends with "." so the summary reads "exists.)." |
| 11:52:30 | Fix: prompts ask for `worst` without a final period (code.md rule on embedded sentences); Aggregate strips a trailing period | sed on prompts + handler | the SpecCheck prompt edit missed at first (line wrap), fixed at 11:54:35 |
| 11:52:32 | check.sh #3 (scripted) | `check.sh .` → logs/07-check.txt | 17/17 PASS |
| 11:53:40 | check.sh #4 (real) | `check.sh . claude real-spec-issue` → logs/08-check-real.txt | PASS |
| 11:54:35 | check.sh #5 (real, after the SpecCheck prompt fix) | → logs/09-check-real.txt, report in logs/09-real-report.md | PASS; summary line clean |
| 11:55:27 | check.sh #6 (scripted, final) | `check.sh .` → logs/10-check.txt | 17/17 PASS, no AMBIGUOUS |
| 11:56:40 | Step 6: wrote RESULT.md | Write RESULT.md | done |
| 11:57:08 | Commit and push the work folder | `git add <work>; git commit; git push` | see below |

## Totals

- validate attempts: 2 standalone (01: P1 only, as step 2 expects; 02: valid), plus 7 inside check.sh runs (all ok)
- check.sh attempts: 7 (4 scripted: 03 had 2 AMBIGUOUS, 04/07/10 passed; 3 real: 05/08/09 all passed)
- paths: 17/17 scripted PASS, 1/1 real PASS
- wall time: 11:38:17 → 11:57:08 (about 19 minutes)
