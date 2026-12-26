Find out whether the issue tracker was provided to this review.

Read with `read_data` the variables `repository` (the git repository's folder) and `issueTracker` (the tracker doc's path, relative to the repository).

Check that one file: is it there, readable and non-empty? For example `wc -c < "<repository>/<issueTracker>"`. Do not search for another tracker doc and do not change anything in the repository.

Outputs:

- `trackerBytes`: the file's size in bytes; 0 when it is absent, unreadable or empty.
- `event`: `provided` when `trackerBytes` is above 0, else `setupNeeded`.

Done when `event` and `trackerBytes` say whether a readable, non-empty file is at that path.
