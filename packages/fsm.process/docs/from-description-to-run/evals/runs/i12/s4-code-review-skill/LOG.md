# LOG — eval i12 s4-code-review-skill

Start: 13:09:03

- 13:09:03 — read SKILL.md; `cat .claude/skills/fsm-process-from-description/SKILL.md` → 6 steps, rules, refs chart/patterns/code/testing.
- 13:09:20 — `pnpm install` → Done in 5.2s (warnings: bin links for explorer/debugger apps missing dist, harmless).
- 13:09:40 — read source.md (code-review skill: fixed point, spec source, standards, 2 parallel sub-agents, aggregate).
- 13:10:30 — read reference/chart.md, patterns.md, code.md, testing.md.
- 13:11:50 — read examples Summarize, Trip, Stay; `claude --version` → 2.1.348 (real agent available).
- 13:12:47 — wrote MAPPING.md (19 rows, ends, loops, goals). Design: root CodeReview + children StandardsReview, SpecReview.
- FRICTION: the skill says the source's opening words are a start parameter `request`, but this source's arguments are a fixed point and a spec path the skill reads separately; I used parameters `fixedPoint` and `specPath` instead of a free-text `request` (an extra agent to parse it would add nothing testable).
- FRICTION: patterns.md "Declines" gives no rule for a decline of a form whose answer is optional to the source's outcome (AskSpec: "where is the spec?"). The notice rule ("a decline goes on without that option") is closest; I routed AskSpec's decline to go on without the Spec axis.
- 13:14:01 — wrote process.json + process.fsm.json for CodeReview, StandardsReview, SpecReview; `$FSM validate processes` → logs/01-validate.txt: only P1 (no triggers yet), as step 2 expects.
- 13:14:30 — wrote Goals section in MAPPING.md (step 3): every root/child fact has a child, every child serves a fact.
- 13:16:28 — wrote CodeReview triggers, handlers, stand-ins (scripted/code-review.ts + repos.json), prompts Pin/FindSpec/FindStandards.
- 13:16:59 — wrote StandardsReview and SpecReview triggers, handlers (Publish), stand-ins (+ cases.json), prompts (Standards prompt carries the smell baseline in full).
- 13:14:48 — fixtures: build.mjs + setup.sh build 9 repos and the tracker from processes/CodeReview/scripted/repos.json; tried in a scratch copy → repos built, deterministic SHAs.
- 13:17:16 — `$FSM validate processes` → logs/02-validate.txt: `valid: CodeReview, SpecReview, StandardsReview`, no warnings (step 4 done).
- 13:18:01 — wrote 16 path files (paths/*.json).
- 13:19:32 — `CHECK_LIMIT=90 check.sh .` → logs/03-check.txt: 15 PASS, 1 FAIL (spec-file: my path expected a list order and a citation the stand-in does not produce; path file wrong, not the code). Fixed the path's checks.
- 13:21:03 — `check.sh .` → logs/04-check.txt: 16/16 PASS, no AMBIGUOUS (step 5 done).
- 13:21:14 — wrote paths/real-issue.json (issue case: Pin, FindSpec via tracker, FindStandards, both reviews); started `CHECK_LIMIT=1800 check.sh . claude real-issue` in background → logs/05-run-real.txt.
- FRICTION: check.sh's own log lives in logs/check/, and the task asks for logs/<nn>-<what>.txt too: I redirect each check.sh's stdout to logs/<nn>-check.txt; the per-path details stay only in logs/check/ (overwritten each run), so earlier runs' per-path logs are lost. The skill is silent on keeping per-run history.
- FRICTION: testing.md says "a path answers forms, never actions", and vars checks hold stand-in values; the skill does not say whether the `findings` count line ("1 findings") should be grammatical — left as is, the summary's format is my choice and is in RESULT.md.
- FRICTION: code.md's rule "A check reads a form the prompt fixes" pushed me to add a strict report format (headings, `(standard: …)`, `possible `, `spec: "…"`) to both review prompts. The source asks only "cite the standard" and "quote the spec line"; the exact syntax is added for the trigger's sake and binds the real agent too (code.md allows this, but it changes what the source's reviewers write).
- 13:23:21 — real run finished: `check.sh . claude real-issue` → logs/05-run-real.txt: PASS real-issue (reported), all 5 agent states by claude, about 2 min, no loops. Read review.md, spec.md, repo status (unchanged): they meet the outcomes.
- 13:23:56 — wrote RESULT.md (summary, real run, attempts, fakes, 12 ambiguities, untested list).
- FRICTION: `find … -name spec.md` on the run home also hits the shared `reports/spec.md`: the axis name "spec" clashes with the root's `spec.md` file when reading runs by hand. Not a bug, but it confused my first read; renaming would cost nothing.
- FRICTION: the skill asks for a `childFailed` path "where the child's stand-in fails for one fixture case", plus a bound path for every agent loop, plus a wrong-once path per check: with two children and a root check that adds up to 7 failure/loop paths for a 5-stage source (16 paths in all). It is not clear whether checks may share a wrong-once path. I combined them into one (`rough`).

## Totals

- validate attempts: 2 by hand (01, 02), plus one inside each check.sh run.
- check.sh attempts: 3 (2 scripted: 15/16 then 16/16; 1 real agent: PASS).
- Paths: 16/16 scripted PASS, 1/1 real PASS.
- Wall time: 13:09:03 → 13:24:30, about 15 minutes.
