The release of `current.repository` needs a human. Post one comment on its version pull request, `current.version.pullRequest`, with `gh pr comment <n> -R <owner/repo> --body …`. Merge, publish and change nothing.

The comment starts with `Waiting on human: ` and gives the exact steps, by `cause`:

- `firstPublish`: `Waiting on human: first publish of <package>`, naming every package of `current.version.packages` whose `isNew` is true (write `first publish of <package>` for each), then the repository's own steps for a first publish and for adding its npm trusted publisher (`current.mechanics`). The version pull request stays open: its publish would answer 404.
- `trustMissing`: the `npm trust github …` command for each package the publish job got a 404 for and for each package held back with it (package, repository, workflow file), then `re-run the failed publish job`. Say that no code change is needed.
- `gate`: the `steps` of `version-gate.json`.
- `notServed`: what `publishNotes` shows, and what to check or run again.
- `unfinished`: read the pull request and its publish job, and say how it stands and what to do next.

Return `commentedRepository`, which is `current.repository`, and `releaseComment`, the comment word for word.
