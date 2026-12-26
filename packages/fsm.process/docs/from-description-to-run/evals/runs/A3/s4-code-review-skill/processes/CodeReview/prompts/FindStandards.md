Find every file that documents how code should be written in the git repository named by the variable
`repo`. Only read the repository.

Search all its tracked files (`git -C "<repo>" ls-files`), at any depth, and open the candidates to
see whether they state rules for writing code. A document about something else (how to use the issue
tracker, a product spec) does not count.

Return with `submit_outputs`:

- `event`: `standardsListed`
- `wellKnown`: every file named `CODING_STANDARDS.md` or `CONTRIBUTING.md` that exists; an empty list
  when there is none
- `standards`: every file documenting how code should be written, all of `wellKnown` included; an
  empty list when the repository documents nothing, which is a normal answer

Paths are inside the repository (`docs/style.md`), written the same way in both lists. When the
previous visit was sent back, change only what its reason names.
