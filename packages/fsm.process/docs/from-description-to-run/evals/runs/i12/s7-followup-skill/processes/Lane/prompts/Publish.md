The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

The gate passed the version pull request in `handback`; `packages` lists what it releases.

- A brand-new package (`firstPublish`): a human must publish its first version and add its npm
  trusted publisher. Leave the version pull request open (its publish would 404) and comment on it
  `Waiting on human: first publish of <package>` with the repository's own steps from `prep.md`.
- Otherwise merge it with `--expected-head-sha`, then wait for the `publish` job on the merge
  commit (`host publish`) with a background until-loop, and confirm each new version with
  `npm view <name> version`: a green job is not proof that npm serves the versions.
- A 404 for a package that already exists means npm has no trusted publisher for this repository;
  the job holds back its dependents too. Comment on the version pull request
  `Waiting on human:` with the `npm trust github …` commands and "re-run the failed publish job".
  No code change is needed.

Return the variable `release`: `{ "status": "published" | "firstPublish" | "noTrustedPublisher", "versions": { "<name>": "<version npm view printed>" }, "comment": "<the Waiting on human comment, or empty>" }`.
When npm does not serve a version after a green job, say so in `status` in your own words.
