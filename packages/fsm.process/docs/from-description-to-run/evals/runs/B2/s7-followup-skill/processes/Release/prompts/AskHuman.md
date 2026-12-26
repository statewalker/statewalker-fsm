The release of `repo` waits on a human. `cause` and `why` say on what. Comment on the version pull request `pr` (leave
it open when it is not merged):

```text
Waiting on human: <what waits, in one sentence>
1. <the first exact step the human must take>
2. <…>
```

- `firstPublish`: the first line is `Waiting on human: first publish of <package>` (name each brand-new package of
  `packages` so: "first publish of a, first publish of b"). The steps are the repository's own (`PUBLISHING.md` in `checkout`): a human publishes the first
  version and adds the package's npm trusted publisher.
- `trustMissing`: the steps are the `npm trust github …` command of each package in `missing`, then "re-run the failed publish job". Say
  that no code change is needed.
- any other cause: the steps that settle `why`.

Return `askComment` (the comment as posted) and `askUrl` (its URL).
