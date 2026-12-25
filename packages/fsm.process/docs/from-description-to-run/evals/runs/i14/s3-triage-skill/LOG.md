# LOG eval i14 s3-triage-skill

- 07:59:52 START. Read SKILL.md + chart.md + source.md. `pnpm install` → done in 12.8s (2 WARN about missing dist bins in apps/fsm-process-vscode).
- 08:03:54 Read reference/patterns.md, code.md, testing.md, scripts/check.sh; read examples/processes/Triage (chart, triggers, handler, stand-in with `ask`) and skill example/ paths. Result: design planned (flat root chart, one composite for the attention queue avoided; 8 agent states).
- 08:03:54 FRICTION: SKILL.md says "Read nothing else" is not its concern, but the eval forbids reading other runs under evals/; the skill points to no worked conversion of a multi-mode skill source, so the router/mode design (Interpret agent → Mode decision) is my own reading of patterns.md "A router".
- 08:05:21 Wrote MAPPING.md (20 stage rows, moved sentences, required contents, done-when, ends, loops, people, Cast, resources, Goals). Result: ok.
- 08:07:11 Drew chart (generator in scratchpad, outputs process.json + process.fsm.json: 28 leaves, flat). `node packages/fsm.process/scripts/cli.mjs validate packages/fsm.process/docs/from-description-to-run/evals/runs/i14/s3-triage-skill/processes` → logs/01-validate.txt: only P1 (no trigger) and A3 (no prompt) errors. Step 2 done.
- 08:07:11 FRICTION: SKILL.md step 2 says "Done when validate reports only P1 errors", and step 4 says "validate does not check [prompts]"; the validator now also reports A3 "agent block but no prompt" at this stage. Treated A3 like P1 (expected before step 4).
- 08:08:55 Wrote fixtures: scripted/tracker.json (13 items, config, locked switch), fixtures/bin/tracker(+.cjs), fixtures/setup.sh (tracker from the JSON, git repo with branches pr/30, pr/31), fixtures/repo (shop code, GLOSSARY, ADRs, .out-of-scope/dark-mode.md), fixtures/docs/AGENT-BRIEF.md + OUT-OF-SCOPE.md fakes. Tried in a scratch copy: tracker list/view/comment(locked refused)/log OK; `npm test` failed (node --test test/ = MODULE_NOT_FOUND) → fixed script to test/*.test.js → pass on main and pr/30.
- 08:13:32 Wrote triggers/triage.ts (28 triggers), handlers/main/triage.ts (9 form handlers), prompts/*.md (8), scripted/triage.ts (8 stand-ins, JUDGE table keyed by item). validate → logs/02-validate.txt: valid with 2 warnings P11 (handler reads undeclared variable: Direction.recommendation, ConfirmPlan.wantBrief).
- 08:13:32 FRICTION: P11 (handler reads a variable its state does not declare) is not listed in chart.md's "Validator findings"; fixed by declaring the variables as inputs. validate → logs/03-validate.txt.
- 08:14:34 Wrote 19 path files (generator in scratchpad). Result: ok.
- 08:15:49 `CHECK_LIMIT=90 .claude/skills/fsm-process-from-description/scripts/check.sh <work>` → logs/04-check.txt: 19/19 PASS, no AMBIGUOUS (first run).
- 08:15:49 Sanity check that path checks bite: copy of the work folder in scratchpad with two wrong checks in enh-rejected → `check.sh` FAIL with both mismatches (not counted as a check run of the work folder).
- 08:16:05 Wrote paths/real-enh-implemented.json; `check.sh <work> scripted real-enh-implemented` → logs/05-check-real-scripted.txt: FAIL only on the fixtures/tracker checks (expected: stand-ins do not touch the fake). Tried the check strings against a hand-made tracker call in a fresh copy: all match.
- 08:16:13 START real agent: `check.sh <work> claude real-enh-implemented`
- 08:16:21 Step 3 (goals) re-read: root outcome in MAPPING.md aligned with the chart's (it had drifted while drawing); ends checked against every transition into "". Result: one edit to MAPPING.md.
- 08:20:38 Real run → logs/06-check-real-claude.txt: PASS (applied) in 52 s; agent states Interpret, Fetch, Assess, Draft×2, Post ran with claude; not run by a real agent: Grill ListQueue Verify. Draft was sent back once: my trigger required the comment to hold implementedAt verbatim ("src/export.js (toCsv)"); the agent wrote "`toCsv` in `src/export.js`", then copied the exact string on the redraft. Code error (check on free text): now checks only the path part.
- 08:21:33 validate → logs/07-validate.txt: valid. check.sh (all scripted) → logs/08-check.txt: 19/19 PASS, no AMBIGUOUS. Rerunning the real path (Draft's trigger changed).
- 08:22:59 Real rerun → logs/09-check-real-claude.txt: PASS (applied), Draft once. Read the agent's assessment.md, comment.md, posted.md, tracker log and repo status: they meet the outcomes. Wrote RESULT.md.
- 08:23:18 FRICTION: code.md's stand-in `Call` type has no `tools`, and its Stand-in section never says how a stand-in answers through the engine's `ask` tool; learned it from examples/processes/Triage/scripted/classify.ts (`call.tools.find(t => t.name === "ask").run(...)`, answered by `agent-ask-1`). Used that in the Grill stand-in.
- 08:23:18 FRICTION: for an agent check, code.md allows "send the work back (bounded loop) or send `failed`" without saying when to prefer which, while testing.md requires a bound path and a wrong-once path per loop (capped at three). With 8 agent states I chose `failed` at once for 6 checks (one shared `failed` path) and a bounded loop only for Draft (the disclaimer rule, where patterns.md asks for a loop). Recorded in RESULT.md.
- 08:23:18 FRICTION: the source's "Confirm what you're about to do (role changes, comment, close), then act" sits next to "trust them and apply the role directly"; patterns.md has no row for a confirmation that is not an approval of a choice. Read it as a confirmation form (ConfirmPlan) and recorded it.
- 08:23:18 FRICTION: check.sh writes its validate output to logs/check/validate.txt, overwritten each run, so per-run validate logs exist only as my own logs/<nn>-*.txt copies of the check.sh output.
- 08:23:18 Lesson (not friction, the skill was right): code.md says a check reads a form the prompt fixes, never free text; my Draft check required implementedAt verbatim in prose and sent the real agent back once (see 08:1x entry).
- 08:23:18 Commit + push (next entry in git history).

## Totals

- validate attempts: 4 direct (logs/01, 02, 03, 07), plus 5 inside check.sh.
- check.sh attempts: 5 (logs/04, 05, 06, 08, 09): 3 of the scripted kind (2 full, 1 real path scripted), 2 with the real agent; plus 1 on a scratch copy to see checks fail (not counted).
- result: 19/19 scripted paths PASS, real path PASS.
- wall time: 07:59:52 → 08:23:18 (~23 min).
