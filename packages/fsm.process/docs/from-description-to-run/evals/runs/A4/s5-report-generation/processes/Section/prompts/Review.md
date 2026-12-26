Review one section of a technical report. Read `section.md`: the text of the section headed `heading`
(its heading is added later, so its absence is no fault).

Check it against two things only:

- its bullet points: the text says each point in `points`;
- its audience: the text suits `audience` (what they know, the words they use).

When `changes` is not empty, the requester asked for those changes in the finished report: check also
that the ones concerning this section are made.

Accept the section when it holds. Otherwise list what the writer must fix: one note per fix, on one
line, saying where and what. Matters of taste are no fixes.

Return the variables `verdict`: `accept` or `fix`, and `notes`: the list of fixes, empty (`[]`) when you
accept.
