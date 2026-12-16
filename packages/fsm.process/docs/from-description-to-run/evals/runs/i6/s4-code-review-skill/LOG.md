# LOG — eval i6 s4-code-review-skill

Start: 01:01:21

- 01:01:21 pnpm install — `pnpm install` — Done in 4.1s (2 bin-link warnings for apps, harmless)
- 01:01:40 read skill SKILL.md + reference/{chart,code,patterns,testing}.md + check.sh — ok
- 01:01:50 read source.md (code-review skill: fixed point, spec, standards, 2 parallel sub-agents, aggregate)
- 01:01:38 read examples Summarize, Trip; created work folder, .gitignore (.home/)
- 01:04:09 wrote MAPPING.md (23 rows, 7 ends, 2 loops, goals) — step 1/3
- 01:05:10 wrote process.json + process.fsm.json for CodeReview, StandardsReview, SpecReview — step 2
- 01:05:11 validate #1 — `node packages/fsm-process.core/scripts/cli.mjs validate <work>/processes` — 12 × P1 only (no triggers yet), as step 2 expects — logs/01-validate-chart.txt
- 01:05:11 Goals section written in MAPPING.md — step 3: every fact has a child
- FRICTION: the skill's fan-out pattern publishes through `ctx.shared`, but the one-line summary needs each axis's count and worst finding; the skill says nothing on passing structured results back. Did: each child also writes reports/<axis>.json { findings, worst } to shared data.
- FRICTION: "Read nothing else under evals/" + testing.md "a stand-in cannot read files outside the run" + "never by the spelling of a path": with one repo parameter, the only honest way to vary the fake is the fixed point (main / checkpoint / HEAD / nope) over one repository. Did that.
- 01:06:58 wrote fixtures/setup.sh (git repo + tracker from scripted/repo.json), tested by hand in scratchpad: refs main/checkpoint/HEAD ok, `nope` fails — ok
- 01:06:58 wrote triggers, handlers, prompts, stand-ins for the 3 processes — step 4
- 01:06:58 validate #2 — `… cli.mjs validate <work>/processes` — valid: CodeReview, SpecReview, StandardsReview (no warnings) — logs/02-validate-code.txt
- 01:07:27 wrote 11 path files (every end, both loops, each decline, loop repeated with unchanged data) — step 5
- 01:07:27 check.sh #1 — `.claude/skills/fsm-process-from-description/scripts/check.sh <work>` — 11/11 PASS, no AMBIGUOUS/VACUOUS — logs/03-check.txt, logs/check/
- 01:07:27 read .home/issue-spec review.md: ## Standards (3 hard, 2 judgement), ## Spec (missing trim, scope creep), summary line per axis — matches outcomes
- 01:07:27 check.sh #2 (real agent) — `check.sh <work> claude real-spec-bad-path` — PASS (reported), route FindSpec:notFound ×2 → found, 2 children — logs/04-check-claude.txt, logs/check/summary-claude.txt (ended 01:08:30)
- 01:08:43 read real review.md: Standards 6 findings (3 documented rules cited + extra commit-message rule, 2 smells), Spec 3 (missing trim, 2 scope creep); summary line had "pure.." — the agent's worst ends with "."
- FRICTION: code.md says a prompt must fix "the exact shape of any text a later step copies verbatim", but nothing warns that a one-sentence output a later step embeds in a sentence may carry its own final period. Did: Aggregate strips trailing periods from worst.
- 01:08:43 fixed Aggregate (strip trailing "." of worst)
- 01:08:58 check.sh #3 — `check.sh <work>` — 11/11 PASS again after the Aggregate fix — logs/05-check.txt
- 01:09:17 wrote RESULT.md (summaries, real-agent reading, fakes, 10 ambiguities, untested routes) — step 6
- FRICTION: testing.md asks for one path per place `failed`/`childFailed` lead, but a stand-in "cannot read files outside the run" and must not key on a path's spelling, so a failure that only comes from an unreadable repository has no honest trigger. Did: no failure paths, listed as untested in RESULT.md.
- FRICTION: check.sh writes its own logs into `<work>/logs/check/`, and this eval also wants `<work>/logs/<nn>-*.txt`, so the same output is saved twice (tee'd copies). Harmless; kept both.
- FRICTION (minor): the skill does not say how a person's free-text answer that must be checked against an outside resource (the spec path) gets validated. Code cannot read the repo, so I looped the answer back into the agent state (`specHint`, `specRound` stamp), as patterns.md's "Sent back" bullets suggest.

## Totals

- validate attempts: 5 (2 by hand, 3 inside check.sh); validate errors after step 2: 0
- check.sh attempts: 3 (2 scripted, 11/11 PASS both times; 1 real agent, 1/1 PASS)
- wall time: 01:01:21 → 01:09:17
