Read `itemContent` and `repoPath` with `read_data`.

Read every `<repoPath>/.out-of-scope/*.md` and note each entry that resembles the request, with how. A resemblance rejects nothing here. No such folder, or an empty one, means there are no entries.

Return `priorRejections`.

Return the variable `event`, one of:

- `failed`: entries exist but could not be read. Return `failure` too: what failed and what was already done.
- `checked`: the entries were read, or there are none.
