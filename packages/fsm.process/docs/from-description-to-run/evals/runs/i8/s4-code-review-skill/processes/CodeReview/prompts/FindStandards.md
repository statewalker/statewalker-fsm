Search the git repository at the absolute path in `repo` for every file that documents how code should be
written: coding standards, contribution guides, style guides, architecture or naming rules, in any folder
(a README inside a changed folder of `commits` counts when it states rules). Do not list configuration that
tooling enforces by itself (linter or formatter configs).

Set `standardsFiles` to those files, one repo-relative path per line. Set `conventionFiles` to which of
`CODING_STANDARDS.md` and `CONTRIBUTING.md` exist anywhere in the repository (one repo-relative path per line,
or an empty string when neither does): each of them must also be in `standardsFiles`. If `repo` does not
exist or is not a git repository, write no output at all.

When done: `standardsFiles` and `conventionFiles` are set.
