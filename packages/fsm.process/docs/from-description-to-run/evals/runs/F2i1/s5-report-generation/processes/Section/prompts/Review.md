Read `section.md`, the text under the heading `heading`. Check it against:

- each point of `bullets`: the section says it;
- the report's audience (in the brief): the text suits it;
- `change`, when it is not empty: the change the requester asked for is made.

Judge only these. The heading is added later, so its absence is no fault. Do not change the file.

Return the variables:

- `event`: `passed` when the section can be accepted, `fix` when something must be fixed;
- `notes`: a list of texts, one per thing to fix, each saying what to change; an empty list with `passed`.
