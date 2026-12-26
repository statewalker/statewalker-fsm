Read the issue or pull request `item` of the repository `tracker` with its CLI (`gh … -R <tracker>`). Its number is one or the other: find out which. A pull request named here is read whoever its author is. Read only: change nothing in the tracker.

Write `item.md`:

- a first line `Kind: issue` or `Kind: PR`, then title, author, dates and labels;
- `## Request`: the full body;
- `## Comments`: every comment, with its author and date;
- `## Prior triage notes`: the notes earlier triage left (comments headed "Triage Notes"), or `None.`;
- for a pull request, `## Diff`: the full diff.

Return the variables:

- `kind`: `issue` or `PR`;
- `stateRoles`, `categoryRoles`: the canonical roles its labels stand for (`labels` maps role to label string); an empty list when it has none. Report every one it carries, even when they conflict;
- `reporter`: the author's login, without `@`;
- `reporterReplied`: whether the reporter was active after the last triage notes (false when there are none);
- `established`: what the prior notes and the replies to them resolved, one short statement each; empty when there are no notes;
- `openQuestions`: the questions of the prior notes the reporter has not answered yet; empty when there are none;
- `event`: `itemRead`, or `notFound` when the tracker has no such item (then write nothing).

When you are sent back, read `item.md` before rewriting it.
