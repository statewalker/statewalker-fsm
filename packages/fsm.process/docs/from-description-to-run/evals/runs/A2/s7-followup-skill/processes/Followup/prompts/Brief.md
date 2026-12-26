Read `LANE-BRIEF.md` in the `skillFolder` folder and write this run's lane brief from it to `lane-brief.md`: keep its
rules, and fill in what is known now. One brief serves every lane, so it names no single issue. It says:

- the session branch (the `branch` variable) is the only branch name a lane uses in its repository;
- a lane restarts that branch from `origin/main` only after its previous pull request has merged; it may then push
  with `--force-with-lease`; where that push is refused, it merges the previous pull request's squashed head instead;
- never restart the branch over an open pull request;
- after a CI flake, re-run only the failed jobs; never retry inside a test and never push an empty commit;
- a problem outside the issue's scope is reported, never fixed in the same pull request;
- lanes and reviewers run side by side: use port 0, and stop only processes you started, never by name.

Then return `notes`, one entry per issue of `lanes`: `ref`, `risk` (the risk its change carries: identity and
credentials, revocation, storage formats, published APIs, the release path, a production deploy, or, when none of
these, the behaviour most likely to break) and `note` (what else its lane must know; "first publish needed" when the
repository's package is not on npm yet; empty when nothing).
