The release of `repo` is blocked on a human. Leave everything as it is: merge, re-run and change nothing, no code change is needed.

Comment on the version pull request `versionPull` (on the repository's issue tracker, in a new issue, when there is none). The comment starts with `Waiting on human:` and holds the exact numbered steps, by `releaseKind`:

- `brandNew`: starts `Waiting on human: first publish of <package>`, then the repository's own steps for a first publish from `releaseMechanics`: a human publishes the first version and adds the package's npm trusted publisher. Say that this pull request stays open until then, because its publish would answer 404.
- `notFound`: the `npm trust github …` command for each package without a trusted publisher, then `re-run the failed publish job`. Name every package in `heldPackages`: the dependents wait too.
- `ciNotGreen`, `gate`, `lowerBlocked`, `notMerged`, `publishFailed`, `notServed`: the job or check, the error in `releaseDetail`, and the step needed.
- empty: the release stopped without a reason; say what the version pull request and the publish job show, and the step needed.

When your comment is already there, do not post a second one: correct it.

Return `waitingComment`: the comment's text as posted.
