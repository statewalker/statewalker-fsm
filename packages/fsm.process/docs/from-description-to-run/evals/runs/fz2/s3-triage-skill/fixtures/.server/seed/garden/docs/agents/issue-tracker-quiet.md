# Issue tracker

- The issues are on GitHub, in `acme/garden-quiet`. Reach them with `gh`, naming the repository in every command: `gh issue view 42 -R acme/garden-quiet --comments`.
- External pull requests as a request surface: **yes**.
- External means opened by anyone but the collaborators `mira` and `tomas`.
- Issues and pull requests share one numbering. Resolve a bare `#42` with `gh pr view 42 -R acme/garden-quiet`; when that finds none, it is an issue: `gh issue view 42 -R acme/garden-quiet`.
- The head of pull request 42 can be fetched from `origin` as `refs/pull/42/head`.
