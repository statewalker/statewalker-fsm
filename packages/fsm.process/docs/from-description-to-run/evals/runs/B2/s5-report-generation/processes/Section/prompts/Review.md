Read `section.md`, the section `heading` of a report for `audience`. Check it against two things only:

- its bullet points: it says what each entry of `points` promises, and so answers `question`;
- the audience: it is written at their level, in terms they can follow.

`changes`, when not empty, is what the requester asked to change: a change made for it is not a fault, even where it departs from a bullet point. When `fixRounds` is there, this is a revision: judge the text as it is now.

Return:

- `event`: `accepted` when nothing has to be fixed, otherwise `fixRequested`.
- `notes`: the list of what to fix, one sentence each on a single line, saying where and what; an empty list when you accept. List only what must be fixed.
