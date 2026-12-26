Compare the paths in `<workFolder>/paths/` with `<workFolder>/model.json`, the charts in
`<workFolder>/library/` and the `questions` variable (read it and `workFolder` with `read_data`).
Change nothing.

`coverage` gets one `{ kind, item, paths }` entry for each of these, `paths` naming the path files
that show it (empty when none does):

- `happy`: each process of the library; shown by a plain path to its main end.
- `loop`: each loop a person drives (a send-back, a re-ask); shown by a path that repeats it.
- `crossing`: each data-flow crossing `bash <checkScript> --paths-needed <workFolder>` lists as NEEDED; shown by a path naming it in `crossings`.
- `answer`: every question whose status is `answered`, `item` being its `id`; shown by a path, a hand case of `processes/cases.json` (named `cases.json#<index>`) or the rule table that holds it.

Every other end, bound, decline and re-ask is proved by the layers without a run: list no entry for it.

Return `event`: `proofEnded` when every entry has a path, else `pathMissing`.

## How the previous visit ended

When this step was sent back, change only what the reason names.

Done when each end, loop and owner answer is listed with the paths that show it.
