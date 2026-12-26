Read `analysisRequest`, `itemContent`, `codebaseFindings`, `repoPath` and `tracker` with `read_data`. The codebase is the folder `repoPath`; the item is on the tracker `tracker`. Change nothing in either.

Look into what `analysisRequest` asks; when it is empty, look deeper where the findings are thinnest. Return `codebaseFindings` whole: what it held before, with what you found added.

Return the variable `event`, one of:

- `failed`: the item or the codebase could not be read. Return `failure` too: what failed and what was already done.
- `analysed`: what the maintainer asked about was looked into, whatever was found.
