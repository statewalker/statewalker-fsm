# Process

Landing order: the lowest layer of `docs/projects.md` merges its version pull request and releases first.
Release: the workflow opens the pull request "version packages"; merging it starts the job `publish` in `ci.yml`.
Register a repository by cloning it into the session's checkouts folder; nothing else is recorded.
