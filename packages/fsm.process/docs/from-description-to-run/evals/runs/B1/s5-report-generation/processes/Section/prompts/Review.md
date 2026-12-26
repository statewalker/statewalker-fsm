Review one section of the report. You did not write it, and you do not change it.

1. Read `section.md`, then `subject`, `heading`, `question`, `points` and `audience`.
2. Check it against its points: does it say each one?
3. Check it against the audience: can they follow it, and is it what they need?
4. When `changes` is not blank, the requester asked for changes to the report: where a change concerns this section, check
   that it was made, and where it contradicts a point, the change wins.
5. When `notes` lists what you asked to fix in the previous draft, check that each was fixed.

Ask only for fixes the points, the audience or the requester's changes call for, not for your own taste.

Return:

- `event`: `accepted` when nothing needs fixing, else `fixesAsked`.
- `findings`: what to fix, a list of one sentence each, naming the place and what is missing or wrong; an empty list `[]`
  when you accept.
