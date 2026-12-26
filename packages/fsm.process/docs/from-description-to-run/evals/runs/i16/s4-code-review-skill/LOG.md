# LOG: eval i16, s4-code-review-skill

| time | action | command | result |
| --- | --- | --- | --- |
| 00:26:27 | Start; read SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | branches list read |
| 00:26:35 | Install | `pnpm install` | done in 11.3s, bin-link warnings only |
| 00:26:50 | Read source | `cat …/s4-code-review-skill/source.md` | an agent skill: person (asks), agents, parallel children, outside (repo, tracker), shapes (skip on missing spec) |
| 00:27:30 | Read references chart, code, testing, people, agents, children, outside, shapes | `cat reference/*.md` | waits.md skipped: no wait or timer in the source |
| 00:29:00 | Read example (Talk, Programme, Notes, paths), check.sh, examples/processes/Trip | `cat …` | shapes understood |
| 00:29:30 | FRICTION: SKILL.md "Every session reads chart.md, code.md, testing.md" plus 6 branch files = 9 reference files before writing; this source triggers 6 of 7 branches, so nearly all. Read them all. | - | - |
| 00:29:30 | FRICTION: agents.md says opening words are a start parameter `request`, but here the user's words ARE the fixed point (and optionally a spec path). Did: parameters `fixedPoint`, `specPath`; no `request`. | - | - |
| 00:31:18 | Designed fakes: 4 git repos (issue, plain, specfile, legacy) + file tracker, built by fixtures/setup.sh from processes/CodeReview/scripted/repos.json | `cp -r fixtures …; WORK=… sh setup.sh` twice | same SHAs both builds (fixed dates/names); refs and per-fixed-point logs added to repos.json |
| 00:31:18 | FRICTION: outside.md says a git host fake uses a bare origin and a CLI script; this source only reads git (no push), and the tracker is "the workflow in the tracker doc". Did: plain local repos, tracker = folder of issue files described by its README (no fake CLI). | - | - |
| 00:33:06 | Step 1: wrote MAPPING.md (stages, moved/left out, conflicts, routes, Cast, Goals) | - | - |
| 00:33:06 | Step 2: charts CodeReview, StandardsReview, SpecReview | `$FSM validate processes` → logs/01-validate.txt | only P1 and A3 (as expected before code) |
| 00:33:06 | Step 3: goals re-read against outcomes and events | - | no change; ends of root each listed in its outcome |
| 00:33:06 | FRICTION: step 3 asks to check "every state and event key of the charts appears in MAPPING.md", but the tool for it (`check.sh`) only runs after a valid build in step 5. Did: rely on check.sh later. | - | - |
| 00:34:38 | Step 4: triggers, handlers, prompts, stand-ins (3 processes) | `$FSM validate processes` → logs/02-validate.txt | `valid: CodeReview, SpecReview, StandardsReview`, no warnings (1st try after code) |
| 00:36:19 | Step 5: wrote 16 paths | - | - |
| 00:36:57 | check.sh, all paths | `CHECK_LIMIT=90 check.sh .` → logs/03-check.txt | 15 PASS, 1 FAIL ask-fixed-point: the spec stand-in's "unquoted" first draft held `"discount"` inside its hunk, so the quote check passed |
| 00:37:10 | Fixed SpecReview/scripted/reviews.json first draft (no double quotes) | - | - |
| 00:37:40 | check.sh, all paths | `CHECK_LIMIT=90 check.sh .` → logs/04-check.txt | 16/16 PASS, no AMBIGUOUS, no "MAPPING.md lacks" |
| 00:38:00 | Step 5b: wrote paths/real-ask-spec.json (plain repo, a wrong spec path then the right one: FindSpec 3 visits, all 5 agent states); dry run | `check.sh . scripted real-ask-spec` → logs/05-check-real-dry.txt | PASS |
| 00:38:05 | Real agent run started, detached | `check.sh . claude real-ask-spec` → logs/06-check-real.txt | (running) |
| 00:39:59 | Real run ended | `check.sh . claude real-ask-spec` → logs/06-check-real.txt | PASS (reported) in ~2 min, all 7 agent jobs by claude; review.md fine but Summary line ended "..": `worst` came with a final period |
| 00:40:30 | Fix: Review prompts ask `worst` without a final period; Aggregate strips one | - | - |
| 00:40:30 | FRICTION: agents.md says "a sentence another embeds has no final period", but I only saw it after the real run; the stand-ins' `worst` had none, so scripted paths could not show it. Did: prompt + defensive strip in Aggregate. | - | - |
| 00:40:40 | Validate after the fix | `$FSM validate processes` → logs/07-validate.txt | valid, no warnings |
| 00:41:00 | check.sh, all paths | `CHECK_LIMIT=90 check.sh .` → logs/08-check.txt | 16/16 PASS |
| 00:41:45 | Real agent rerun | `check.sh . claude real-ask-spec` → logs/09-check-real.txt | PASS (reported); Summary line clean; FindSpec: none, none, answer |
| 00:42:23 | Step 6: RESULT.md | - | - |
| 00:42:23 | FRICTION: agents.md/testing.md want a bound path for every agent loop with no person, and a send-back on every check a later step reads; with 5 agent states that is 4 bound paths of stand-in quirks (QUIRKS table in scripted/code-review.ts) that no honest input reaches and the real agent never tests. Did: one quirk per check, listed in RESULT.md. | - | - |
| 00:42:23 | FRICTION: children.md "parallel children: one path where they end differently, each child's end pinned" conflicts with "never pin a cancelled sibling" when the only different end is `childFailed`. Did: pinned only the failing child (review-bound). | - | - |
| 00:42:23 | FRICTION: job files' layout (`outcome.call`) is not described exactly in agents.md; my first node one-liner used a relative path and failed. Did: absolute path; outputs are at `outcome.outputs`. | - | - |

## Totals

- validate attempts: 3 by hand (01, 02, 07), plus one inside each check.sh run.
- check.sh attempts: 6 (all paths: 3; real dry run: 1; real agent: 2).
- paths: 16/16 PASS scripted; real-ask-spec PASS with claude.
- wall time: 00:26:27 → 00:42:40, about 16 minutes.
