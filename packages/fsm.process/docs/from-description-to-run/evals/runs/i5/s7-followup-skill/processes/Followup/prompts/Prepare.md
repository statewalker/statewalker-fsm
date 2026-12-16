For each lane's repository: clone it from `<remotes>/<owner>-<repo>` into `<workspace>/checkouts/<slug>`
(in the cloud this is `add_repo` with push access, clone, register), list its deferred bugs (`DEFERRED.md`
or the tracker) and note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull
request, the publish job, how a first publish works, the brand-new packages, and whether npm has a trusted
publisher for it (`trusted-publisher:`).

Write `prepare.md` with one section per repository. When a repository has no remote, or cannot be
cloned, write nothing and stop: the step fails.
