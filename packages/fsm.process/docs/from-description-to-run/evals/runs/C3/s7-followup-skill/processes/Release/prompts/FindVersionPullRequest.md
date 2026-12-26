Your last step as the lane of `repository`: hand back its version pull request ("version packages"). `mechanics` says how it appears; `docs/process/README.md` in `rootRepo` sets the release. Look for it with `gh pr list -R <repository>`; an open pull request of an issue is not in its way. It may take a few minutes to appear after the last merge (`merged`).

Return `nothingToRelease` with `noRelease` when nothing merged, or no version pull request exists once the workflow that opens it has run.

Otherwise wait for CI on its head, at most `ciWaitMs` milliseconds, and return `handedBack` with:

- `pullRequest`, `head`, `ci` (`green`);
- `releases`: every package it releases with `name`, `version` and `brandNew`, true when `npm view <name> --registry <npmRegistry>` answers 404;
- `requires`: each version `name@version` of a package another repository of the project releases that this pull request depends on, read from its diff; `[]` when none.

CI flakes: re-run only the failed jobs (`gh run rerun <run> --failed -R <repository>`), and file the flake in the project's tracker after a duplicate check; never retry inside a test, never push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue.

Merge nothing. Fields that do not apply are `""`, `0`, `none` or `[]`.
