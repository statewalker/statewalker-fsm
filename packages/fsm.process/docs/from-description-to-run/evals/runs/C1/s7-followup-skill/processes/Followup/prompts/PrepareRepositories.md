Prepare every repository of `repositories`, in order.

1. When `inCloud` is true, attach it with `add_repo` and `access: "push"`. Then clone it and register it.
2. List its deferred bugs.
3. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, and how a first publish works.

Return `prepared`, one entry per repository: `id`, `attached` (false outside the cloud), `checkout` (the clone's absolute path), `registered`, `deferredBugs` (refs with titles, or an empty list), `versionPullRequest` (how it is opened and named), `publishJob` (its name and what it does) and `firstPublish` (the repository's own steps, whole). When the repository's documents do not say, write "not documented in <repository>".

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
