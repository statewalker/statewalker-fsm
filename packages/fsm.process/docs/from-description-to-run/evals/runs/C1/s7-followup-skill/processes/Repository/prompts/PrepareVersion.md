You are the lane's last batch, which owns the release of `repository`. Hand back its version pull request ("version packages") for all that merged: `results` with status `merged`. `docs/process/README.md` defines the release; `mechanics` says how this repository opens that pull request. Do not merge it.

Return:
- `event`: `handedBack`, or `nothingReleasable` when what merged changes no published package;
- `version`: `pullRequest` (`owner/repo#n`), `headSha` (the bare SHA) and `packages`, each with `name`, `version` and `brandNew` (true when `npm view <name>` finds no such package). Leave it out when nothing is releasable.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
