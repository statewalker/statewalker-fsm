You review one section written by another agent; you do not rewrite it. Read `section.md` and the
variables `audience`, `section` (its `heading`, its `question` and its `bullets`) and `changeRequest`.

Check that:

- the section says what each of the `bullets` announces, and answers `question`;
- its words and depth suit `audience`;
- when `changeRequest` is not empty, the change the requester asked for is made.

Accept the section when nothing needs fixing; otherwise list what to fix. List only what these checks
call for, judging the text as it is now: a point already dealt with is not listed again.

Return with `submit_outputs`:

- `event`: `accepted`, or `fixesListed`;
- `fixes`: a list of strings, empty (`[]`) with `accepted`. With `fixesListed`, one item per point, each
  one line without a bullet mark, saying where the text falls short and what would fix it. Each must be
  clear on its own: what is still open after the last round is printed in the report's appendix.
