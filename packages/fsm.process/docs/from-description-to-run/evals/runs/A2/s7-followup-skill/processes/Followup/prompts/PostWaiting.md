Post `hold.text`, word for word, as a comment on the pull request `release.pullRequest` (`owner/repo#n`): write it to a file and
run `gh pr comment <n> -R <owner/repo> --body-file <file>`. When a comment with that text is already there, do not post it
again. Do not merge or close anything.

Return `posted`: `pullRequest` exactly as in `release`, and `commentUrl`.
