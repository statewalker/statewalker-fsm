Work from the request (the `request` variable: the plan, spec or conversation the user wants broken
into tickets).

When `reference` is given, fetch it and read its full body and comments:

- a path (`docs/specs/x.md`) is a file of the codebase at `repo`: read it with `Read`;
- an issue number (`#7`, `7`) or an issue URL is an issue on the tracker at `trackerPath`: run
  `"<trackerPath>/tracker" view <number>` with `Bash` (it prints the title, the body and every comment).

Write `context.md`: a `## Request` section with the request as given, and, when there is a
reference, a `## Reference` section with its full body and a `### Comments` section with every
comment. Do not summarise the reference away: the tickets are drafted from it.

Return the variable `referenceKind`: `none` (no reference), `spec` (a file) or `issue` (an issue).
When it is `issue`, return the variable `parentIssue`: the issue's number as bare digits (`7`).

When the reference cannot be found or read (no such file, no such issue, no tracker), write nothing
and return nothing.
