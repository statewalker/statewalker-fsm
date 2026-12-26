# LOG: A3, s1-purchase-request

Written in one go at the end from the session's record, not entry by entry. Times marked `~` fall between two `date` readings; the others were read.
`<work>` is this folder, `<skill>` the skill folder, `$FSM` is `node <repo>/packages/fsm.process/scripts/cli.mjs`.

| time | action | command | result |
| --- | --- | --- | --- |
| 18:26:12 | start; read SKILL.md and source.md | Read | five steps, two ends, one loop, no agents |
| ~18:26 | read chart.md, tables.md, testing.md, people.md, shapes.md, the example, check.sh, mapping.mjs | Read, cat, sed | people.md applies; shapes.md turned out not to |
| ~18:26 | looked up number types, form defaults, addressee roles | grep, sed in `docs/authoring.md`, `src/`, `examples/` | `number` is CEL `double`; roles are the host's to grant |
| 18:26:47 | made the work folder | mkdir -p | done |
| ~18:27 | wrote MAPPING.md, process.json, process.fsm.json, cases.json, .gitignore | Write | flat chart, 5 leaves |
| 18:27:51 | validate 1 | `$FSM validate --strict <work>/processes` | `valid: PurchaseRequest` (logs/01-validate.txt) |
| ~18:27 | check 1 | `<skill>/scripts/check.sh --mapping <work>` | `MAPPING.md: ok` (logs/02-check-mapping.txt) |
| ~18:28 | check 2 (validate 2 inside) | `<skill>/scripts/check.sh <work>` | all layers ok, 12 of 12 paths PASS (logs/03-check.txt) |
| 18:28:44 | read smoke.txt, gen-ordered-4.txt, proof.md, sequence.md | cat | one untrue wording: "has edited it since" also shows when nothing changed |
| ~18:28 | fixed it: "has submitted it again since" | Edit process.fsm.json | done |
| ~18:29 | check 3 (validate 3 inside) | `<skill>/scripts/check.sh <work>` | all layers ok, 12 of 12 paths PASS (logs/04-check.txt) |
| 18:29:47 | compared each path's route and end variables with the source | grep `route:`, `vars:` in logs/check | all as mapped |
| 18:29:56 | checked how the generated paths are marked | cat, ls, grep | see FRICTION 2 |
| 18:30:17 | wrote RESULT.md, then this log | Write | done |

## Friction

1. FRICTION: the skill and the engine's docs contradict each other on a send-back's reason. `chart.md` ("Loops") says a form reopened by a send-back does **not** show the reason, so a variable must be `set`; `docs/authoring.md` ("Forms and actions") says each form's message on a revisit, "a send-back" included, gets the reason appended. Following both could show the question twice. Did: followed the skill (`set` `question`, no `reason`); smoke.txt shows the question once. Which text is right was not tested.
2. FRICTION: `testing.md` says the `gen-*.json` paths hold `"generated": true` and are taken over by deleting it. The files written have no such key, and both full checks wrote all of them. So check.sh's cleanup (which greps for the key) skips them: a `gen-` path no longer needed would stay, and one taken over under its own name looks liable to be overwritten (read from the script, not tried). Did: left them all as generated.
3. FRICTION: a finding nobody can fix. The engine adds `reask` to every form leaf, and the checker reports `FinanceReview:reask` as `not generated` and `unproved` although approve, reject and decline cover every answer. Step 5 then asks for it to be fixed or contested. Did: contested it in RESULT.md.
4. FRICTION: version mismatch. The task names skill v20; SKILL.md and testing.md are headed v22, and the example's smoke.json says v20. Did: followed the files as they are.
5. FRICTION: `tables.md` explains only `integer` (CEL `int`); it is silent on `number`, the natural type of a price, and on comparing one with a parameter. Did: read `src/definitions/event-tables.ts` and typed both amount and threshold `number`.
6. FRICTION: silent on a process with no agent states: whether `lib/standins.ts` and `scripted/` are still wanted (step 4). Did: left them out; validate and build accept it.
7. FRICTION: the full check runs each generated path twice (in the shared generator, then in the main run), so it is the slowest step here.

## Totals

- validate attempts: 3 (1 direct, 2 inside the full checks)
- check.sh attempts: 3 (1 `--mapping`, 2 full)
- wall time: 18:26:12 to about 18:31, about 5 minutes
- background commands started: none
