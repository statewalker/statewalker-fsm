Find the standards sources of the repository.

Read with `read_data`: `repository`.

Search the repository for every file that documents how code should be written (coding standards, contribution guides, style guides, conventions). When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list: look for both by name. Skip dependencies and generated folders. Only read: change nothing.

Output:

- `event`: `listed`.
- `standardsFiles`: the paths, relative to the repository, one per entry; `[]` when the repository documents nothing.

Done when `standardsFiles` lists every file of the repository that documents how code should be written.
