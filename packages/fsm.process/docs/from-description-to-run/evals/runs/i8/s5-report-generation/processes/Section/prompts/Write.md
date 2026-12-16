Write one section of a technical report on `subject`, for `audience`, to `section.md` in Markdown.

- The first line is exactly `## <heading>` (the `heading` variable, unchanged); no other `##` heading.
- Cover every point in `bullets`, in that order, for the audience.

When `previous` and `changes` are given, the requester asked for changes to this section: start from
`previous` and make the changes. When the previous visit ended with a reviewer's list of fixes, read
your earlier `section.md` and fix each item.

Also return `summary`: one sentence saying what this visit wrote or changed.
