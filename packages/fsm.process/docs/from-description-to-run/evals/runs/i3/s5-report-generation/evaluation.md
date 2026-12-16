# Evaluation — i3 / s5-report-generation

Evaluator reran everything with a frozen copy of the skill scripts
(`/tmp/claude-0/s/095379950585/scratchpad/eval-i3/s5-report-generation/scripts/`, `cli=` set to the repository CLI),
on two fresh copies `a/` and `b/` run one after the other, and a third copy `c/` holding only `08-section-limit` for C9.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: Report, Section`, no warning; `check.sh` on a and b: `validate: ok; build: ok` (`a/logs/check/build.txt` lists both bundle hashes). |
| C2 | 3 | All 14 paths PASS on both copies. Every expected path is covered: happy (01), outline sent back once (04, plus 05 twice), section with fix rounds (07 one fix, 08 two fixes then `limit`), final changes to one section (09, 10), cancel at outline (06) and at final (12). Ends approved / abandoned all present, plus `failed` (13) and `childFailed` (14). |
| C3 | 3 | MAPPING.md rows 1–7 quote every sentence of the source; the chart matches them. Additions are documented and forced by the skill: brief decline → `abandoned` (RESULT.md ambiguity 1; every form's decline must be routed), `unusable` re-asks for brief and final, `failed`/`childFailed` ends. Nothing in the source is missing (outline approval loop, parallel writers, draft/review bounded at two fix rounds with notes kept, assistant intro/conclusion, appendix, partial re-run, re-assembly). |
| C4 | 3 | Persons are `asks` (`brief`, `outline`, `final`); decisions in triggers (`Section/triggers/section.ts:15-29`, `Report/triggers/report.ts:89-128`); sections are spawned children (`Report/process.fsm.json:145`, handler `report.ts:169-195`, keys `section-<slot>-v<visit>`, 09 respawns only `section-2-v2`); agent states have prompts, stand-ins and `Write` where they write files; results reach the parent through shared data (`Section/handlers/main/section.ts:51-57`, read by `Collect`). Parallel: in `08` history `root.1 start …482Z`, `root.2 start …483Z`, root.2's Draft writes at …494Z while root.1 is between Draft and Review (…485–505Z); both live until …548Z. No agent input is a test setting: stand-ins decide from the question text ("unpublished", "figures", "confidential", "attached"), which the real agents read too. |
| C5 | 2 | Descriptions are imperatives, outcomes checkable. Minor: `fix` and `limit` event descriptions name two facts each (`Section/process.fsm.json:52-53`: verdict plus the round bound); `Approved`'s outcome ("The approved outline is the one the sections are written from", `Report/process.fsm.json:128`) is not a checkable fact; `Propose`'s trigger does not check "one section per question" stated in the Outline outcome. |
| C6 | 3 | Every trigger reads only its `watch` keys (`job:${k}` under `job:*`) and returns one event; handlers set values, spawn under fixed keys and write shared data with versions; the only agent loop is bounded (`MAX_FIX_ROUNDS = 2`); only `@statewalker/fsm-process.core/triggers` is imported (`grep import` → two lines). Round counters are assigned by triggers, once per event. |
| C7 | 3 | For every path, end event, child count (0/0/0/2…4) and md5 of every `instances/*/data/*` and `shared/*` file are identical between `a` and `b` (`diff a.sum b.sum` → identical), child files included (e.g. 10: four Section children, `section-2-v3`). |
| C8 | 3 | LOG.md: 2 validate runs (one chart-only), 3 scripted check.sh runs (the first failure was the known self-loop route issue), 2 real-agent runs; 15 min wall time; no dead end. One slip: the log of real-agent run 1 was deleted (LOG.md 23:10:34), its history kept in `logs/08-inspect-claude.txt`. |
| C9 | pass | `check.sh c claude` on `08-section-limit` (only path, through the fan-out and the review loop): `PASS 08-section-limit (approved)` in 2 min 55 s. 12 `adapter:"claude"` calls; section 1 `drafted fix drafted fix drafted accept published`, section 2 `drafted fix drafted accept published`; report.md 2,943 words. The review loop was reached with real agents in both sections; this time the real reviewer accepted the third draft, so the `limit` branch itself was not exercised (the session's run 2 did reach `limit`). |

Total C1–C8: 23 / 24.

## Specific checks

- **Parallel sections**: yes (see C4; both children alive at once in every history).
- **Every form's decline routed**: brief (`Report/process.fsm.json:9`), outline (`:63`, `:11`), final (`:20`); paths 03, 06, 12 exercise them.
- **No test setting as agent input**: agent inputs are brief, outline, revision/round stamps, bullets, audience, request, previous, draft.md. Low-risk coupling: `Propose.md` asks the agent to carry keywords "figures, numbers, unpublished, confidential" into bullets, the same words the stand-ins match on.
- **Routes tell paths apart** (each path's route checked by `route.mjs` against every other path's run with the same end, on copy a):
  - discriminating: 05, 10, 12 (and the single-end paths 13, 14);
  - 04 matched also by 05, 09 by 10: acceptable (the longer path contains the shorter loop);
  - 01, 03, 06 matched by every longer run: a subsequence route cannot exclude extra states;
  - 02, 11: their loop is invisible (known self-transition issue, not counted);
  - 07, 08: their routes equal 01's — their difference is inside the Section children, which `route.mjs` cannot see. The session documented the child events in RESULT.md instead.
- **Session's real-agent claims credible**: `agent/logs/check/08-section-limit.txt` ends `ended (approved)` with run id 0727bbb9, the same as `logs/11-inspect-claude.txt`, which shows 12 claude calls and section 1 `fix fix limit`; run 1's NOT ENDED is explained by `logs/08-inspect-claude.txt` (section 1 never drafted).

## Findings

1. **skill, high** — routes cannot tell apart paths that differ only inside spawned children or by absent states. In this run 01, 07 and 08 have the same route, and 03's route also passes for 06 and 12. FRICTION (LOG.md:34) shows the route check already forced the session to weaken routes. Fix: in `scripts/route.mjs` accept `"children": { "<spawn key or Section>": ["drafted","fix",…] }` (events of child instances) and an `"exact": true` flag (or `"absent": [states]`); in `reference/testing.md` say to use them for loops inside children and for short paths.
2. **engine + skill, high** — an agent that returns no outputs in a state whose outputs are all optional (rule 1 forces this inside loops) leaves the run waiting forever. FRICTION (LOG.md:51): "an agent that gives up by submitting no outputs is not turned into `failed` when every output is `"required": false` … The state then waits forever". Fix: engine — treat an agent call that ends with no output and no written file as `failed` ("the agent returned nothing"); until then, SKILL.md rule 1/rule 5 should say so and require prompts to name exactly when to fail and to always write the stamped output otherwise.
3. **skill, medium** — real-agent checks are awkward: `check.sh` has no path filter and a fixed 300 s wait that cannot tell a hang from slowness. FRICTION (LOG.md:44): "check.sh runs every file in `<work>/paths/` and has no path filter"; (LOG.md:53): "NOT ENDED does not tell a hang from slowness". Fix: `scripts/check.sh <work> [agent] [path-glob]`, a wait taken from an env var (default longer for `claude`), and on NOT ENDED print the open requests / running jobs from `cli inspect`.
4. **skill, low** — `reference/code.md`'s stand-in `Call` type shows only `files.write`; a reviewer stand-in must read its input file. FRICTION (LOG.md:23). Fix: add `read(p): AsyncIterable<Uint8Array>` and `exists(p)` to the type, with a 3-line `readText` helper.
5. **skill, low** — SKILL.md rule 5 does not say that an unrouted `failed` inside a child ends the child as failed and gives the parent `childFailed` (and cancels siblings). FRICTION (LOG.md:17, :36). Fix: one sentence in rule 5.
6. **session, low** — event descriptions `fix`/`limit` name two facts; split the round bound into the outcome or a note, and give `Approved` a checkable outcome.
