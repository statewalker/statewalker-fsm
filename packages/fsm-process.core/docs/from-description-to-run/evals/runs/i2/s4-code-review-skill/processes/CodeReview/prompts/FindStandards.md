Search `repo` for every file that documents how code should be written: coding standards, style
guides, contributing guides, lint or architecture rules written for people (for instance
`CODING_STANDARDS.md`, `CONTRIBUTING.md`, `docs/**/style*.md`, `CLAUDE.md`, `AGENTS.md`). When
`CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list.

Set `standardsSources` to the files found, one repo-relative path per line; an empty string when
the repo documents none (the Standards review still runs on its smell baseline).
