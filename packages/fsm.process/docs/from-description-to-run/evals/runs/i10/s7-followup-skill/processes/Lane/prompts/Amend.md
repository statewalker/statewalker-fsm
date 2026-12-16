Apply the verdict in `judgedVerdict` to the pull request in `hb`, on the branch `branch`: fix each finding, add its record row to the pull request's record and its `<!-- gate: ... -->` line, push, and wait for CI on the new head to be green (re-run only failed jobs on a flake).

Return the variable `amended`: `{ "headSha": "<new head, bare 40-character hex>", "ci": "green" | "red", "fixed": ["the record rows fixed"] }`. If the fixes cannot be pushed, write nothing.
