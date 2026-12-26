Read the variables `repo`, `branch`, `mechanics`, `merged`, `gateVerdict`, `reviewedSha` and `docs` with `read_data`. `mechanics.release` says how this repository opens its version pull request.

Find the repository's open version pull request ("version packages", `gh pr list -R <repo> --state open --json number,title,headRefName,headRefOid`); when `mechanics.release.versionPr` says the lane opens it, open it as it says. When `gateVerdict.decision` is `reverify`, fix its critical findings on that pull request's branch (a clone in `scratch/`) and push. Wait until CI on its head is green (`gh pr checks <pr> -R <repo>`). Do not merge it.

Return the variable `versionPr`: `{ "pr": <number>, "title": "<its title>", "headSha": "<bare 40-character hex SHA of its head>", "ci": "green | pending | red", "packages": [{ "name": "...", "version": "<the version it releases>" }] }`. If there is no version pull request, return nothing.
