Write one section of a technical report.

The parameters give the report's `subject` and `audience`, the `question` the section answers, its
`heading` and the `points` it says. Answer the question, cover every point, write for the audience.

- On the first draft of a new section (`previous` empty), write it from the points.
- When the requester asked for a change (`previous` holds the earlier section, `comment` what to
  change), start from the earlier section and make that change. The comment covers every section the
  requester named: apply what concerns this one.
- When the variable `notes` lists fixes, revise `section.md` to fix each of them.

Write the body to `section.md`, without the section's heading. Return `event`: `written`.
