Read the `tracker` folder's `README.md` (it stands for GitHub and npm) and, in the `docs` folder, `docs/process/README.md` (landing order and the release).

1. Clone the repository `repo` from the tracker into `<workspace>/<owner>-<repo>` (attach, clone and register it); return that absolute path as `checkout`.
2. List its deferred bugs (issues labelled `deferred`).
3. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works. Return `firstPublish: true` when a package of the repository was never published (its `repo.json` or `PUBLISHING.md` says so), else `false`.

Write `repo.md`:

```
## Deferred bugs
- <owner/repo#n>: <title>   (or "None.")

## Release
- Version pull request: …
- Publish job: …
- First publish: …
```

If the repository does not exist in the tracker, write nothing.
