Prepare the repository of each lane in `lanes`.

1. Clone it into a folder of its own under `checkouts` (`gh repo clone <owner/repo> <checkouts>/<repo>`); a clone already there is fetched instead. In a cloud session whose tools include `add_repo`, attach the repository with it first, `access: "push"`.
2. List its deferred bugs: the open issues its tracker marks as deferred.
3. Read its own `PUBLISHING.md`, else its `ci.yml`, for how it releases.

Fix nothing and push nothing.

Return `prepared`, one entry per repository: `repo` as in `lanes`; `checkout`, the clone's absolute path; `deferredBugs`, one line each (`owner/repo#n: title`), empty when there are none; `mechanics`, a few sentences: the version pull request (its title and branch), the publish job, how a first publish works. A repository with no release says so in `mechanics`. Return `event`: `prepared`.
