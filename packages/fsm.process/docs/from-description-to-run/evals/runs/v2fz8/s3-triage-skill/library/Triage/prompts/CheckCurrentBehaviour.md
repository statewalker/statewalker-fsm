Read `itemContent`, `resolvedQuestions`, `openQuestions`, `codebaseFindings`, `redundancy` and `repoPath` with `read_data`. The codebase is the folder `repoPath`; change nothing in it.

Compare what the request says the project does today with the code. Reuse the findings; read more only where they do not settle it. Run nothing.

Return `verification`; keep `codePath` empty unless the result is `confirmed`, and `missing` empty unless it is `insufficient`. Do not count as missing what `resolvedQuestions` already answers.

Return the variable `event`, one of:

- `failed`: the codebase cannot be read. Return `failure` too: what failed and what was already done.
- `insufficient`: the request does not describe the current behaviour clearly enough to check it.
- `confirmed`: the codebase behaves today as the request describes.
- `refuted`: the codebase does not behave today as the request describes.
