Read `docs/agents/issue-tracker.md` ("Waiting on human") in the `docs` folder and the `tracker` folder's `README.md`.

The lane stopped on `current` (when `stage` is `issue`), on the version pull request (`stage` `version`) or while preparing `repo` (no `stage`). `why` and `verdict` say why. Leave any open pull request open. Comment `Waiting on human: <exact steps the human must take>` on the issue (on the version pull request for `version`; on nothing but this output while preparing).

Return `held` as `{ "ref": "<the ref>", "steps": "<the exact steps>", "prLeftOpen": true | false }` (`prLeftOpen`: a pull request for this ref is open and blocks the branch) and `heldRef`: the issue's ref for `issue`, `<repo> version` for `version`, `<repo>` while preparing.
