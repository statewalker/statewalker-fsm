# LOG: eval i17 s3-triage-skill

Start: 01:33:04 (UTC, container clock)

| time | action | command | result |
| --- | --- | --- | --- |
| 01:33:04 | pnpm install at repo root | `pnpm install` | Done in 12.2s; warnings: bins for dap/lsp/vscode not created (dist missing), harmless here |
| 01:33:10 | read the skill | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps; branches by kind of stage |
| 01:33:20 | read the source | `cat evals/scenarios/s3-triage-skill/source.md` | an agent skill: modes (show / triage / override), people (maintainer), agents, an outside tracker + codebase, a reply from outside (reporter) |
| 01:34:10 | read every reference (chart, code, testing + people, agents, outside, waits, shapes, children) | `cat reference/*.md` | all branch files apply except children (no per-item work; read anyway to rule it out) |
| 01:35:40 | read the example (Talk, Notes, Programme, paths, fixtures) and examples/processes/Triage (the `ask` tool agents.md names) | `cat example/...` | shapes understood |
| 01:38:34 | designed the process (in head): one process `Triage` with composites Survey, Assess, Override, Apply; 9 agent states; fake `gh` + a fake codebase | - | plan: ~21 scripted paths + 1 real |
| 01:39:38 | step 1: wrote MAPPING.md (stages, moved/left out, ends/loops, two-sentence orders, outside, Cast, Goals) | Write MAPPING.md | done |
| 01:41:31 | step 2: chart via tools/chart.py; validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 and A3 (as step 2 asks) |
| 01:43:09 | step 3: mapping lint | `check.sh --mapping .` | every chart key present; only "no path file" lines (paths come in step 5) |
| 01:43:09 | FRICTION: step 3's "done when" asks `check.sh --mapping` to print `MAPPING.md: ok`, but MAPPING.md rows must name paths (testing/ends rows) whose files are only written in step 5, so step 3 cannot reach ok. Did instead: accepted "only missing path files" at step 3 and re-ran the lint after writing paths. | - | - |
| 01:44:53 | built fakes: fixtures/repos/shop (codebase, glossary, ADR, .out-of-scope), fixtures/docs (AGENT-BRIEF, OUT-OF-SCOPE fakes), fixtures/.server/gh.mjs + bin/gh, setup.sh; tried in a fresh copy | gh list/view/diff/edit/comment/close in .home/_try | fake refuses no -R, issue view of a PR errors, stale/drop switches work; tests fail on main (--discount, --rounding) and --rounding passes with PR #5's diff |
| 01:48:21 | step 4: wrote triggers/triage.ts, handlers/main/triage.ts, scripted/triage.ts (+ tracker.json), 9 prompts; validate #2 | `$FSM validate processes` → logs/02-validate.txt | valid, 1 warning A1 (Post writes posted.md but lacks Write) |
| 01:48:21 | added Write to Post's tools; validate #3 | `$FSM validate processes` → logs/03-validate.txt | valid: Triage |
| 01:51:16 | step 5: wrote 22 paths (tools/paths.py); check.sh #1 | `check.sh .` → logs/04-check.txt | 22/22 PASS, no AMBIGUOUS; one MAPPING.md line (row named a `files` check the path lacked) |
| 01:51:16 | fixed that MAPPING.md row (the path checks `vars` outOfScopeFile ""); sanity: a deliberately wrong copy of bug-agent (removed afterwards) | `check.sh . zz-neg` | FAIL as expected (the checks bite) |
| 01:51:37 | step 5b: real path real-bug-agent; scripted dry-run | `check.sh . scripted real-bug-agent` → logs/05-check-real-dryrun.txt | FAIL only on the fake-log checks (the stand-in does not touch the fake), as agents.md expects; the log format matches a by-hand call made while trying the fake |
| 01:53:47 | step 5b: real agent (claude) on real-bug-agent, detached, polled | `check.sh . claude real-bug-agent` → logs/06-check-real-claude.txt | PASS (readyForAgent) in ~2.5 min; not run by a real agent: Grill Query ReadItem |
| 01:54:38 | check.sh #2 (final scripted) after the MAPPING fix | `check.sh .` → logs/07-check.txt | 22/22 PASS, no MAPPING.md line, no AMBIGUOUS |
| 01:55:35 | step 6: wrote RESULT.md (summaries, counts, fakes, ambiguities, untested) | Write RESULT.md | done |

## FRICTION

- FRICTION: step 3's "done when" needs `check.sh --mapping` to print `MAPPING.md: ok`, but the mapping rows SKILL.md asks for (ends, loops, "a path each") name path files that only step 5 writes, so the lint cannot be ok at step 3. Did instead: accepted "only missing path files" at step 3; the lint is clean since step 5.
- FRICTION: shapes.md "Values named together (a label vocabulary): one parameter per value used, each with the source's default; a value the source says may be missing gets none" – here the whole mapping may be missing and has no defaults (the source gives none); seven parameters without defaults would make every path list seven labels and the "missing" decision per value. Did instead: one object parameter `labels` (canonical → label), the `Configured` decision checking all seven keys.
- FRICTION: chart.md says each result the caller acts on differently, "a closing reason" included, is its own end, and also "Several causes of one source end share it, status naming the cause". For wontfix (already implemented / rejected bug / rejected enhancement / override) it is unclear which applies. Did instead: `alreadyImplemented` and `rejected` ends; rejected bug vs enhancement differ in data only (`outOfScopeFile`), the override's wontfix shares `rejected`.
- FRICTION: outside.md says the stand-in writes what it changed "as a file describing it (posted.md)", but not that the file must then be a declared output of the agent state – which makes validate (A1) require `Write` and the real agent's prompt ask for the same file. Did instead: `posted.md` optional output of `Post`, the prompt asks the real agent to write it too.
- FRICTION: agents.md A2 ("declared outputs are the agent's") is silent on two agent states producing the same fact in different modes (Gather and ReadItem both read an item's roles). Did instead: distinct output names (`stateRoles` / `itemStateRoles`), both triggers normalising into `currentState`, `itemType`, `currentCategory`.
- FRICTION: people.md's "a report written after the decision" rule had to be applied to the source's own order (Verify after "Wait for direction"), where the source says "insufficient detail (a strong needs-info signal)" but not who acts on it. Did instead: the decision stands; the verdict feeds the brief/notes; listed in RESULT.md.
- FRICTION (minor): the skill does not say how to treat "unlabeled → ready-for-agent" inside a triage session, where the evaluation itself is the needs-triage step. Did instead: lenient in triage, strict in an override (RESULT.md).

## Totals

- validate attempts: 3 on their own (logs/01–03; 1 with errors P1/A3 as step 2 asks, 1 with a warning, 1 clean); validate also ran inside each check.sh
- check.sh attempts: 5 (logs/04 full 22/22, a throw-away negative check, logs/05 scripted dry-run of real-bug-agent, logs/06 claude real-bug-agent PASS, logs/07 full 22/22)
- wall time: 01:33:04 → 01:55:35 (22.5 minutes)
