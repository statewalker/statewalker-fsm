The release of `repo` needs a human. Write one comment on its version pull request `handback.pull` (`gh pr comment <pull> -R <repo> --body …`) with the exact steps, according to `cause`:

- `firstPublish`: for each package of `packages` with `isNew`, a line `Waiting on human: first publish of <package>`, then the repository's own steps for a first publish and for adding its npm trusted publisher (`mechanics`; `PUBLISHING.md` in `checkout`). The pull request stays open: merging it now would publish into a 404.
- `noTrustedPublisher`: start with `Waiting on human: `; give the `npm trust github …` command for each package npm refused, filled in for this repository as `PUBLISHING.md` shows it, then `re-run the failed publish job`. Say that no code change is needed.
- `mergeRefused`, `publishFailed`, `interrupted`: start with `Waiting on human: `; say what stopped the release (`detail`, or how the previous state ended) and the steps to finish it.

Do none of the steps yourself. Return `steps`, the comment's text as posted, and `event`: `commented`. When you were sent back, correct the comment you posted instead of adding one.
