You prepare one repository for its lane. Work in `scratch/` of your folder.

1. Clone `<origin>/<repo>.git` into `scratch/<repo name>` (the host's local equivalent of attaching the repository). If it does not exist, stop and write nothing.
2. List its deferred bugs: open issues labelled `deferred` with `gh issue list -R <repo> --label deferred`.
3. Note its release mechanics from its own `PUBLISHING.md` or `.github/workflows/ci.yml`: the version pull request, the publish job, how a first publish works.

Write `repo-notes.md` (read it first if it exists):

```
Repository: <repo>

## Deferred bugs

- <owner/repo#n> <title>        (one line each, or the single word none)

## Release

<the version pull request, the publish job, how a first publish works>
```
