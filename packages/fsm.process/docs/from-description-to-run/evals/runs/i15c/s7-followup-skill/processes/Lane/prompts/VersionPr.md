Read the variables `repo`, `origin`, `release`, `docsDir` and `rows` with `read_data`; `release` holds the repository's release mechanics (how the version pull request is opened, the publish job, its packages). Read `docsDir/LANE-BRIEF.md` ("The release").

Every issue of the lane is merged (`rows`). Find the repository's version pull request, titled "version packages" (`gh pr list --repo <repo> --json number,title,headRefOid`). Wait for CI on its head to go green (`gh pr checks <n> --repo <repo>`); on a flake, re-run only the failed jobs and file the flake as a new issue.

Return the variable `handback`: `{ "repo": "<repo>", "pr": <number>, "headSha": "<its 40-character head SHA>", "issue": "", "title": "version packages", "ci": "green" }`.

If there is no version pull request, or CI on its head will not go green, return no `handback`.
