Read `workFolder`, `questions`, `fault` and `unhandledEvents` with `read_data`. In `workFolder`,
read the library under `library/` and the model.

The engine's formats (chart, rule tables, prompts, stand-ins, path files, and the work-folder layout the check script reads: `processes/`, `paths/`) are documented in `skillDir` (read it with `read_data`): read its `SKILL.md`, the `reference/` files it names for this work, and `example/`, and follow them. The check script reads the library at `<workFolder>/processes`: make that a link to `library` (`ln -sfn library <workFolder>/processes`).

Write `paths/` in `workFolder`, one file per scripted run, each saying which stand-in answers it
gives and which end it must reach. Write only these paths (the check script's layers prove the routes, the bounds, the declines and the re-asks without a run):

- a plain happy path for each process;
- each loop a person drives, repeated once;
- each data-flow crossing `bash <checkScript> --paths-needed <workFolder>` lists as NEEDED, named in the path's `crossings`;
- each question of `questions` with status `answered` that no rule table already holds visibly.

Write a hand case in `<workFolder>/library/cases.json` for each rule `bash <checkScript> --cases <workFolder>` reports with no case (NO CASE).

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

Done when `paths/` holds the happy paths, the person loops' repeats and the NEEDED crossings, and `cases.json` a case for every rule the layers found no case for.
