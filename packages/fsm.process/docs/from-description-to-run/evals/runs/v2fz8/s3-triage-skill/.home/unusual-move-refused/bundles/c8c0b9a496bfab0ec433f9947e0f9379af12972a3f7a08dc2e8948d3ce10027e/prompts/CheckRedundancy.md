Read `itemContent`, `codebaseFindings` and `repoPath` with `read_data`. The codebase is the folder `repoPath`; change nothing in it.

Search for code that already does what the request asks, by the domain concept and its synonyms, not only by the request's words. Finding one closes nothing here: it is recorded for the recommendation.

Return `redundancy`, with every place or term you searched.

Return the variable `event`, one of:

- `failed`: the search could not be done. Return `failure` too: what failed and what was already done.
- `checked`: the search is done, whether or not an implementation was found.
