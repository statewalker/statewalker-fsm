# LOG: eval i12 s1-purchase-request

Format: time | what | command | result

- 13:09:08 | start; pnpm install at repo root | `pnpm install` | Done in 4.6s (2 bin-link warnings in apps/, unrelated)
- 13:09:15 | read SKILL.md, reference/chart.md, patterns.md, code.md, testing.md, example/, scripts/check.sh | `cat …` | read
- 13:09:15 | read source.md (only file read under evals/scenarios) | `cat source.md` | 5 steps, 2 ends (ordered, rejected)
- 13:10:24 | wrote MAPPING.md (stages, ends, loops, declines, people, resources, Goals) | `Write MAPPING.md` | 9 stage rows, 2 ends, 2 loops, 4 declines
- FRICTION: SKILL.md step 3 ("Check the goals") comes after step 2 (draw the chart), but the Goals need the composite's structure; I wrote the Goals together with the mapping, from the planned chart, before drawing it.
- FRICTION: patterns.md "Declines" has a requester's and a purchaser's decline both go to the only non-success end `rejected` though nobody rejected; followed it with `status` values `withdrawn` / `notOrdered`.
- 13:11:04 | wrote process.json + process.fsm.json (Request, Approval{Manager,Amount,Finance,Approved}, Order); validate #1 | `node packages/fsm.process/scripts/cli.mjs validate processes > logs/01-validate.txt` | only P1 errors (6 leaves without triggers), as step 2 expects
- 13:11:30 | wrote triggers/purchase-request.ts and handlers/main/purchase-request.ts; validate #2 | `node … validate processes > logs/02-validate.txt` | valid: PurchaseRequest, no warnings
- 13:11:34 | wrote 12 path files (every end, both loops, 4 declines, amount boundary) | `Write paths/*.json` | 12 valid JSON files
- 13:12:15 | check.sh #1 (all paths, CHECK_LIMIT=90) | `check.sh . > logs/03-check.txt` | 12 PASS, 1 AMBIGUOUS (manager-reject also matched by sendback-unchanged)
- 13:12:15 | fix manager-reject: pin Manager visits 1 and !Manager:sendBack | `sed paths/manager-reject.json` | edited
- 13:12:55 | check.sh #2 (all paths) | `check.sh . > logs/04-check.txt` | 12/12 PASS, no AMBIGUOUS, exit 0
- 13:13:00 | fix request form message ("?." double punctuation): quote the question | `sed handlers/main/purchase-request.ts` | edited
- 13:13:58 | check.sh #3 (all paths, after message fix) | `check.sh . > logs/05-check.txt` | 12/12 PASS, no AMBIGUOUS, exit 0
- 13:13:58 | wrote RESULT.md | `Write RESULT.md` | done
- FRICTION: testing.md says a real-agent step is required unless no agent states; with none, check.sh has nothing to run with `claude` and SKILL.md 5b says to write "none" in RESULT.md. Did that; no real run.
- FRICTION: SKILL.md does not say where validate's own output should go or whether a validate inside check.sh counts as an attempt; I counted only the direct `validate` calls below and noted the rest in RESULT.md.
- FRICTION: check.sh's AMBIGUOUS message was clear and the fix (pin `visits` and `!Manager:sendBack`) was obvious; but testing.md's "Tell paths apart" could say that a shorter path whose route is a sub-sequence of a loop path is always ambiguous without `visits`.
- FRICTION (minor): chart.md says an `approval` answer is `{ decision, comment? }`, and patterns.md suggests a `questions` form with a `decision` enum for one-of-N-plus-text; both are used here (Finance: approval, Manager: questions). Nothing said which to prefer for a plain approve/reject by a second approver; chose `approval`.

## Totals

- validate attempts: 2 direct (logs/01-validate.txt, logs/02-validate.txt) + 1 inside each check.sh run
- check.sh attempts: 3 (logs/03-check.txt, 04, 05); final 12/12 PASS, no AMBIGUOUS
- run attempts outside check.sh: 0
- wall time: 13:09:08 → 13:13:58 (about 5 minutes)
- 13:14:03 | commit work folder and push | `git add <work>; git commit; git push -u origin HEAD:refs/heads/claude/fsm-eval-i12-s1-purchase-request` | see below
