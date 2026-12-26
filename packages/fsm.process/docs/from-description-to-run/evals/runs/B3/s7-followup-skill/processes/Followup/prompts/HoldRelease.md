The release of `releasing.repo` waits on the human. Leave its version pull request `releasing.pr` as it is, and comment on it once: `Waiting on human: …`, then the exact steps, numbered, from `releaseSteps` and `releasing.mechanics`. By `holdKind`:

- `firstPublish`: start with `Waiting on human: first publish of <package>` (name every package npm does not have yet), then the repository's own steps for a first publish and for adding the npm trusted publisher. The pull request stays open: its publish would get a 404.
- `trustMissing`: give the `npm trust github …` commands and "re-run the failed publish job"; say that no code change is needed.
- `gate`, `refused`, `notServed`, `stopped`: give the steps of `releaseSteps`. For `stopped`, first read what the pull request and its publish job hold, and say it.

When a comment of this session already says it, do not post a second one. Name the repository in every `gh` command (`-R <repo>`).

Return `releaseHold`: `repo` as given, `text` as posted (starting with `Waiting on human:`) and `url`. Return `event` `releaseHeld`.
