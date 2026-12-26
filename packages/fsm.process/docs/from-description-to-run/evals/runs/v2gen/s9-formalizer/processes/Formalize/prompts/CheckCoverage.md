Compare the paths in `<workFolder>/paths/` with `<workFolder>/model.json`, the charts in
`<workFolder>/library/` and the `questions` variable (read it and `workFolder` with `read_data`).
Change nothing.

`coverage` gets one `{ kind, item, paths }` entry for each of these, `paths` naming the path files
that show it (empty when none does):

- `end`: every end of the source; shown by a path that reaches it.
- `loop`: every loop of the source; shown by a path that takes it at least twice.
- `answer`: every question whose status is `answered`, `item` being its `id`; shown by a path
  where the answer changes what the process does.

Return `event`: `proofEnded` when every entry has a path, else `pathMissing`.

## How the previous visit ended

When this step was sent back, change only what the reason names.

Done when each end, loop and owner answer is listed with the paths that show it.
