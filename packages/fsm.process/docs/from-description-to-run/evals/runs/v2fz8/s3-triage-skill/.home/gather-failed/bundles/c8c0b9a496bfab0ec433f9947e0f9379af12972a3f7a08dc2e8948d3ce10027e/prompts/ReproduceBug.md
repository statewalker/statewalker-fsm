Read `itemContent`, `resolvedQuestions`, `openQuestions`, `codebaseFindings` and `repoPath` with `read_data`. The codebase is the folder `repoPath`; work in a copy of it, and leave it as it is.

Follow the reporter's steps as they are written. Record what you ran and what happened. When the bug occurs, find the code path behind it.

Return `verification`; keep `codePath` empty unless the result is `confirmed`, and `missing` empty unless it is `insufficient`. Do not count as missing what `resolvedQuestions` already answers.

Return the variable `event`, one of:

- `failed`: the codebase or a tool the check needs cannot be used, so there is no result. Return `failure` too: what failed and what was already done.
- `insufficient`: the reporter's steps are missing or too incomplete to follow.
- `confirmed`: the steps were followed and the reported behaviour occurs.
- `refuted`: the steps were followed and the reported behaviour does not occur.
