# LOG — eval i3 s1-purchase-request

Start: 22:58:28

- 22:58:28 — pnpm install at repo root — `pnpm install` — done in 3.3s (2 bin-link warnings in apps/, harmless)
- 22:58:40 — read SKILL.md and reference/{chart,code,patterns,testing}.md, scripts/check.sh — `cat` — read
- 22:58:50 — read source.md — `cat .../s1-purchase-request/source.md` — 5 steps, ends: ordered / rejected
- 22:59:10 — read examples/processes/Expense for file layout — `cat` — forms-only example, ok
- 22:58:52 — created work folder, .gitignore (.home/), LOG.md — `mkdir -p logs processes paths` — ok
- 22:59:27 — step 1: wrote MAPPING.md (stages, ends, loop, resources, goals) — `Write MAPPING.md` — ok
- 22:59:27 — step 2: wrote process.json + process.fsm.json — `Write` — ok
- 22:59:45 — log validate #1 (chart only) — `cli.mjs validate processes > logs/01-validate-chart.txt` — 6 x P1 only (no triggers yet) — step 2 done
- 22:59:45 — step 3: Goals section already in MAPPING.md; every fact has a child — `-` — ok
- 22:59:45 — step 4: wrote triggers/purchase.ts, handlers/main/purchase.ts (no agent states) — `Write` — ok
- 23:00:00 — validate #2 (with code) — `cli.mjs validate processes > logs/02-validate-code.txt` — valid: Purchase, no warnings — step 4 done
- 23:00:00 — step 5: wrote 11 path files — `python3 gen` — ok
- 23:00:42 — check.sh #1 (scripted) — `.claude/skills/fsm-process-from-description/scripts/check.sh <work> > logs/03-check.txt` — 11/11 PASS in 16s
- 23:00:42 — inspected logs/check: boundary-1000 route has no Finance; sendback form message carries the question — `tail/grep logs/check/*.txt` — ok
- 23:00:40 — wrote RESULT.md (step 6) — `Write RESULT.md` — ok

## FRICTION

- FRICTION: "answers the question by editing the request" — the skill (code.md) shows `ctx.form(id, { message, display })` overrides only; it is silent on pre-filling a `questions` form with the previous answer. Did instead: re-open the same form with the question and the previous values quoted in the message; the requester re-enters the whole request.
- FRICTION: `route` in a path file can only assert states that WERE entered, not that a state was NOT entered. The boundary path (1000 € → no Finance) cannot be checked by check.sh; I read the printed route in `logs/check/boundary-1000-ordered.txt` by hand.
- FRICTION: patterns.md ("Sent back") says the rejecting trigger's `facts: { reason }` reaches "the next visit" via `ctx.previousReason`, but is silent on whether that holds when the send-back event bubbles out of a composite (`Approval/Manager --sendBack--> Purchase/Request`). Did instead: also assign the question to a `question` variable and fall back to it in the `Request` handler.
- FRICTION (minor): testing.md "One path per cancel end" vs. patterns.md "every form can be declined": with four forms there is one `cancelled` end reached from four places; unclear whether one path or four. Wrote four (one per form) with a `route` each.
- FRICTION (minor): SKILL.md step 3 (Goals) has no command to check it; done by hand in MAPPING.md.
- FRICTION (minor): `pnpm install` warns it cannot create the `fsm-process` bin in apps/fsm-process-explorer and apps/fsm-process-debugger (dist not built). Harmless here: the skill uses `scripts/cli.mjs` directly.

## Totals

- validate attempts: 2 standalone (`logs/01-validate-chart.txt`, `logs/02-validate-code.txt`) + 1 inside check.sh (`logs/check/validate.txt`)
- check.sh attempts: 1 (`logs/03-check.txt`): 11/11 PASS
- Wall time: 22:58:28 → 23:00:42 (about 2 min 15 s)
