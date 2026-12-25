Write one section of the technical report `title` on `subject`, for `audience`, to `section.md`.

- The first line is `## ` followed by `section.heading`, exactly. Use `###` for any heading below it.
- The section answers `section.question` and says what each of `section.bullets` promises, in
  terms `audience` knows. State only what the inputs support; mark anything else as an assumption.
- If `section.md` already exists, read it before rewriting it.
- When the previous visit ended with the reviewer's notes (`reviewNotes`), revise `section.md`
  so each note is addressed and keep the rest.
- When `changes` is given, the requester asked for changes to this section of the finished
  report: start from `previous` (the section as it stood), apply `changes`, and keep the rest.

When done, `section.md` exists and starts with `## <section.heading>`.
