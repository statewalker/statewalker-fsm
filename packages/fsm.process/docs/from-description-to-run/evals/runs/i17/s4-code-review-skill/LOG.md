# LOG: eval i17, s4-code-review-skill

Format: time | action | command | result. Start: 01:33:06.

- 01:33:06 | pnpm install at the repo root | `pnpm install` | done in 12.1s (two bin-link warnings for fsm-process-vscode, unrelated)
- 01:33:06 | read SKILL.md and the source | `cat SKILL.md; cat source.md` | source is an agent skill: people, agents, children, outside, shapes apply
- 01:34:00 | read every reference file (chart, code, testing, people, agents, children, outside, shapes, waits) | `cat reference/*.md` | all read (waits.md too: no wait in the source, read to be sure)
- 01:36:00 | read the example (Talk, Programme, Notes, paths, MAPPING.md, setup.sh) and check.sh, mapping.mjs, examples/Trip | `cat …` | shapes understood
- 01:37:31 | decided the shape: root CodeReview (tracker check, fixed point, pin, spec search, standards search, parallel children, aggregate), children StandardsReview and SpecReview | `-` | plan in head, MAPPING.md next
- 01:37:31 | FRICTION: the source's 'If not, tell the user to run /setup-matt-pocock-skills' fits two rules of people.md (notice: 'a source asking for a setup first ends on an end named after the condition' vs 'a value one option uses: go on without that option'); chose the unconfigured end, since the source puts the setup before the process | `-` | recorded in RESULT.md as an ambiguity
- 01:38:12 | wrote the fake world: world.json (8 repo cases, 2 issues), fixtures/.server/build.mjs, tracker.mjs, bin/tracker, setup.sh, docs/tracker.md; built it twice in a scratch copy | `WORK=… sh setup.sh (twice); tracker show 12 -R repos/shop; tracker show 12` | ids identical on both builds (stored as world.json derived); tracker prints issue 12, refuses a call with no -R, logs both
- 01:38:12 | FRICTION: outside.md says to try the fake 'in a fresh copy inside the work folder'; I used the scratchpad, as the work folder is committed and .home/ is the only ignored place | `-` | no effect on the result
- 01:39:10 | drew the root chart CodeReview (process.json, process.fsm.json) | `$FSM validate processes > logs/01-validate.txt` | only P1, A3 and B1 (children not yet written)
- 01:40:02 | drew the children StandardsReview, SpecReview | `$FSM validate processes > logs/02-validate.txt` | only P1 and A3: step 2 done
- 01:40:09 | wrote MAPPING.md (stages, moved sentences, required contents, routes, Cast, Goals) | `check.sh --mapping . > logs/03-check-mapping.txt` | every chart key present; 21 lines 'no path file paths/<x>.json' (paths are step 5)
- 01:40:09 | FRICTION: step 3's done-when needs check.sh --mapping to print 'MAPPING.md: ok', but the rows naming paths (asked for by step 1: 'checked by a path') fail until the path files exist in step 5; went on with only those lines, rechecked at step 5 | `-` | -
- 01:42:59 | wrote code: triggers, handlers, prompts, stand-ins (root and both children) | `$FSM validate processes > logs/04-validate.txt` | valid: CodeReview, SpecReview, StandardsReview (no warnings): step 4 done
- 01:44:05 | wrote 15 paths; first full check | `check.sh . > logs/05-check.txt` | 15/15 PASS; one MAPPING.md line (row 68 named fixtures/.server/log.jsonl against path main); a heredoc ate `any` in paths/spec-file.json
- 01:44:05 | fixed spec-file.json's text, standards-bound answers the spec form (none) instead of a made-up specPath, MAPPING row 68 names real-main | `edit` | -
- 01:45:11 | full check after fixes | `check.sh . > logs/06-check.txt` | 15/15 PASS, no AMBIGUOUS, no MAPPING.md line: step 5 done
- 01:45:11 | dry run of the real path with stand-ins | `check.sh . scripted real-main > logs/07-check-scripted-real-main.txt` | FAIL only on fixtures/.server/log.jsonl (stand-ins never call the fake; the tracker's log was tried by hand earlier): as agents.md expects
- 01:45:11 | real agent available | `claude --version; claude -p 'say ok'` | 2.1.358, answers
- 01:47:03 | real agent on the main chain (detached, polled) | `check.sh . claude real-main > logs/08-check-claude-real-main.txt` | PASS real-main (reported) in about 90 s; all 5 agent states ran by claude; review.md, spec.md and the tracker log checked by hand: they meet the outcomes
- 01:47:38 | wrote RESULT.md | `-` | -
- FRICTION: agents.md (A2) says a trigger normalising an agent's output assigns it under another name; I first wrote `assign: { commits }` and `assign: { standardsFiles }` back onto the agent's own outputs, and validate would not have told me (the rule is only in prose). Renamed to `commitList`, `standardsList` before validating.
- FRICTION: people.md's decline rules give three candidate ends for the fixed-point form's decline ("the source's non-success end", "with several, the one doing nothing outside", "only when the source names no such end: cancelled"); the source names only "a bad ref or empty diff should fail here". Chose one end `unpinned` shared by badRef, emptyDiff and declined (status names the cause).
- FRICTION: agents.md "one check helper (its counter and bound code) share one [bound path]" is unclear on whether three states with three counters but one helper count as one; read it as yes (one bound path, standards-bound, for Pin, FindSpec, FindStandards) and listed the others in RESULT.md.
- FRICTION: agents.md 5b prefers a real path through an agent loop forced by real input, but every loop here guards a rule no honest input breaks; took the main chain, as the same bullet allows.
- FRICTION: the skill is silent on where the "worst issue within each axis" goes when the aggregate is code; moved the pick to each axis' sub-agent (`worst`), recorded in MAPPING.md and RESULT.md.
- NOTE: four intermediate `validate` runs (after the children's charts, the root's code, the root's stand-ins, the children's triggers) were piped through grep and not saved to logs/; only 01, 02, 04 are saved. All four showed nothing beyond the expected P1/A3 or nothing at all.

## Totals

- validate attempts: 7 by hand (3 saved), plus the one inside each check.sh run
- check.sh attempts: 5 (`--mapping` 1, scripted full 2, scripted real-main 1, claude real-main 1); paths: 15/15 PASS scripted, real-main PASS with claude
- wall time: 01:33:06 → 01:48:30, about 15 minutes
- 01:47:53 | end | `-` | committing the work folder
