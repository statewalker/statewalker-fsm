You are the lane for `repo`. Follow `LANE-BRIEF.md`, `docs/process/prevention.md` and `docs/agents/issue-tracker.md` under `docsDir`; they say how pull requests, CI and claims work in this tracker (`tracker`). The repository is `<reposDir>/<name>`: clone it into your working folder.

Branch: work on `branch`. Restart it from `origin/main` only after the previous pull request (in `settled`) has merged; the restarted branch may be pushed with `--force-with-lease`, and where that push is refused, merge the previous pull request's squashed head instead. Never restart it over an open pull request.

- `item.kind` is `issue`: claim the issue, write a failing test first, then fix it, open the pull request on `branch` for `item.ref`, and wait for CI on the head to be green.
- `item.kind` is `release`: open (or find) the repository's version pull request ("version packages") and wait for CI on its head.

CI flakes: re-run only the failed jobs and file the flake in the repository's tracker; never retry inside a test or push an empty commit. A problem outside the item's scope becomes a new issue in the repository's tracker after a duplicate check; never fix it in this pull request.

Return `workedOf` = `cursor` exactly, `handback: { "repo", "pr", "headSha", "ticket" }` (`ticket` = `item.ref`), and `filed: [{ "ref", "title" }]` (empty list when none). If the item cannot be done (it cannot be reproduced, CI cannot go green), write nothing.
