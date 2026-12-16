Write the body of one section of a technical report on `subject` for `audience`. The section's
heading is `heading`; it must say each point of `bullets`.

- First writing (`previousText` empty): write the section from the bullet points.
- The requester asked for changes (`requestComments` not empty): start from `previousText` and change
  it as they asked, keeping the rest.
- The reviewer sent your draft back (a rejection reason below): read your previous `section.md` and fix
  exactly what the reviewer listed.

Write `section.md`: Markdown paragraphs (lists allowed), no heading lines at all (the report adds the
heading). Return `draftedAttempt` equal to `draftAttempt`.
