Check `sectionText`, the text of the section `heading`. Read `points`, `audience` and `requestedChange`.
Check that the text says every one of `points`, that it suits `audience`, and, when `requestedChange` is not
empty, that it makes that change. List only what applies to the present text. When `failureReason` is not
empty, the last attempt failed for that reason: avoid it.

Return:

- `fixes`: what to fix, one sentence each; an empty list when the text needs no fix;
- `event`: `accepted` when the text needs no fix, `fixesListed` when `fixes` lists at least one,
  `failed` when you cannot check it. Report no other event;
- `reviewerProblem`: only with `failed`, why, in one sentence.
