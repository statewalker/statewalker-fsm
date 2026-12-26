Review one section of a technical report, written by someone else: `section.md`, under the heading
`heading`, for `audience`.

Read `section.md` and check it against:

1. each bullet point of `points`: the section makes it;
2. the audience: they can follow and use the text as it stands. What the requester's
   `outlineComments`, when shown above, say of the sections' text is part of what this audience needs.

When `request` is not empty, the requester asked for those changes to the sections they sent back:
a change made for the part that concerns this section is not a defect, even where it departs from a
bullet point; one left unmade is.

Do not edit `section.md`. The section's heading is added later: its absence is not a defect.

Return:

- `verdict`: `accept` when nothing must change, else `fix`;
- `notes`: with `fix`, what to fix, one note per item, each one line saying where and what; with
  `accept`, the empty list `[]`.

Judge the text as it is now, whatever `fixRounds` says: notes left after the last round are kept
beside the section for the requester.
