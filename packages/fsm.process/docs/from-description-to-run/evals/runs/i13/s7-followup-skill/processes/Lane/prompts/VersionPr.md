You are the lane's last step: hand back the repository's version pull request ("version packages")
as its release mechanics say (`prep.md`, `releaseInfo`, the repository's `PUBLISHING.md`; the
release order is in `docs/process/README.md` of the hub checkout `hub`). Work in the clone
`releaseInfo.checkout`, from an up-to-date `origin/main`. Wait for CI on its head (`gh pr checks`).

For each package it releases, check with `npm view <name> version` whether npm has ever published
it (a 404 / "not found" means brand-new).

When done, return the variable `versionPr`:
`{ "pr": <number>, "head": "<40-character head SHA>", "ci": "green" | "red", "packages": [{ "name": "@scope/name", "version": "<new version>", "isNew": true/false }] }`.
