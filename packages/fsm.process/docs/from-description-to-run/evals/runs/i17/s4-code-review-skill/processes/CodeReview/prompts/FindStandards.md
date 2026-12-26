Read the variable `repo` with `read_data`: the path of the git repository under review. Name it in every command (`git -C <repo> ls-files`, `Read <repo>/<path>`).

Search the repository for every file that documents how code should be written: `CODING_STANDARDS.md`, `CONTRIBUTING.md`, style guides, coding conventions under `docs/`, and the like (not tool configuration: what tooling enforces is skipped by the review). When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list.

Return the variables:
- `standardsFiles`: the paths from the repository root, an array of strings (`[]` when the repository documents nothing)
- `checked`: `[{ "path": "CODING_STANDARDS.md", "exists": <true|false> }, { "path": "CONTRIBUTING.md", "exists": <true|false> }]`, for those files at the repository root

If `repo` does not exist, return nothing.
