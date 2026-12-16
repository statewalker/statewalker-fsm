# LOG — eval i11 s1-purchase-request

Start: 12:09:05 (first command: git status, pnpm install)

| time | action | command | result |
| --- | --- | --- | --- |
| 12:09:05 | Install dependencies | `pnpm install` | Done in 3.8s (two WARN: bins of unbuilt apps missing, harmless) |
| 12:09:10 | Read the skill and source | `cat SKILL.md; cat source.md` | 5-step source, people only, no agent work |
| 12:09:30 | Read references chart.md, patterns.md, code.md, testing.md, example/Talk, check.sh | `cat reference/*.md …` | Talk example is close in shape (chair + committee by length) |
| 12:09:52 | Created work folder, .gitignore (.home/), logs/, paths/, processes/PurchaseRequest | `mkdir -p …` | ok |
| 12:10:15 | Step 1: wrote MAPPING.md (stages, people, done-when, ends, loops, goals) | `cat > MAPPING.md` | 10 stage rows, 4 people, 2 ends, 4 loops |
| 12:11:04 | Step 2: wrote process.json and process.fsm.json (root + Approval composite) | `cat > process.fsm.json` | ok |
| 12:11:04 | validate #1 (chart only) | `$FSM validate processes > logs/01-validate.txt` | only P1 errors (8 leaves without trigger), as step 2 expects |
| 12:11:04 | Step 3: Goals section in MAPPING.md | `(written with MAPPING.md)` | every fact has a child |
| 12:11:04 | Step 4: wrote triggers/purchase-request.ts and handlers/main/purchase-request.ts | `cat > …` | 8 triggers, 4 handlers |
| 12:11:04 | validate #2 | `$FSM validate processes > logs/02-validate.txt` | valid: PurchaseRequest |
| 12:11:36 | Step 5: wrote 13 path files (2 ends × routes, 4 loops, 4 declines/overrides, boundary 1000) | `cat > paths/*.json` | 13 paths |
| 12:12:46 | check.sh #1 (all paths) | `CHECK_LIMIT=90 check.sh . > logs/03-check.txt` | 13/13 PASS, no AMBIGUOUS |
| 12:12:46 | Negative control: copy of the library in scratchpad, one path with a wrong var and a wrong form text | `check.sh <scratch>/neg` | FAIL as expected (forms request#2, vars orderNumber): the checks bite (not counted as a check.sh run of the work folder) |
| 12:12:46 | Step 5b: no agent states, so no real-agent run | `ls processes/*/prompts` | none: no agent states |
| 12:12:46 | Step 6: wrote RESULT.md | `cat > RESULT.md` | summary, table of paths, choices |

Note: the four entries stamped 12:12:46 (and the step-4/validate entries) were written in batch right after the commands ran; the commands themselves ran between 12:10:30 and 12:12:40.

## FRICTION

- FRICTION: **A declined order form has no fitting end.** The source has two ends, "ordered" and "anyone rejects it". patterns.md sends a decline that fits no named end to "the source's end that is not a success", so a purchaser who declines (the item can't be bought) ends on `rejected` although nobody rejected it. Did: routed it to `rejected` with `status: "notOrdered"` and `rejectedBy` unset, and recorded it in RESULT.md. The skill could allow a new end (`notOrdered`) when the success end cannot be reached for reasons other than the named failure.
- FRICTION: **"A trigger checks what a schema cannot say, such as text of spaces" (chart.md) adds loops the source never names.** Each free-text field (item, reason, manager's question, order number) becomes an asked-until-given loop, and SKILL.md step 5 then wants a same-answer-twice path for each. Did: added `unusable`/`unclear` loops for the request, the manager's question and the order number, with one path each (3 of the 13 paths exist only because of this). The skill does not say whether that check is required or only allowed.
- FRICTION: **Which text the requester's re-opened form shows is unclear.** code.md says to show `ctx.previousReason` in a state a send-back returns to, but also that it "carries one reason at a time" and that a form asked again by its own trigger must use a variable. It does not say whether `previousReason` still holds the manager's question after the requester's own `unusable` re-ask. Did: the handler shows the `question` variable (set on sendBack, cleared on approve/reject), with `previousReason` only as a fallback.
- FRICTION (minor): testing.md "forms whose declines go the same way share one path". It is unclear whether the manager's and finance's declines "go the same way" (both go to `Rejected`, from different states). Did: one path (manager), and the finance decline is listed as untested in RESULT.md.
- FRICTION (minor): chart.md says to "route every engine event" (`failed`, `timedOut`) in the leaf's own parent, but it says nothing about a process with no agents and no timeouts. `validate` gave no warning, so none were routed.
- FRICTION (minor): the `forms` check matches the pre-filled value as well as the message (testing.md mentions it in one clause). A check meant for the message (`request#2` contains "Laptop") passes on the default alone. Did: `request#2` checks both the question text (message) and the item (pre-fill).

## Totals

- validate attempts: 2 (01: only P1, as step 2 expects; 02: valid, no warnings). check.sh also validates internally on each run.
- check.sh attempts on the work folder: 1 (13/13 PASS, no AMBIGUOUS); plus 1 negative-control run on a scratch copy (outside the work folder).
- real-agent runs: 0 (no agent states).
- wall time: 12:09:05 → 12:12:59
