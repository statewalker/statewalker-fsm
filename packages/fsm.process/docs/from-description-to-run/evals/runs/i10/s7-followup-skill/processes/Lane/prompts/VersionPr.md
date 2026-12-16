Every issue of this lane is done; `merged` lists those merged. Open the repository's version pull request ("version packages") the way `prepare.md` describes, and wait for its CI to be green (a background until-loop).

Return the variable `handback`: `{ "repo": "owner/repo", "pr": <number>, "headSha": "<bare 40-character hex>", "ticket": "release", "ci": "green" | "red" }`. If no version pull request can be opened, write nothing.
