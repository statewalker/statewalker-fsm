# LOG: eval i13, s1-purchase-request

Start: 14:06:37

- 14:06:37 Ran `pnpm install` at the repo root. Result: done in 4.4s, two WARN lines (missing dist bin for apps/fsm-process-explorer and fsm-process-debugger), harmless here.
- 14:06:40 Read SKILL.md. Result: 6 steps, references chart.md, patterns.md, code.md, testing.md.
- 14:06:50 Read source.md (s1-purchase-request). Result: 5 numbered steps, two ends (ordered, rejected), one person-driven loop (send back), one data branch (> 1000 EUR).
- 14:07:30 Read reference/chart.md, patterns.md, code.md, testing.md, example/Talk and scripts/check.sh. Result: Talk is nearly this shape (chair/committee by length).
- 14:08:10 Read examples/processes/Expense triggers (forms only). Result: confirms answer shape (status, answer.value).
- 14:07:23 Created work folder with .gitignore (.home/), logs/, paths/, processes/PurchaseRequest/.
- 14:08:20 Wrote MAPPING.md (stages, engine rows, otherwise, loops, declines, persons, outside resources, out of scope, Goals). Result: 14 stage rows, 4 engine rows.
- 14:08:40 Wrote process.json + process.fsm.json (Request, Withdrawn, Approval{Manager, Amount, Finance, Approved}, Order). Command: `node packages/fsm.process/scripts/cli.mjs validate processes` → logs/01-validate.txt. Result: only P1 errors (7 leaves without trigger): step 2 done.
- 14:08:45 FRICTION: SKILL rule 5 says to route `failed`/`timedOut` "where the source or common sense says", but is silent for a forms-only process with no agent and no timeout; validate gave no M1/M6 warning. Did: drew no engine-event routes, listed as untested in RESULT.md.
- 14:08:50 FRICTION: chart.md says the `approval` kind has "its `reject` read as a decline", which is ambiguous: does a reject answer arrive as `status: "declined"` or as `decision: "reject"`? Did: handled both in the Finance trigger (both → `rejected`, told apart by `status`); path finance-rejects (answer `{decision:"reject"}`) shows it arrives as an answered decision.
- 14:08:55 Moved `status` output from Request to Withdrawn (Withdrawn's trigger assigns it; code.md: declare each assigned variable on its own state).
- 14:09:00 Wrote triggers/purchase-request.ts and handlers/main/purchase-request.ts. Command: validate → logs/02-validate.txt. Result: `valid: PurchaseRequest`, no warnings. Step 4 done (no agent states, so no prompts/stand-ins).
- 14:09:05 FRICTION: chart.md says a field with `minLength: 1` "needs no check", while code.md re-asks a text of spaces; `orderNumber: "  "` passes minLength. Did: trimmed in the trigger, no re-ask; listed untested in RESULT.md.
- 14:09:10 FRICTION: testing.md, Declines: "forms whose declines reach the same end with the same variables set share one path" vs patterns.md "assign a variable telling them apart" — every decline gets a distinct `status`, so no two share, and every form needs its own decline path. Did: one decline path per form (5, one on the edit after a send-back).
- 14:09:11 Wrote 13 path files. Command: `.claude/skills/fsm-process-from-description/scripts/check.sh <work>` → logs/03-check.txt. Result: 13/13 PASS, no AMBIGUOUS.
- 14:09:40 Negative check: `trace.mjs check` with a path whose forms text is wrong (scratchpad copy). Result: mismatch reported, exit 1: checks bite.
- 14:09:50 FRICTION: testing.md "Pin a looping state on every path ending like a path where it loops" — some paths lacked `visits` for Manager/Request. Did: added `visits` Manager/Request to every path.
- 14:10:03 check.sh rerun → logs/04-check.txt. Result: 13/13 PASS, no AMBIGUOUS (ended 14:10:41).
- 14:10:45 Step 5b: no agent states → "none: no agent states" in RESULT.md. FRICTION (minor): SKILL points to `example/` ("copy it out first") — not needed here; skipped.
- 14:11:00 Wrote RESULT.md.

## Totals

- validate attempts: 2 direct (logs/01, logs/02) + 2 inside check.sh.
- check.sh attempts: 2 (both 13/13 PASS).
- Wall time: 14:06:37 → 14:11:30, about 5 minutes.
