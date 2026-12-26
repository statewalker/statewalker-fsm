Read the file at `trackerConfig`: it says how to query the tracker and whether external pull requests
are a request surface. List the open items of `repo` (`gh … -R <repo>`) that carry the tracker's
label for the state role in `target` (`labels` gives it); include PRs only when they are a request
surface. Only read, change nothing.

Return `buckets` with exactly one bucket, `{ "name", "items" }`, its name the value of `target`, its
items possibly none. Each item is `{ "number", "kind", "opened", "summary" }`: `kind` is `issue` or
`pr`, `opened` the day it was opened as `YYYY-MM-DD`, `summary` one line saying what it is about.

Return `prsInScope`, true when the config makes external PRs a request surface, and `event`,
`roleListed`.
