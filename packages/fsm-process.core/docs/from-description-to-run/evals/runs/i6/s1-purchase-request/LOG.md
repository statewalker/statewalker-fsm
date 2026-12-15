# LOG — eval i6 s1-purchase-request

Start: 01:01:14

| time | action | command | result |
| --- | --- | --- | --- |
| 01:01:14 | Install dependencies | `pnpm install` | Done in 3.8s; 2 warnings: bin for fsm-process.core not created in two apps (dist not built) — harmless here |
| 01:01:20 | Read the skill | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 6 engine rules |
| 01:01:30 | Read the source | `cat …/scenarios/s1-purchase-request/source.md` | 5 numbered steps, 2 ends (ordered, rejected), 1 loop (send back) |
| 01:01:35 | Read references | `cat reference/{chart,patterns,code,testing}.md scripts/check.sh` | all read; the chart.md `Talk` example has nearly the same shape as this source |
| 01:01:45 | Read the skill's example work folder | `cat example/**` | Talk: Propose / Selection(Chair, Length, Committee, Accepted) / Schedule — used as template |
| 01:01:49 | Create work folder, `.gitignore` (`.home/`), `logs/`, `paths/`, `processes/Purchase/` | `mkdir -p …; echo ".home/" > .gitignore` | ok |
| 01:02:07 | Step 1+3: write `MAPPING.md` (stages, ends, loop, declined forms, people, outside resources, Goals) | Write `MAPPING.md` | 1 process, 6 leaves, 1 composite, ends `ordered`/`reject`, 1 loop |
| 01:02:25 | Step 2: write `process.json`, `process.fsm.json`; validate | `node packages/fsm-process.core/scripts/cli.mjs validate processes` → `logs/01-validate.txt` | exit 1, only P1 (6 leaves without trigger) — as the skill expects |
| 01:02:46 | Step 4: write triggers + handlers; add `Manager` `unusable` self-loop (send-back without a question); validate | `… validate processes` → `logs/02-validate.txt` | `valid: Purchase`, no warnings |
| 01:03:06 | Step 5: write 12 path files (3 ordered, 2 rejects, 3 send-back variants, 4 declines) | Write `paths/*.json` | all valid JSON |
| 01:03:26 | Run every path | `.claude/skills/fsm-process-from-description/scripts/check.sh .` → `logs/03-check.txt` | 12/12 PASS, 1 AMBIGUOUS (`manager-rejects` passes on `sendback-no-question`) |
| 01:03:49 | Pin `visits` (`Manager: 1`, `Request: 1`) on every reject path, `Manager: 0` on `request-declined`; rerun | `check.sh .` → `logs/04-check.txt` | 12/12 PASS, no AMBIGUOUS/VACUOUS, exit 0 |
| 01:03:55 | Inspect a log | `tail logs/check/sendback.txt` | route/vars/forms as intended; the manager's 2nd form repeats its own question (previousReason) — kept |
| 01:04:05 | Step 5b + 6: write `RESULT.md` | Write `RESULT.md` | real agent: "none: no agent states" |

## FRICTION

- FRICTION: Declined forms vs. the source's ends. patterns.md says a decline goes to the end "that fits" and only a source naming no end gets a new `cancelled` end, but gives no rule for a decline that fits neither named end (the **requester** withdrawing their own request; the **purchaser** declining to order an approved request). Did instead: mapped both to `reject` (the only non-success end) with a status variable `declined` to tell them apart; recorded in MAPPING.md and RESULT.md.
- FRICTION: chart.md says "a field only one choice needs is optional in the schema, and the trigger checks it", but not what the trigger does when the check fails (wait? event?). Did instead: applied patterns.md "Asked until given" — an `unusable` event back to `Manager` with the reason in the next form, plus a path (`sendback-no-question`). This adds a loop the source does not name.
- FRICTION: testing.md's `route` syntax has no way to say "this step happened exactly N times"; my first `"!Request:submitted:2"` was invented syntax (replaced with `"!Manager:sendBack"` before running). The AMBIGUOUS hint from check.sh (add `visits`) was clear and fixed it in one rerun; testing.md's rule "pin a looping state on every path that ends like a path where it loops" covered it, but I only applied it after check.sh flagged it — a note in step 5 of SKILL.md would avoid the extra run.
- FRICTION: `previousReason` also reaches the state that sent the reason (patterns.md says so), so the manager's own `review#2` form shows their own question. Not wrong, but the skill's example handler (`message: ctx.previousReason`) would show the manager their own question with no framing; I prefixed it as a reminder. Silent on whether this is desired.
- FRICTION: P2 rule ("every string literal … inside assign counts") made me move `"declined"`, `"submitted"`, `"ordered"`, `"finance"`, `"manager"` into constants pre-emptively; the skill is clear on this, but it is easy to miss and costs a validate cycle if missed (it did not here).
- FRICTION (minor): `pnpm install` warns that the fsm-process bin cannot be created in two apps (`dist/node/bin.js` missing). Harmless: the skill uses `scripts/cli.mjs` directly.
- FRICTION (minor): SKILL.md points to `docs/from-description-to-run/README.md` as "the engine's full method"; not needed — the reference files plus `example/` were sufficient. Not read.

## Totals

- validate attempts: 2 (standalone) + 2 inside check.sh
- check.sh attempts: 2 (1st: 12/12 PASS + 1 AMBIGUOUS; 2nd: 12/12 PASS clean)
- real-agent runs: 0 (no agent states)
- wall time: 01:01:14 → 01:04:21 (about 3 min 7 s, ~3 minutes)
