Search the git repository at `repo` for every file that documents how code should be written: coding
standards, contribution guides, style guides, conventions for contributors or agents. Only read it.

List the files with `git -C <repo> ls-files`, and open a candidate before you list it. A file that only
configures a tool (a linter, a formatter) documents nothing for a reader: leave it out.

Return the variables:

- `mustList`: the path of every `CODING_STANDARDS.md` and `CONTRIBUTING.md` in the repository; an empty list
  when there is none.
- `standards`: one entry per file found, `path` (relative to the repository's root, as `git ls-files` prints
  it) and `about` (what it covers, in a few words). Every path of `mustList` is in it. An empty list when the
  repository documents nothing.
- `event`: `standardsListed`.
