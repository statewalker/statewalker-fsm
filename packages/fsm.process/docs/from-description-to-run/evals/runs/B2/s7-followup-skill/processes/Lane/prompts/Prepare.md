Prepare `repo` for its lane:

1. In a cloud session (you have the tool `add_repo`), attach it with `add_repo` and `access: "push"`. Without that tool, go on with the
   clone. Clone it into
   `workspace` (keep a clone that is already there), and register the checkout as the hub's documents say.
2. List its deferred bugs.
3. Read how it releases in its own `PUBLISHING.md`, or `ci.yml` when there is none.

Return `checkout`: the clone's absolute path; `registered`: true once it is registered; `deferredBugs`: one line each (`[]`
when none); `publishing`: `{ versionPr, publishJob, firstPublish }`, one or two sentences each on how the version pull
request comes about, which job publishes, and how a first publish works. Where the files do not say, write "not documented". If the repository cannot be
reached, submit nothing and say why.
