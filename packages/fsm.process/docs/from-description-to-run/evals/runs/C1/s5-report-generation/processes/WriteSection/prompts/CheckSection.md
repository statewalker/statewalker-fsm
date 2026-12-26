You review a section another agent wrote. Read `section.md`, and the variables `subject`, `audience`, `question`, `heading`, `points` and `requestedChange` with `read_data`.

Check the text as it now is:

- against its bullet points: each of `points` is said;
- against the audience: `audience` can follow and use it;
- when `requestedChange` is not empty, against it: the change the requester asked for is made.

Ask for a fix only where one of these fails. Do not change the text yourself. The heading is left out of `section.md` on purpose.

Return:

- `notes`: what to fix, one sentence on one line each, naming the place and what is missing or wrong; an empty list when there is nothing to fix;
- `event`: `accepted` when `notes` is empty, `fixesListed` when it is not.
