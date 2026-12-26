# LOG

Rows were written together at the end of the turn; a time marked ~ is approximate.

| time | what | command | result |
| --- | --- | --- | --- |
| 16:00:19 | read the source, the skill and its references | `cat` | small source: four people's steps, one decision |
| ~16:01:40 | wrote the manifest and the chart | | 5 table leaves |
| 16:01:43 | validate 1 | `$FSM validate --strict processes` | valid, no warnings |
| ~16:02:05 | wrote MAPPING.md, cases.json, smoke-params.json | | |
| 16:02:10 | mapping lint 1, layers 1 | `check.sh --mapping`; `--routes --cases --paths-needed` | all ok; 4 NEEDED, expected |
| ~16:02:12 | scratch runs `loop`, `small` | `$FSM run PurchaseRequest` | both ended `failed`: a form default read an unset variable |
| ~16:02:50 | fixed the defaults; validate 2, layers 2, five scratch runs | as above | valid; ok; all five end as expected |
| ~16:03:10 | reworded the manager's message; validate 3, mapping lint 2, layers 3, five scratch runs, sequence | as above | valid; ok; ok; all five end as expected |
| 16:03:37 | wrote RESULT.md and LOG.md | | |

FRICTION: the skill (tables.md) shows `"defaults": { "item": "vars.item" }` for a form without saying that an unset variable fails the first visit. `validate`, `--routes` and `--cases` all pass that chart. Used `has(vars.item) ? dyn(vars.item) : dyn(null)`; the engine skips a null default.

FRICTION: the skill wants MAPPING.md first. The chart was written first here, because the source is short, and the mapping was checked against it.

FRICTION: with no path files nothing shows that a form opens, so the scratch runs were added to see it.

Totals: validate by hand 3; check runs 3 of the layers and 3 of the mapping lint (the last after RESULT.md); scratch runs 12 (2 failed, before the fix); wall time 16:00:19 to 16:03:37.
