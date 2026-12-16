Read `docs/process/README.md` (the release) in the `docs` folder and `repo.md`. Open the repository's version pull request ("version packages") as its release mechanics say: bump the versions the landed changes (`ledger`) call for, push, run CI on its head (`sh ci.sh`).

Return `handback` as `{ "repo": "owner/repo", "pr": <number>, "headSha": "<sha>", "ticket": "version packages", "ci": "green" | "red" }` and `versionPr`: its number.
