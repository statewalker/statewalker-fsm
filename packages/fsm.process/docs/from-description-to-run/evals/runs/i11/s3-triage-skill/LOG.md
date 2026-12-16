# LOG: eval i11 s3-triage-skill

Start: 12:08:23

| time | action | command | result |
| --- | --- | --- | --- |
| 12:08:23 | pnpm install; read SKILL.md and source | `pnpm install` | done in 5.5s (bin warnings for unbuilt apps) |
| 12:08:44 | read reference/chart.md, patterns.md, code.md, testing.md, check.sh; created work folder + .gitignore | `cat …` | ok |
| 12:12:06 | read examples Triage, Summarize, skill example paths | `cat` | ok |
| 12:13:01 | step 1: wrote MAPPING.md (50 rows, ends, loops, people, goals) | `Write MAPPING.md` | done |

FRICTION: source says both "trust them and apply the role directly" (quick override) and "the maintainer can override at any time; flag transitions that look unusual". The skill gives no rule for which wins. I applied the unusual-move check to overrides too (shared CheckMove at the root).
FRICTION: patterns.md "confirm when unusual" says the approval's reject "sends the work back with the reason"; for an override there is nothing to send back to (no draft, no recommendation), and the shared state cannot target an inner state of Investigate. I routed reject to `cancelled`.
FRICTION: skill step 1 asks for "every person the source names"; the reporter replies outside the run. patterns.md "a reply from someone outside the run" fits; I chose the end (`posted` with needs-info) rather than an asks+timer, since the source says the reply starts a new triage.

| 12:15:03 | step 2: chart written (generator in scratchpad), validate #1 | `node cli.mjs validate processes > logs/01-validate.txt` | only P1 errors (22 leaves without trigger): step 2 done |
| 12:15:03 | step 3: Goals section already in MAPPING.md; every fact has a child | `-` | done |
| 12:16:42 | wrote fixtures (tracker.mjs CLI, repo, docs, setup.sh) + scripted/tracker.json; tried setup.sh in a fresh copy in scratchpad | `WORK=… sh setup.sh; node test/run.mjs; tracker.mjs show/list/comment` | tests pass on main and pr-47; bug reproduces (2026-03-04); locked #51 refuses comment |
| 12:18:53 | step 4: wrote triggers, handlers, stand-ins, 8 prompts; validate #2 | `validate > logs/02-validate.txt` | crash: Cannot read properties of null (reading 'name') |

FRICTION: `validate` crashed with "Cannot read properties of null (reading 'name')" and no file or state named, when an `inputs.variables` entry was `null` (my generator's typo). Found it by bisecting and by patching a scratch copy of the CLI bundle to print the stack (validateLibrary, P9 check). A schema error naming the state would have saved ~10 minutes.
| 12:20:19 | bisected validate crash (scratch copies; debug copy of CLI bundle printing the stack) | `node bin-debug.mjs validate` | null input variable from a generator typo P.numberKind; fixed |
| 12:20:19 | validate #3 | `validate > logs/03-validate.txt` | valid: Triage  |
| 12:22:28 | step 5: 19 path files (generator in scratchpad); check.sh #1 | `CHECK_LIMIT=90 check.sh <work> > logs/04-check.txt` | 19/19 PASS, no AMBIGUOUS |
| 12:22:46 | negative test: added a wrong heading and wrong vars to agent-ready, ran it, restored | `check.sh <work> agent-ready` | FAIL as expected (checks bite); restored path file |
| 12:23:03 | step 5b: wrote paths/real-agent-ready.json; started real run in background | `CHECK_LIMIT=1800 check.sh <work> claude real-agent-ready > logs/05-real.txt` | started |

FRICTION: testing.md never says how a path answers a question an agent asks through the engine's `ask` tool. I found the request id (`agent-ask-1`) only in `examples/processes/Triage/examples/answers.json`; it worked as `{ "request": "agent-ask-1", … }` for an agent state inside a composite (the run log shows `root/Grill/agent-ask-1`).
FRICTION: SKILL.md step 5 wants a wrong-once path per agent check loop and "a check that fails at once … needs one path that fails", while testing.md says "for failed …, one path per place they lead to (not per state that can fail)". With 8 agent states I gave send-back loops only to Interpret and Draft (wrong-once + bound paths each); Show, Gather, Verify, Lookup, Grill and Post fail at once to the root's `failed`, tested by two paths (gather-failed: item missing; post-refused: tracker refuses a comment). The other fail-at-once checks are listed untested in RESULT.md.
FRICTION: patterns.md "A notice that a later step needs" fits the label mapping, but the skill does not say where the mapping lives (a parameter, or the tracker config). I made it a start parameter `labels` (an object) with an AskLabels form when missing; parsing "role=label" lines because a schema allows no object field.
| 12:27:20 | step 5b: real run done | `check.sh <work> claude real-agent-ready (logs/05-real.txt)` | PASS (posted); real agents ran Interpret, Gather, Verify, Draft, Post; not real: Grill Lookup Show |
| 12:27:30 | read real agents' files (recommendation.md, verify.md, comment.md, posted.md, tracker log.jsonl, repo git status) | `cat …` | all meet the outcomes; repo clean on main; Gather also reproduced the bug before Verify |
| 12:28:13 | step 6: wrote RESULT.md | `Write RESULT.md` | done |

## Totals

- validate attempts: 3 (logs/01–03; plus 11 validate runs on scratch copies to bisect the crash in attempt 2)
- check.sh runs: 1 full scripted (19/19 PASS, logs/04-check.txt) + 1 single-path test of the checks (FAIL as intended) + 1 real-agent run (PASS, logs/05-real.txt) = 3
- wall time: 12:08:23 → 12:28:13 (19 minutes)
