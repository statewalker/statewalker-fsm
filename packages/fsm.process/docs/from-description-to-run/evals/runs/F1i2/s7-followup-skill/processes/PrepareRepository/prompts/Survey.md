Survey the repository `repository`, checked out at `checkout`. Change nothing in it.

1. List its deferred bugs from its issue tracker, as its `docs/agents/issue-tracker.md` describes:
   each as `owner/repo#n` with its title.
2. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request,
   the publish job, how a first publish works.

Return `event` `surveyed` with:

- `deferredBugs`: one line per deferred bug; an empty list when there is none;
- `releaseMechanics`: `versionPullRequest`, `publishJob` and `firstPublish`. For a repository that
  publishes nothing, say so in each field.
