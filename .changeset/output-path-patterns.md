---
"@statewalker/fsm.process": minor
---

An output file entry's `path` may be a glob, such as `{ "path": "issues/*.md" }` or `docs/adr/**` (statewalker/statewalker-fsm#428).
- **Syntax.** `*` matches within one folder and `?` matches one character. `**`, as a whole segment, matches any folders below. Every other character is literal. One module, `definitions/path-patterns.ts`, owns the syntax and the matching.
- **Agent states** keep every file they write that matches, and each one is recorded as its own history `write`. A required pattern needs at least one matching file after the call.
- **The outputs baseline** keys a pattern as `file:<pattern>`. Its value is the digest of its matching files' paths and digests, or `null` when none matches.
- **`commit: "on-write"`** applies to every matching file.
- **Validate (P5)** checks that a pattern stays in the run folder, and that `**` stands alone between slashes. An input path that holds `*` or `?` is now an error.
