Read the variables `repository` and `trackerDoc` with `read_data`.

Check whether a file exists at `trackerDoc` inside `repository`, for example with
`test -f "<repository>/<trackerDoc>"`. Look only at that path: do not search for another tracker
doc, and do not create or change anything.

Return `event`:

- `trackerFound` when the file exists;
- `trackerMissing` when it does not.

Done when `event` says whether the file at `trackerDoc` exists.
