You are the lane; every issue of the lane has merged (`mergedList`). Open the repository's version pull
request ("version packages") as its own `PUBLISHING.md` says (clone `origin` into `scratch/<name>` of
your folder; `notes.release` holds what the coordinator noted), and wait for CI on its head
(`gh pr checks`). Do not merge it.

For each package it releases, check with `npm view <name> version` whether the package already exists on
npm (`firstPublish: true` when npm answers 404 for the package itself).

Return the variable `releasePr`: `{ "pr": <number>, "headSha": "<40-hex>", "ci": "green", "packages": [{ "name": "@acme/core", "version": "1.0.1", "firstPublish": false }] }`.
