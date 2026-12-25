# LOG — eval i14 s4-code-review-skill

Start: 07:59:53 (first command). Format: time — action — command — result. Times marked ~ were written by hand afterwards (not taken with `date`); all others come from `date +%H:%M:%S`.

- 07:59:53 — pnpm install at repo root — `pnpm install` — done in 13.2s (2 bin-link warnings for the vscode app, harmless)
- ~08:00 — read SKILL.md and reference/chart.md, patterns.md, code.md, testing.md — `cat …` — read
- ~08:01 — read source.md — `cat …/s4-code-review-skill/source.md` — code-review skill, 5 steps, two parallel sub-agents
- ~08:02 — read examples Trip, Summarize, skill example Talk — `cat …` — format understood; claude CLI 2.1.358 present
- 08:04:27 — wrote MAPPING.md (stages, ends, loops, cast, goals) — `Write MAPPING.md` — 12 stage rows, 6 ends, 7 loops
- 08:04:27 — wrote fakes: fake.json (source of truth), fixtures/setup.sh (git repos per case), bin/tracker, docs/tracker.md; tried in a scratch copy — `cp -r fixtures …; sh setup.sh; git log/diff; tracker show 12` — 3 repos + 7 aliases built, SHAs fixed (recorded in fake.json), tracker logs calls
- FRICTION: testing.md says to try a fake 'in a fresh copy inside the work folder'; setup.sh needs $WORK, which check.sh sets but nothing tells you how to set when trying by hand. Did: set WORK to the work folder by hand in a scratch copy.
- 08:05:57 — drew charts CodeReview, StandardsReview, SpecReview (process.json + process.fsm.json) — `cat > processes/*/process.fsm.json` — 3 processes, 10+3+3 leaves
- 08:05:57 — validate #1 (step 2 done-check) — `node packages/fsm.process/scripts/cli.mjs validate <work>/processes > logs/01-validate.txt` — 17 P1 + 4 A3 (agent without prompt), no other errors
- FRICTION: SKILL.md step 2 says done when validate "reports only P1 errors", and step 4 says "validate does not check" prompts/<State>.md; validate does: A3 "has an agent block but no prompt" appears at step 2. Did: accepted P1 + A3 as step 2's done state.
- ~08:05 — step 3 goals check: re-read descriptions/outcomes/events against MAPPING Goals — read — every fact has a state; no change
- 08:09:04 — wrote triggers, handlers, prompts (5), stand-ins (3 files) for the three processes — `Write …` — done
- 08:09:04 — validate #2 (step 4 done-check) — `node packages/fsm.process/scripts/cli.mjs validate <work>/processes > logs/02-validate.txt` — valid: CodeReview, SpecReview, StandardsReview — no warnings
- 08:10:29 — wrote 20 path files (every end, loop, decline, failed, childFailed, wrong-once, 5 bounds) — `node - (generator)` — 20 paths
- 08:10:29 — check.sh #1 (all scripted) — `CHECK_LIMIT=90 check.sh . > logs/03-check.txt` — 20/20 PASS, no AMBIGUOUS
- 08:10:29 — fixed AskSpec unusable note (message repeated itself), wrote paths/real-issue-spec.json — `sed …` — done
- 08:10:45 — scripted run of the real path — `check.sh . scripted real-issue-spec > logs/04-check-real-scripted.txt` — FAIL only on fixtures/tracker/log.jsonl (expected: stand-in does not call the fake); string tried against a hand call of bin/tracker: matches
- 08:13:10 — real agent (claude) on real-issue-spec, 08:10:45–08:11:28 — `check.sh . claude real-issue-spec > logs/05-check-real-claude.txt` — PASS (reported); all 5 agent states run by claude; tracker log shows 2 'show 12' calls; no loop taken
- 08:13:10 — read the real agents' files against the outcomes — `cat review.md, spec.md, job files` — outcomes met; Standards report carries its own ## headings inside ## Standards (noted in RESULT.md)
- 08:14:22 — check.sh #2 (all scripted, after the note fix) — `check.sh . > logs/06-check.txt` — 20/20 PASS, 0 AMBIGUOUS
- FRICTION: the tracker line ("should have been provided … If not, tell the user to run /setup-matt-pocock-skills") fits two patterns.md rules that place it differently: "A setup check before the process → where the source puts it (top), after the checks that fail without asking anyone" and the notice rule ("the value feeds only one of several options → a decline goes on without that option"). Did: notice rule for the route (decline goes on), setup-check rule for the place (after Pin, which fails without asking anyone).
- FRICTION: patterns.md says a child ending on checkFailed "is read by its parent as any end", but says nothing about what the join does with it when a sibling succeeded (aggregate the good axis? fail?). Did: the join (Review) returns checkFailed with failedAxis, the root ends checkFailed; the good axis's report stays only in shared data.
- FRICTION: the Declines rule for a form nobody can do without (AskFixedPoint) takes three nested clauses to resolve ("several non-success ends … none handing it on … → one new cancelled end"); I read badRef/emptyDiff as non-success ends that hand nothing on, so → new `cancelled` end.
- FRICTION: "Every loop with no person in it gets a path reaching its bound" + one format check per agent state gives five bound paths (pin, spec, std, stdreview, specreview) that differ only in which stand-in keeps erring; each needs its own fixture case (aliases in fake.json). Did: wrote all five.
- FRICTION: "Present the two reports … verbatim" and the real Standards agent's report has its own `## Hard violations` / `## Judgement calls` headings, which land at the same level as `## Standards` in review.md. The skill is silent on heading levels for embedded reports; the stand-in did not show it. Did: left it (verbatim), noted in RESULT.md.
- FRICTION: the Pin/FindSpec/FindStandards check loops have no honest input to key a wrong-once path on except the fixture case name; testing.md caps wrong-once paths at three. Did: one wrong-once path (case `smelly`) covering FindStandards, ReviewStandards, ReviewSpec; Pin and FindSpec wrong-once listed untested in RESULT.md (their bound paths do pass through a failed check).
- 08:15:10 — wrote RESULT.md — `cat > RESULT.md` — summary, real run, counts, fakes, ambiguities, untested

## Totals

- validate attempts: 2 run by hand (logs/01, logs/02); plus 4 inside check.sh.
- check.sh attempts: 4 (2 full scripted, both 20/20 PASS; 1 scripted real-path; 1 real claude run PASS).
- Paths: 20/20 scripted PASS, real-issue-spec PASS with claude.
- Wall time: 07:59:53 → 08:15:10 (15 minutes).
