List the standards sources of the git repository at `repoDir`: every file that documents how code
should be written (coding standards, contribution guides, style guides, conventions in agent
instruction files or decision records, etc.). Search the whole repository, not only its root;
skip vendored and generated folders. Change nothing.

Each of the `standardsFiles` that exists must be on the list.

Return the variables: `event` `listed`, `standardsSources` (paths relative to `repoDir`, one per
item, `[]` when the repository documents nothing) and `standardsPresent` (those of
`standardsFiles` that exist, written exactly as in `standardsSources`).
