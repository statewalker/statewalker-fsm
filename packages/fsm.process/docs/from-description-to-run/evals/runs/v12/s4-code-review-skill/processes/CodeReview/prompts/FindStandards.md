Find every file of the repository that documents how code should be written.

Read with `read_data` the variable `repository`. Only read it: change nothing.

Search the whole repository (`git -C <repository> ls-files` is a good start): coding standards, contributing guides, style guides, architecture or design conventions, agent instructions on writing code, and the like. Configuration that only drives a tool (formatter or linter settings) is not such a document. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, anywhere in the repository, it must be on the list.

Outputs:

- `standardsFiles`: the paths, relative to the repository; an empty list when the repository documents nothing.
- `namedStandards`: the paths of every `CODING_STANDARDS.md` and `CONTRIBUTING.md` that exists (empty when none), written exactly as in `standardsFiles`.
- `event`: `listed`.

## How the previous visit ended

When your last answer was sent back, change only what the reason names.

Done when `standardsFiles` lists every file that documents how code should be written.
