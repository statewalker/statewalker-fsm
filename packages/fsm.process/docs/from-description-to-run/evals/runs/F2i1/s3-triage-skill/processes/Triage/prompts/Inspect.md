Read the issue-tracker config at the path in `trackerConfig`, and resolve the reference in `item` to an issue or a pull request as it says. A named pull request is read whoever wrote it. Change nothing.

Write `item.md`: the title, the body, every comment with its author and date, the labels, the author, the dates, and for a pull request the diff, all as the tracker has them. When earlier triage notes exist, add a section `## Prior triage notes` with what they established, each question they left open, and whether the reporter has answered it since. Without earlier notes, leave that section out.

Return:

- `event`: `read`, or `notFound` when the tracker has no item by that reference (then return nothing else and write no file).
- `kind`: `issue` or `pr`.
- `category`: `bug` or `enhancement`, from its label through `labels`; when it has none, the one its text shows.
- `stateRoles`: every state role its labels map to through `labels`, as canonical names; `[]` when it has none. Report several as they are: a conflict is for the maintainer.
- `replied`: whether the reporter was active since the last triage notes; `false` when there are none.
