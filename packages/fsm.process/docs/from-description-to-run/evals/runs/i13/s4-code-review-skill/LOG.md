# LOG: eval i13, s4-code-review-skill

| time | action | command | result |
| --- | --- | --- | --- |
| 14:06:30 | Start; pnpm install at repo root | `pnpm install` | Done in 4.6s (2 bin-link WARNs for unbuilt dist, harmless) |
| 14:06:30 | Read SKILL.md and the source | `cat SKILL.md source.md` | code-review skill: pin fixed point, find spec, find standards, two parallel sub-agents, aggregate |
| 14:07:10 | Read reference/chart.md, patterns.md, code.md, testing.md | `cat reference/*.md` | read whole |
| 14:07:50 | Read check.sh, example/ and examples Summarize, Trip | `cat …` | agent + fan-out shapes known |
| 14:08:44 | Work folder created with `.gitignore` (`.home/`) and `logs/` | `mkdir -p logs; echo .home/ > .gitignore` | ok; `claude` CLI present at /opt/node22/bin/claude |
| 14:09:36 | Step 1: wrote MAPPING.md (stages, done-whens, ends, loops, people, resources) | Write MAPPING.md | 18 stage rows, 3 processes planned |
| 14:09:36 | FRICTION: SKILL.md says the tracker setup check goes 'where the source puts it, after the checks that fail without asking anyone'; the source puts it before step 1, which needs a person. Placed it after PinPoint, before FindSpec (the only user). | — | decision logged in MAPPING row 1 |
| 14:10:38 | Step 2: charts written (CodeReview, StandardsReview, SpecReview); validate #1 | `fsm validate processes` | 16 errors, 0 warnings (logs/01-validate.txt) |
| 14:10:57 | Step 3: Goals section in MAPPING.md; reread descriptions/outcomes/events | — | no change needed |
| 14:11:38 | Fakes: fake.json (source), fixtures/setup.sh + build.mjs build 8 git repos, tracker, specs; tried in a scratch copy; recorded mainSha/log/diffFiles into fake.json | `WORK=… sh setup.sh` in a copy | ok, deterministic SHAs |
| 14:14:06 | Step 4: triggers, handlers, prompts, stand-ins for CodeReview, StandardsReview, SpecReview | Write … | 5 agent states, 5 prompts |
| 14:14:13 | validate #2 | `fsm validate processes` | valid: CodeReview, SpecReview, StandardsReview; no warnings (logs/02-validate.txt) |
| 14:15:45 | Step 5: 14 path files; check.sh #1 (CHECK_LIMIT=90) | `check.sh .` | 14/14 PASS, no AMBIGUOUS, 45 s (logs/03-check.txt) |
| 14:15:59 | Step 5b: paths/real-issue-found.json; run once with stand-ins | `check.sh . scripted real-issue-found` | 1/1 PASS (logs/04-check-real-scripted.txt) |
| 14:16:02 | Step 5b: real agent run started (background) | `CHECK_LIMIT=1500 check.sh . claude real-issue-found` | see next entry |
| 14:16:30 | FRICTION: testing.md asks for a wrong-once and a bound path for *every* loop with no person, and also caps wrong-once paths at three when there are more than three agent checks; with 3 bounded loops + 2 fail-at-once checks the two rules pull apart. Wrote wrong-once for all three loops (both child loops share docs-found) and a bound path for each. | — | 14 paths |
| 14:16:30 | FRICTION: code.md does not say whether `state:visit` already counts the current visit (1 on the first). Assumed yes; the bound paths (visits 3 → checkFailed) confirmed it. | — | confirmed by standards-bound, child-*-bound |
| 14:16:30 | FRICTION: the stand-ins must read only their JSON copy of the fake, but a git fake's SHAs exist only after setup.sh builds it. Fixed author/committer dates make SHAs deterministic; recorded mainSha/log/diffFiles into fake.json after one build. The skill is silent on this. | node script over a scratch copy | fake.json carries SHAs |
| 14:16:30 | FRICTION: testing.md's `children` check: unclear whether `{ "SpecReview": 0 }` is allowed for "never spawned". Pinned the skipped Spec reviewer with `vars.pending: ["standards"]` and `## Spec` text instead. | — | no-spec, no-tracker-declines |
| 14:16:30 | FRICTION (source): "Quote the spec line for each finding" while scope-creep findings have no spec line. Decided: scope creep quotes `"(not in spec)"`, checked by the ReviewSpec trigger. | — | RESULT.md |
| 14:16:30 | FRICTION (source): "the worst issue within each axis" is the aggregator's call in the source; the aggregate here is code, so each reviewer returns `worst` and Aggregate copies it. | — | RESULT.md |
| 14:18:32 | Step 5b: real agent run ended (started 14:16:02, ~2 min) | `CHECK_LIMIT=1500 check.sh . claude real-issue-found` | PASS real-issue-found (reported); all 5 agent states by claude; no loop taken (logs/05-check-real-claude.txt) |
| 14:19:13 | Step 6: RESULT.md written (summaries, counts, fakes, ambiguities) | Write RESULT.md | done |
| 14:19:13 | FRICTION: testing.md tells you to read the real agent's job files under `.home/<path>/runs/<run>/instances/<instance>/jobs/`, but they are `require`-only through an absolute path; a relative path gave MODULE_NOT_FOUND. Read the real outputs from the `vars:` line of logs/check/real-issue-found.txt instead. | node -e require(…) | own slip; vars line enough |
| 14:19:13 | FRICTION: 5b asks for a real path "through an agent loop forced by real input"; here every loop guards a rule no honest input breaks (a smell filed as hard, an unquoted finding, a required standards file left off), so the real path takes the main chain with no loop, as RESULT.md says. | — | noted |

## Totals

- validate attempts: 2 standalone (01: P1 only, as expected before code; 02: valid), plus the validate step inside each of 3 check.sh runs
- check.sh attempts: 3 (full scripted 14/14 PASS on the first try; real path with stand-ins 1/1; real path with claude 1/1)
- wall time: 14:06:30 → 14:19:13 (12 min 43 s)
