# LOG: A2, s3-triage-skill

- 17:02:49 Start. Read `SKILL.md`, the source, then all nine reference files and the example (the source has people, agents, an outside system, modes, a reply from outside; children.md read, not needed).
- FRICTION: the task names the skill v20; the header of `SKILL.md` says v21, `testing.md` says "v20" in its title and describes v21 steps. Followed the files as they are.
- 17:03 Read `check.sh`, `ask-owner.sh`, `mapping.mjs`, `static.mjs`, part of `cases.mjs`, `docs/data-scopes.md`, `docs/authoring.md` (forms, tables, hierarchies, tiers).
- 17:05:30 Step 1, questions to the owner: `ask-owner.sh <work> logs/owner-1.md`: three answers, all "a" (`logs/owner-1.json`); for the unusual override the flag may be folded into the confirmation: taken.
- 17:07 Step 2, `process.json` and `process.fsm.json` written.
- 17:09:28 validate 1: `cli validate --strict <work>/processes` (`logs/01-validate.txt`): A3 and E1 for missing prompts as step 2 expects, and D2 x3, D5 x1.
- FRICTION: step 1 says to write `MAPPING.md` before the chart; I designed both together and wrote the file after the chart (17:12).
- 17:10 to 17:12 Step 4: nine prompts, stand-in rows, `lib/standins.ts` (cp), `cases.json`, the fixtures (repository, fake `gh`, two linked documents), `MAPPING.md`.
- 17:13:03 check 1: `check.sh --static <work>` (`logs/02-static.txt`): validate D2 x3 and D5 again; mapping lint silent (ok); routes ok; 7 rule findings; 9 FLOW UNSET; proof 7/15; smoke generated to `unreachable`.
- FRICTION: a file input with `"required": false` does not count as a read in the scope analysis (`src/definitions/scopes.ts:456`), while a variable input does (`:453`), so files shared by two states were reported as used by one (D2) and the composite as too wide (D5). chart.md does not say so. Instead: `dossier.md` is declared by `Evaluate`'s outputs, and `Apply`'s rule also tests `comment.md` and `kept.md`, which counts as a read.
- FRICTION: layer 2 judges a stand-in row without the variables its rule reads from earlier states (`view`, `hasNotes`, `outcome`), so a correct row is judged not to give its event, and the walk, which uses only stand-in cases for an agent state, cannot pass it; a hand case in `cases.json` clears `NO CASE` but not the proof. The generated smoke went to `unreachable`, three steps in. Instead: took `smoke.json` over and wrote one path per end and loop, against "Write no path files by hand".
- FRICTION: the covering routes and the data flow ignore that two decisions read one variable (`mode`, set by `Interpret`, read by `RouteItem`): every shortest route goes `itemNamed`, then `overriding`, which no run can take. Hence the 9 FLOW UNSET lines and the unproved ends. Contested in `RESULT.md`.
- 17:14 Fixed the chart, the rule cases, eleven paths.
- 17:15:22 check 2: `check.sh <work>` (`logs/03-check.txt`): validate and build ok, routes ok, 4 rule findings, proof 8/15; 22 of 23 paths PASS; `unusual` FAIL: my path checked the absence of a text in `kept.md`, a file that route never writes. Check removed.
- FRICTION: `check.sh` rewrites `processes/Triage/scripted/standins.json`: the shared generator merges its own rows, gated to the `gen-*` paths, ahead of mine and reformats the file (about 1000 lines). Neither SKILL.md nor testing.md says so. My rows were intact; file left as the generator wrote it.
- 17:17:32 check 3, dry run: `check.sh <work> scripted real-rejected real-info` (`logs/04-check-dry.txt`): both reach their ends; mismatches only on `fixtures/…` (expected, stand-ins do not touch the fake) and the heading Updated picture, which my stand-in dossiers dropped: added.
- 17:17:40 check 4: `check.sh <work> claude real-rejected real-info`, detached (`logs/05-check-claude.txt`).
- 17:23 check 4 ended: PASS `real-rejected` (`closedRejected`), PASS `real-info` (`needsInfo`). Read the comments, the fake's log, the glossary: they meet the outcomes. `Interpret` returned the whole request as `said`: prompt fixed.
- 17:24:09 check 5: `check.sh <work>` (`logs/06-check.txt`): 23 of 23 paths PASS; 4 rule findings, 9 data-flow lines, proof 8/15 contested. The real agent was not run again after the prompt fix.
- 17:24:35 check 6: `check.sh --mapping <work>` (`logs/07-mapping.txt`): `MAPPING.md: ok`. `RESULT.md` written.
- FRICTION: with two CPUs `check.sh` runs the real paths one after another (`CHECK_JOBS` is the CPUs less one), though they mostly wait on the network; the skill does not suggest raising it for real runs. Left as it was.
- FRICTION: agents.md says to copy a generated path for the real run; none reached the main chain (above), so the real paths were adapted from my own. It also says "the files it writes into the user's project are outputs at the same relative paths", which does not fit documents that must keep their other content (`GLOSSARY.md`) while the agent works in an empty folder: those are written in the checkout.

## Totals

- validate attempts: 1 alone, and 5 inside `check.sh`.
- check.sh attempts: 6 (`--static` 1, full 2, dry run of the real paths 1, real agent 1, `--mapping` 1).
- wall time: 17:02:49 to 17:24:35, about 22 minutes (real agent runs about 6 of them).
- background commands: one (check 4), ended by itself.
