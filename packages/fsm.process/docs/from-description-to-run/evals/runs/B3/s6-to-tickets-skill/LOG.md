# LOG

| time | action | command | result |
| --- | --- | --- | --- |
| 21:12:45 | started: read the source, the skill, its references, the authoring and data-scopes docs, the Proposal and Newsletter examples | cat | one process, no children |
| 21:17:05 | mapped the source, designed the chart | (MAPPING.md, process.fsm.json) | no question for the owner |

FRICTION: the repository holds an earlier eval run of this same source (evals/runs/B1/s6-to-tickets-skill). It was not opened, so this library is an independent reading.
| 21:17:07 | wrote manifest, chart; validate 1 | cli validate --strict | prompts and stand-ins missing (expected), 2 D2 |
| 21:18:54 | wrote prompts, fakes, stand-ins, trial paths; validate 2 | cli validate --strict | 2 D2 warnings (reference.md, codebase.md) |
| 21:19:13 | check 1 | check.sh --static --paths | E1: a newline escape in the quiz message |
| 21:19:25 | check 2 | check.sh --static --paths | 7 errors: ticket indexing not total, computed output path |
| 21:19:40 | next ticket carried in its own cell; validate 3 | cli validate --strict | valid |
| 21:22:29 | check 3 (paths took 152 s) | check.sh --static --paths | 5 errors: two cases with a wrong key, issueRequest not total |
| 21:22:40 | checks 4 and 5: issueRequest set by NextIssue | check.sh --static | 3 errors, then static: ok |
| 21:23:10 | trial paths in a copy; the fake tried by hand | check.sh <copy> | 4 PASS |
| 21:23:49 | wrote MAPPING.md; check 6 | check.sh --mapping, --static | both ok |
| 21:24:15 | trial paths again; real path dry run | check.sh <copy> scripted real-gift-card | 4 PASS; the dry run fails on the fake's log only (expected) |
| 21:26:59 | generated paths, in a copy with the trial paths | check.sh --static --paths <copy> | 8 generated, 8 PASS, 6 not generated |
| 21:27:38 | no-codebase path added; validate 4, final checks | check.sh <copy>, --mapping, --static | 5 PASS; ok; static: ok |

FRICTION: an optional file input of a leaf is not counted as a read by the scope analysis (an optional variable is), so D2 asked to move reference.md and codebase.md lower. Did: declared both as inputs of Breakdown, and Quiz reads codebase.md.
FRICTION: tables.md does not say how a write to a computed path meets a required output pattern; the static check calls it MISSING OUTPUT. Did: "required": false.
FRICTION: cases.json cases take start parameters under "vars", which testing.md does not say; "params" is ignored without a warning, and only the wrong result shows it.
FRICTION: the rule cases drop single fields of an object variable whatever its schema requires, so a rule must not read fields of one it did not test. Did: built the request in the decision that picks the ticket.
FRICTION: --paths needs about 150 s for this library. Did: ran it in the background in a copy.
FRICTION: a first generation run in the background was stopped and restarted, its copy being out of date.

Totals: 4 validate runs by hand; 7 static checks on the work folder and 1 completed on a copy, 2 mapping lints, 3 runs of the trial paths and 1 dry run; wall time 15 minutes (21:12:45 to 21:27:38).

## Turn 2 (review, round 1: 2 findings, both fixed)

| time | action | command | result |
| --- | --- | --- | --- |
| 21:32:09 | read the findings and the check summary; the chart was unchanged since turn 1 | cat, cmp | both findings hold |
| 21:32:33 | Draft's `feature` and `tickets` optional; CreateIssue's `parent` wording; a first draft without tickets tried in a copy | check.sh --static, --mapping, trial paths, proof | static: ok; ok; 5 PASS; the proof took `revise`, then `published` |
| 21:36:15 | parent and blockers read from the body only where the tracker has no such link; MAPPING, RESULT updated; generated paths in a copy | check.sh --static, --mapping, trial paths, --static --paths <copy> | static: ok; ok; 5 PASS; 8 generated, 8 PASS, the same 6 not generated |

FRICTION: tables.md asks for `has()` on optional outputs, but no check warns when a `rounds` rule guards an output still declared required: the guard can then never send the call back.

Totals of turn 2: 0 validate runs by hand; 2 static checks on the work folder and 1 on a copy, 2 mapping lints, 2 runs of the trial paths and 1 proof run; wall time 5 minutes.
