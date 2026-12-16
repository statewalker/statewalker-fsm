# LOG: eval i10, s1-purchase-request

| Time | Action | Command | Result |
| --- | --- | --- | --- |
| 11:38:09 | Install dependencies | `pnpm install` | Done in 5.1s (2 WARN: bin for fsm-process in apps/* missing dist; harmless) |
| 11:38:09 | Read the skill | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps; references chart, patterns, code, testing |
| 11:38:20 | Read the source | `cat evals/scenarios/s1-purchase-request/source.md` | 5 numbered steps, 2 ends (ordered, rejected) |
| 11:38:25 | Read reference/chart.md, patterns.md | `cat reference/chart.md reference/patterns.md` | Form kinds, send-back loop, decline rules |
| 11:38:30 | Read reference/code.md, testing.md, scripts/check.sh | `cat …` | Trigger/handler shapes, path file format |
| 11:38:40 | Read examples Expense and skill example Talk | `cat examples/processes/Expense/* example/processes/Talk/*` | Talk is almost this process's shape (chair + committee above 30 min) |
| 11:38:54 | Create work folder, `.gitignore` (`.home/`) | `mkdir -p …; echo .home/ > .gitignore` | ok |
| 11:39:20 | Step 1: write MAPPING.md | Write `MAPPING.md` | 12 rows, 5 done-when checks, ends, 4 loops, 4 people, Goals |
| 11:39:36 | Step 2: write process.json, process.fsm.json | heredoc | chart with Request, Withdrawn, Approval{Manager, Amount, Finance, Approved}, Order |
| 11:39:36 | Validate chart (expect P1 only) | `node packages/fsm.process/scripts/cli.mjs validate processes` → `logs/01-validate.txt` | 7 × P1 (no trigger), nothing else: step 2 done |
| 11:39:40 | Step 3: Goals section | in `MAPPING.md` | every fact has a child, every child a fact |
| 11:40:02 | Step 4: triggers + handlers | `triggers/purchase-request.ts`, `handlers/main/purchase-request.ts` | written |
| 11:40:02 | Validate code | `… validate processes` → `logs/02-validate.txt` | `valid: PurchaseRequest`, no warnings |
| 11:40:37 | Step 5: write 15 path files | heredocs in `paths/` | one per end, decline place, loop, same-answer loop |
| 11:40:37 | Run every path | `.claude/skills/fsm-process-from-description/scripts/check.sh .` → `logs/03-check.txt` | 15/15 PASS, no AMBIGUOUS |
| 11:41:26 | Read a trace | `tail logs/check/sendback-to-finance.txt` | forms show the question and the edited request; vars as expected |
| 11:41:30 | Step 5b | — | none: no agent states |
| 11:41:41 | Step 6: write RESULT.md | heredoc | summary, counts, ambiguities, declines |
| 11:42:08 | Commit and push the work folder | `git add <work>; git commit; git push` | pushed to claude/fsm-eval-i10-s1-purchase-request |

## FRICTION

- FRICTION: SKILL.md step 5 asks for "one that repeats each loop a person drives with exactly the same answer", and patterns.md counts "asked until given" re-asks as loops. With 4 loops (send-back, blank request, blank question, blank order number) that is one same-answer path per loop; the skill does not say whether an asked-until-given loop's "same answer twice" path may be merged with its "answers badly once" path. I merged them (each blank path answers blank twice, then well).
- FRICTION: code.md says a send-back form shows `ctx.previousReason`, but the reason is lost when the same form is then re-asked for its own reason (a blank field after a send-back: `incomplete` carries no `facts.reason`, so `previousReason` on the third visit is unclear to me — the skill is silent on whether it survives a self-loop). I showed the manager's question from the `question` variable instead (cleared by the manager's next approve/reject), so both the question and the re-ask note stay visible.
- FRICTION: patterns.md gives no rule for a decline by the person who acts in an outside system (the purchaser declining the order form). "A responder who declines is the one who did not act" fits loosely; I sent it to `rejected` (the source's only not-success end) with `status: "notOrdered"`, `rejectedBy: "purchaser"`, though the source's "rejected" means "anyone rejects it", and nobody rejected the request.
- FRICTION: the skill says step 2 is done when validate "reports only P1 errors", but an `approval` ask's answer shape (`{ decision }` under `answer.value`) is given only in chart.md's table; Request's `answer.value` vs `answer` for `approval` kind took a check of the Expense example (it reads `r.answer.value.decision`). Minor.
- FRICTION: the "Goals" step (3) asks for "one bullet per fact of each composite's outcome (the root's, when there is no composite)": with one composite, it is unclear whether the root's facts are wanted too. I wrote both.
- FRICTION: `pnpm install` printed WARN lines about missing `dist/node/bin.js` for apps; the CLI ran from source (`scripts/cli.mjs`) without a build, so no action needed, but the skill does not say whether a build of `fsm.process` is needed first.

## Totals

- validate attempts: 2 (plus 1 inside check.sh)
- check.sh attempts: 1
- wall time: 11:38:09 → 11:42:04 (about 4 minutes)
