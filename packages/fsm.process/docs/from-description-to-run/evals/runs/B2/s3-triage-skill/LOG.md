# Log

| time | what | command | result |
| --- | --- | --- | --- |
| 17:10:16 | read the source, the skill, its references, data-scopes and authoring | cat | one process `Triage`, all tables |
| 17:16:50 | settled the design: 27 leaves, two composites (`Listing`, `Grilling`), 10 domain ends; no question to the owner | - | writing the chart from a generator script in .scratch/build |
| 17:20:07 | chart, prompts, stand-ins, fakes, MAPPING.md written; first static check | validate --strict (2 runs by hand), check.sh --mapping, check.sh --static | validate: P6/A3 (no prompts yet), D5 on `Grilling` (ungrouped), A2 (variables undeclared); static: 10 errors, all from the object parameter `labels` |
| 17:21:13 | canonical roles instead of label strings in the checks; ReadItem and Grill outputs renamed so later states read what their rule set; hand cases | check.sh --static (3 runs) | static: ok, warnings 39, then 22, then 13 |
| 17:23:24 | generated paths tried in a copy | check.sh --static --paths (stopped after 3 min) | every generated path refused: the generator leaves out the required start parameters unless a hand path gives them |
| 17:24:26 | 16 trial paths in .scratch/paths, run in a copy | check.sh <copy> <names>, CHECK_LAYERS=0 | 15 PASS; unusual-reconsidered FAIL: the refusal's reason was not shown on the first visit of DecideOutcome; the form now shows state.reason |
| 17:26:02 | RESULT.md written; generator run in a copy with the trial paths | check.sh --static --paths <copy> | 11 generated, 11 PASS, 60 not generated (an infeasible shortest route) |
| 17:26:53 | 4 trial paths added for the person loops not generated | check.sh <copy> <names> | 20 of 20 PASS |
| 17:28:50 | tried a label mapping lacking one role | check.sh <copy> unconfigured-partial | NOT ENDED: the engine refused the start (`labels.wontfix is required`); the nested `required` removed from process.json, now ends `unconfigured` |
| 17:30:50 | last checks: static, 21 trial paths, generator | check.sh --static; check.sh <copy> <names>; --static --paths <copy> | static: ok, 13 warnings (explained in RESULT.md); 21 of 21 PASS; 11 of 11 generated PASS |
| 17:31:06 | RESULT.md and LOG.md finished; mapping lint | check.sh --mapping | MAPPING.md: ok |
| 17:34:05 | second turn: the reviewer's finding on `DecideOutcome` agreed with; `note` and `wontfixWhy` kept while the state stays; 4 trial paths added | check.sh --static; check.sh <copy> <names> | static: ok, 10 warnings; 25 of 25 PASS |

FRICTION: `check.sh --static --paths` drops the required start parameters from the paths it writes, so the engine refuses all of them; it does not read `fixtures/smoke-params.json`. A hand path with `params` is needed first: the trial paths give them.

FRICTION: the generator tries one shortest route to an end, over the chart alone. Where two events lead into the same state (`triageOne` and `move` into `ReadItem`) and a later decision separates them, it takes the first and gives up on six ends. Covered by trial paths; the chart was left as it is.

FRICTION: testing.md shows no hand case for an agent state in `cases.json`: the agent's outputs go among `vars`, an `outputs` key is ignored without a word.

FRICTION: an object parameter with nested `required` is what the static check can fill, but the engine then refuses a partial value at start, before the chart's own "unconfigured" decision. Kept free, with the full value in `cases.json`'s `_params`.

FRICTION: on the first visit of a form state entered with a reason, the form does not show it (the engine appends only a revisit's); the message has to name `state.reason`. Found by a trial path.

FRICTION: tables.md's example lists only the agent's own outputs; that a variable a rule `set`s must stay undeclared on an agent state (A2) but be declared on a form state is only in agents.md.

Totals over both turns: validate by hand 2; check runs 11 static on this folder, 7 of trial paths and 5 of the generator (one stopped) in copies; wall time 17:10:16 to 17:31:07 and 17:34:05 to 17:36:29.
