# LOG: A3 / s5-report-generation

- 18:50:12 START. Read SKILL.md and source.md.
  - FRICTION: the brief says skill v20; SKILL.md's title says v22 (testing.md "v22", check.sh comments "v20/v21"). Followed the files as they are.
- 18:50 Read chart, tables, testing, people, agents, children, shapes (cancel by the requester), the example, Newsletter and NewsSection, authoring.md "Events tables", data-scopes.md, mapping.mjs. Skipped outside.md and waits.md: the source has no outside system and no wait.
- 18:51:31 Looked up the `roles` key in src/definitions/scopes.ts.
  - FRICTION: chart.md says `roles` lists a state's participants, and neither the example nor Newsletter shows it. src says: a list of strings.
- 18:51-18:53 Steps 1 to 3: wrote MAPPING.md, both charts, both manifests.
  - FRICTION: agents.md and tables.md make `event` the agent's claim; a reviewer's verdict of two values with a third event sent by the bound (`acceptedAsIs`) does not fit an `event` enum. Used `verdict` with its own enum and no `event` in `Review`.
  - FRICTION: children.md 5 gives a `missing` expression over the parent's whole list; on a visit that redoes some sections it would name the skipped ones too. Restricted it to `redo` when that is not empty.
- 18:53 validate --strict (logs/01-validate.txt): A3 and the E1 on `rounds` of the four agent states only, as step 2 expects.
- 18:53:43 check.sh --mapping (logs/02-check-mapping.txt): one line, `introduced` "joins two facts"; reworded.
- 18:54 Step 4: wrote four prompts, the stand-in rows, scripted/index.ts, copied lib/standins.ts, processes/cases.json.
  - FRICTION: a stand-in row cannot build a list as long as its input list (one section per question), so the outline has rows for two fixed questions and a generic row for one question.
- 18:54 validate --strict (logs/03-validate.txt): `valid: ReportSection, TechReport`.
- 18:54:26 check.sh (logs/04-check.txt): 9 of 9 paths PASS, smoke `approved`; four rule findings, proof 3/6 ends of the root.
  - FRICTION: the full check rewrote my scripted/standins.json files: it put rows keyed on `path` (gen-*) before mine. testing.md and agents.md do not say so ("Test settings stay out of agent inputs"). Left them: the next full check regenerates them.
  - FRICTION: testing.md says a case's agent outputs go in `"outputs"` (or `"vars"`); layer 2 takes both, the shared checker ignores `"outputs"` (CASE FAILS, verdict=absent). Moved them to `"vars"`.
  - FRICTION: layer 2 fills a list with strings (`["x"]`) even when its schema holds objects, which gives the GAP and SET FAILS on `Sections`. Contested in RESULT.md.
  - FRICTION: the generators cannot build an answer naming a section id, so no path takes `changesAsked`, the source's main loop. Took a path over (redo.json).
  - FRICTION: the shared generator takes about 75 s of a full check; testing.md gives no way to skip it, a run of named paths does.
- 18:56:51 Added schemas to Brief's list outputs and hand cases for Outline, ApproveOutline, Sections. check.sh --static (logs/05-check-static.txt): proof 3/3 and 6/6 ends, dataflow ok, 2 findings, both contested.
- 18:57:17 Wrote paths/redo.json, as-is.json (both from the generated main chain) and real-redo.json. check.sh scripted redo as-is real-redo (logs/06-check-dry-run.txt): 3 of 3 PASS.
- 18:57 check.sh, full (logs/07-check.txt): 11 of 12 PASS, smoke `approved`; gen-incomplete-1 NOT ENDED.
  - FRICTION: with the taken-over path as a sample, the generator now reaches `changesAsked`, but its stand-in rows depend on path and attempt only, so it cannot make a section pass first and fail when redone: the path can never pass. The skill says to delete it; every full check writes it again, and my permissions have no `rm`. Kept and contested; added redo-lost.json with a row chosen by input.
- 18:58:18-18:59:26 check.sh claude real-redo (logs/08-check-claude.txt), in the background: PASS, `approved`, 10 agent calls. Read its report: the outcomes are met; no reviewer asked for fixes.
  - FRICTION: agents.md prefers a real route through an agent loop "forced by real input"; a writer that covers its points cannot be made to fail by input alone, so the fix loop is shown by stand-ins only.
- 18:59-19:00:31 Added redo-lost.json and its stand-in row; check.sh, full (logs/09-check.txt): 12 of 13 PASS, gen-incomplete-1 as before.
  - Correction: the shared generator's own timing is about 17 s; the 75 s of the first full check was mostly before the generator had samples to work from (my inference).
- Wrote RESULT.md. No background command is left: both ended by themselves.

## Totals

- validate attempts: 2 direct (check.sh validates again on each run but --mapping)
- check.sh attempts: 9 (3 --mapping, 1 --static, 1 dry run, 3 full, 1 real); the last two, --mapping at 19:01 (logs/10-check-mapping.txt; run twice, the first not saved): `MAPPING.md: ok`
- wall time: 18:50:12 to 19:01:15, about 11 minutes
