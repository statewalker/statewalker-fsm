Prepare the one repository named by `repository`, so that its lane can be planned. Change nothing
in it: no branch, no commit, no issue.

Read `repository` and `inCloud` with `read_data`.

1. Get its checkout. When `inCloud` is true: attach the repository with `add_repo` and
   `access: "push"`, clone it, and register the clone. Otherwise use an existing checkout of it, or
   clone it; there is nothing to register.
2. List its deferred bugs, from its issue tracker on GitHub (`gh` CLI or the session's GitHub
   tools).
3. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request,
   the publish job, how a first publish works.

Return:

- `checkout`: the checkout's path.
- `registered`: true only when you attached the repository with push access and registered the
  clone in this cloud session; false outside the cloud.
- `deferredBugs`: one line per deferred bug (reference and title); `[]` when there is none.
- `releaseMechanics`: three parts, headed with the words "Version pull request", "Publish job" and
  "First publish". Where the repository has none, say "none" under that heading; do not invent one.
- `event`: `repositoryReady`.

When the previous visit was sent back (`## How the previous visit ended`), change only what the
reason names.

Done when the repository has a checkout, its list of deferred bugs and its release mechanics, and in
the cloud it is attached with push access, cloned and registered.
