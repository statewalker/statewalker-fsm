# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 20:04:19 | start; read skill, references, source, docs | cat | read; expectations.md beside the source left unread (looks like the eval key) |
| 20:10:24 | step 1: MAPPING.md written; no question to the owner (nothing left open changes a route without a reading in ordinary practice) | - | done |
| 20:16:50 | steps 2 to 4: charts, prompts, stand-ins written by .scratch/*.mjs | node .scratch/build.mjs … ; $FSM validate (by hand, 1) | table expressions type-check; 2 D1 fixed |
| 20:17 to 20:20 | step 5: static check, errors fixed one kind at a time | check.sh --static, 9 runs | 31 errors to 0; 3 warnings left, explained in RESULT.md |
| 20:20:36 | generated paths, to see them once | check.sh --static --paths | 6 pass, 14 not generated (a Lane is walked to its shortest end) |
| 20:21:18 | trial paths written, 2 of 6 failed on their own checks (wording, form key), fixed | check.sh <work> scripted … | 4 of 6, then 6 of 6 |
| 20:24:23 | fakes written, dry run by hand | .scratch/dry.sh | the fake CI passed a failing commit (NODE_TEST_CONTEXT set but empty): fixed, red then green |
| 20:24:54 | real-main with the stand-ins | check.sh <work> scripted real-main | fails only on what a real agent writes to the tracker, as expected |
| 20:25:33 | a held version gate added to releases-wait, all trial paths again | check.sh <work> scripted … | 6 of 6 |

FRICTION: tables.md lets a rule `set` variables, chart.md asks every write to be declared as an output, and A2 refuses it on an agent state. I declare those cells in the composite above and not on the agent leaf.
FRICTION: rules' cases take a required parameter or a field of a known record as absent (`params.x`, `vars.record.field`) and report GAP or SET FAILS for data no route gives. I read parameters as `vars.x`, and records whole (`[vars.record].map(r, …)`).
FRICTION: cells' schemas are not read by the rules' check, only those in inputs and outputs: the schemas are repeated on the writers' outputs.
FRICTION: a file a table composes and then parses has the sample "x" in the cases, which is no JSON: samples given under an unplayed key of standins.json.
FRICTION: the generator walks a spawned child to its shortest end, so an end that needs a child's long route is never generated: trial paths written.
FRICTION: a path's `forms` key for a child's form is `root.2/branch#1`; testing.md gives only the root's form.
FRICTION: the working directory was moved by the environment during the turn; every command uses absolute paths.

Totals: validate by hand 1; check.sh --static 15 (one with --paths); path runs 5; real agent 0 (the shell's trial). Wall time 22 minutes, ended 20:26:25.

## Turn 2: the review's two findings

| time | what | command | result |
| --- | --- | --- | --- |
| 20:44 | C6: three files optional, rules guarded; C4: composites Preparation, IssueLoop, VersionHandBack | .scratch/build.mjs, check.sh --static | ok, 1 new warning: D5 on VersionHandBack |
| 20:45:08 | CloseLane moved to the root of Lane; MAPPING.md updated | check.sh --static, --mapping | ok, the 3 explained warnings; MAPPING.md: ok |
| 20:45:56 | a forgotten brief added to no-ticket, 6 hand cases; trial paths, generated paths (in a copy), real-main with the stand-ins | check.sh … | 6 of 6; 6 generated pass; real-main fails only on the fake tracker's log, as expected |

FRICTION: agents.md says a state fails when a required output is unwritten, but tables.md's example (`proposal.md`) declares the file required and tests it in the rule: a forgotten file then never reaches the rule. I followed the review: `"required": false` and `in files`.
Totals over both turns: validate by hand 1; check.sh --static 19 (two with --paths); path runs 7; real agent 0. Turn 2: 3 minutes, ended 20:46:12.

## Turn 3: the second review's two findings

| time | what | command | result |
| --- | --- | --- | --- |
| 20:50:47 | openPr and branchFree in Lane; JudgeNote split from Checkpoint, WriteNote without a ticket; prompts, stand-ins, 9 hand cases | .scratch/*.mjs, check.sh --static | ok, the 3 explained warnings |
| 20:51:51 | MAPPING.md; trial paths (no-ticket-note new, acme/bare in releases-wait), generated paths in a copy, real-main with the stand-ins | check.sh --mapping, scripted …, --static --paths | MAPPING.md: ok; 7 of 7; 7 generated pass; real-main fails only on the fake tracker's log, as expected |

Totals over the three turns: validate by hand 1; check.sh --static 21 (three with --paths); path runs 9; real agent 0. Turn 3: 3 minutes, ended 20:52:10.
