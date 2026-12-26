Wait until the releases of the lower-layer repositories have ended, so this repository is released against published lower packages.

Read with `read_data`: `lowerRepositories`, `lowerResultPaths` (each repository with the path in the run's shared data its lane publishes when it ends).

Look for each path with `read_data` (`shared`). A release counts as ended once that file exists, whether it was published, had nothing to release, or waits on the human. While a path is missing, sleep five minutes (a background bash `sleep`) and look again. Change nothing and release nothing. With no lower repository, finish at once.

Outputs:
- `endedRepositories` = every repository of `lowerRepositories` whose result file exists, written exactly as there, `[]` when the list is empty
- `event` = `lowerReleasesEnded`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when every lower layer's lane has published its result.
