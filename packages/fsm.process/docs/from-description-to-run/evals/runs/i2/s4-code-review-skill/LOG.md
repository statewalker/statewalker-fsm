# LOG — i2 / s4-code-review-skill

(Entries before 22:36:50 were written after the fact; their times are reconstructed from tool order, within the 22:35:34–22:36:50 window.)

- 22:35:34 Start. `pnpm install` at repo root → Done in 3.8s (2 WARN: bin links for apps/fsm-process-* could not be created, dist missing; harmless).
- 22:35:36 Read the skill `SKILL.md` → 6 steps, 5 engine rules.
- 22:35:40 Created work folder, `.gitignore` with `.home/`, `logs/`.
- 22:35:41 Read source `evals/scenarios/s4-code-review-skill/source.md` (code-review skill: pin fixed point, find spec, find standards, two parallel sub-agents, aggregate).
- 22:35:50 Read reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh.
- 22:36:20 Read examples Trip, Summarize, Ballot, TeamPoll (chart, triggers, handlers, scripted).
- 22:36:50 FRICTION: patterns.md "Different steps at the same time" uses `job:*` keyed by spawn key (code.md), but the Trip example (the one SKILL.md names for "two different children at once") uses `child:*` with `process`/`event`. Two join idioms, no word on which to prefer. Did: followed code.md (`job:*` + `var:pending`), the one the skill's own reference shows.
- 22:38:05 Wrote MAPPING.md (15 rows, 7 ends, no loops) and charts: processes/{CodeReview,StandardsReview,SpecReview}/process.json + process.fsm.json.
- 22:38:26 validate #1: `node …/cli.mjs validate processes` → only P1 errors (13 leaves without trigger), as step 2 expects. logs/01-validate.txt
- 22:39:31 Wrote code: triggers, handlers, prompts (Verify, SearchSpec, FindStandards, StandardsCheck with the full smell baseline, SpecCheck), scripted stand-ins for all 3 processes.
- 22:39:51 Wrote 12 path files (5 × reported, setupNeeded, badRef, emptyDiff, 2 × cancelled, failed, reviewFailed). Verify stand-in now fails on a repo named not-a-repo.
- 22:40:14 check.sh #1: `check.sh .` → validate ok, build ok, 10 PASS, 2 FAIL (cancelled-spec got failed; review-failed-spec-unreadable got childFailed). 19.7s. logs/03-check.txt
- 22:40:31 inspect cancelled-spec → step 5 `failed`, check outputs: "declared outputs did not change: specAnswer" (proposed cancelled). My error against rule 1: the decline branch of AskSpec assigned nothing to the required `specAnswer`. Fix: assign specAnswer on decline. logs/04-inspect-cancelled-spec.txt
- 22:40:31 FRICTION: a failed child (SpecReview, agent threw) ended the root on engine `childFailed`, not on the join trigger's `reviewFailed`. code.md's join example returns `sectionFailed` for a failed job, and rule 5 says "route childFailed", but nothing says which one fires: in practice the engine's `childFailed` wins and the join's failure branch is dead. Did: kept both routed (reviewFailed as a guard), renamed the path to child-failed-spec-unreadable, expect `childFailed`.
- 22:40:53 check.sh #2 → 12/12 PASS, exit 0. logs/05-check.txt
- 22:41:21 Read the two report.md outputs (reported-issue-spec, reported-no-spec): ## Standards / ## Spec, unmerged, summary line per axis; "No spec available" when skipped. OK.
- 22:41:21 FRICTION: the skill does not say how a scripted stand-in makes an agent state fail (to test a `failed` / `childFailed` end). Found by reading the engine (src/agents/scripted.ts, port.ts: "an error thrown by the stream fails the call"): the stand-in throws. Steered by inputs only (repo containing `not-a-repo`, specSource containing `missing`), as code.md asks.
- 22:41:21 FRICTION: P2 says "every string literal a trigger returns counts" as an event, but not whether literals used only in comparisons (`status === "ok"`) count. Did: put every non-event string (comparisons and assigned values) in constants, to be safe; never tested the other way.
- 22:41:21 FRICTION: step 5 asks for "one that repeats each loop with unchanged data"; this source has no loop, so no such path. The skill is silent on loop-free sources; noted in RESULT.md.
- 22:41:21 FRICTION: source ambiguity the skill gives no rule for: "If not [tracker provided], tell the user to run /setup-matt-pocock-skills" does not say whether to stop. Did: an end `setupNeeded` with a `notice` output (recorded in RESULT.md).
- 22:41:21 Not run: `check.sh <work> claude` (real agent). Scripted only; the real agent would need a real repo at `repo` and agent CLI credentials.
- 22:41:21 Wrote RESULT.md.

## Totals

- validate attempts: 2 standalone (logs/01-validate.txt, logs/02-validate.txt) + 2 inside check.sh (logs/check/validate.txt) = 4; first `valid:` on standalone attempt 2.
- check.sh attempts: 2 (logs/03-check.txt: 10/12 PASS; logs/05-check.txt: 12/12 PASS). Inspect: 1 (logs/04-inspect-cancelled-spec.txt).
- Wall time: 22:35:34 → 22:41:30 ≈ 6 min.
- 22:41:25 Commit work folder and push.
