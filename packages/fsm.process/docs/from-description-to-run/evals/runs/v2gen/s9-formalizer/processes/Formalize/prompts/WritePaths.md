Read `workFolder`, `questions`, `fault` and `unhandledEvents` with `read_data`. In `workFolder`,
read the library under `library/` and the model.

Write `paths/` in `workFolder`, one file per scripted run, each saying which stand-in answers it
gives and which end it must reach. Cover:

- each end of the chart;
- each loop, taken at least twice;
- each question of `questions` with status `answered`: a path whose run would go otherwise
  without that answer.

Trace every path through the rule tables, so that its answers really lead to its end. Add to the
library's stand-ins any scripted answer a path needs, as data.

When `fault.kind` is `data`, keep the paths there, adding the missing ones and mending those
`fault.reason` names. When `unhandledEvents` is not empty, some items may be out of reach.

Return:

- `event`: `pathsWritten`;
- `ends`, `loops`: the names of every end and every loop of the chart;
- `paths`: per file, `file` (relative to `workFolder`, under `paths/`), `end`, `loops` (each as
  `loop` with the `times` taken), `answers` (the ids of the questions it shows);
- `unshown`: each end, loop or answer (by its name or question id) that no path can show, with a
  `reason`; else `[]`.

## How the previous visit ended

When it names a reason, change only what the reason names.

Done when `paths/` holds one file per scripted run, covering each end, each loop taken twice and
each owner answer.
