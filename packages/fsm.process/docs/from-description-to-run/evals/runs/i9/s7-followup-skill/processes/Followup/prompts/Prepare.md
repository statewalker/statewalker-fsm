For each repository of `lanes`:

1. Clone it: the origin is `<workspace>/origins/<owner>__<repo>.git` (the local stand-in for attaching the repository
   with push access). Clone into `<workspace>/checkouts/<owner>__<repo>` (`git clone`), and check out `main`.
2. List its deferred bugs with `<workspace>/bin/tracker list <owner/repo> --label deferred`.
3. Note its release mechanics from its own `PUBLISHING.md` or `.github/workflows/ci.yml`: the version pull request,
   the publish job, and how a first publish works. Name the packages that have never been published
   (`<workspace>/bin/npm-view <package>` answers 404 for them).

Return the variable `repos`: a JSON array of
`{ "repo": "owner/repo", "checkout": "<absolute path>", "deferredBugs": ["owner/repo#n"], "release": "one paragraph", "newPackages": ["@scope/name"] }`.
Write `prepare.md` with the same, one section per repository.

When a repository cannot be cloned, write nothing and return nothing.
