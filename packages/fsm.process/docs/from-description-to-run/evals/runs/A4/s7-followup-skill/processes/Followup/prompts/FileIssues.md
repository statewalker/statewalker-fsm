Read `problems.json`: problems the lanes and the reviewers found outside their issues' scope, each `{ repository, title, detail }`. Each becomes an issue in its own repository's tracker.

For each one, in order:

1. Check for a duplicate: `gh issue list -R <owner/repo> --state open --json number,title,body`. An open issue describing the same problem holds it: file nothing. The same problem twice in the list is one issue.
2. Otherwise file it: `gh issue create -R <owner/repo> --title … --body …`, with the detail as given.

Return `filed`, one entry per problem in the order of `problems.json`: `title` the problem's title, `ref` the issue holding it as `owner/repo#n`, `isNew` `true` when you filed it and `false` when it was already open.
