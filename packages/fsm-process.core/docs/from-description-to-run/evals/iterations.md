# Iterations

Scores are the evaluators' (criteria.md, C1–C8 out of 24; C9 the real-agent rerun). Effort is from each session's LOG.md.

## Iteration 1 (skill v1, 2026-12-14)

| Scenario | Total | C9 | Validate / run attempts | Wall time |
| --- | --- | --- | --- | --- |
| s1-purchase-request | 22 | n/a | 3 / 8 | 5 min |
| s2-incident-runbook | 21 | pass | 8 / 24 | 12 min |
| s3-triage-skill | (pending) | | 5 / 50 | 10 min |
| s4-code-review-skill | 21 | fail | 4 / 11 | 13 min |
| s5-report-generation | 21 | pass | 6 / 14 | 12 min |

Every session reached every expected end with scripted agents; the points were lost on effort (dead ends) and on runs that fail at run time while `validate` passes. Findings, by how many sessions hit them:

1. **Required outputs must change on every visit** (4 of 5; 1 to 3 failed runs each): undocumented, invisible to the validator; a loop with unchanged data, an output only some branches write, or a re-assigned equal value fails the run.
2. **Leading `/` in paths** (5 of 5): chart and handler paths relative, watch keys `file:/x`; a wrong handler or display path fails only at run time.
3. **Running paths** (5 of 5): `(sleep 600; echo quit)` blocked each run for its whole sleep; sessions wrote their own runners; parallel CLI calls lost runs (the CLI bundles into one shared file).
4. **A real agent works in an empty folder** (s4, C9 fail): the repository to review was never an input, so the real run ended `badRef`.
5. **Fan-out rounds** (s5): `child:*` lists instance ids, not spawn keys, and keeps earlier rounds; shared writes need the current version to overwrite.
6. **Missing patterns**: a choice with free text, lists in forms, cancel, composites, waits the tests can shorten, outside systems (git, an issue tracker), multi-entry sources, referenced files that are absent.
7. **Scripted stand-ins** had no documented way to vary per path; sessions used markers in user-facing text.

Changes in skill v2:

- SKILL.md gets "The engine rules the validator does not catch" (outputs change, relative paths, the agent's empty folder, child results through shared data, `childFailed`/`failed` routing), outside resources in step 1, and a loop-with-unchanged-data path in step 5.
- `scripts/check.sh` validates, builds and runs every path one at a time; answers files carry `process`, `expect` and `params`, so a path reruns from its file alone.
- patterns.md: choice with text, decisions marked non-required, bounded loops, outside systems, fan-out by `job:*` keys with rounds and versioned shared writes, parallel different children and optional branches, waits shortened through parameters.
- chart.md: root parameters, a composite example (pass-through leaf), `enum`, lists, cancel, P2 and P5.
- code.md: the context type with `visit` and versioned `shared`, trigger examples for each pattern, a round-aware join, a publishing child, stand-ins steered by inputs.
- Evaluation: `check.sh` on copies; expectations of s1 (unchanged resubmission) and s4 (repository as input, more ends) sharpened.

Engine findings filed after iteration 1: statewalker/statewalker-fsm#300 (examples' agents cannot write files), #301 (CLI quits on closed stdin while an agent works), #302 (dot folders read as processes), #303 (parallel CLI calls race), #304 (the required-outputs check), #305 (leading slash in paths), #306 (P2 false positives), #307 (agents use undeclared tools).
