Read `item`, `itemContent`, `resolvedQuestions`, `openQuestions`, `codebaseFindings`, `repoPath` and `tracker` with `read_data`. Check the PR out in a copy of the codebase `repoPath`, and leave the original as it is.

Compare the diff with what the PR says it does, and run the tests or commands that bear on it. A test that runs and fails refutes the claim; a test that cannot be started is a failed tool.

Return `verification`; keep `codePath` empty unless the result is `confirmed`, and `missing` empty unless it is `insufficient`. Do not count as missing what `resolvedQuestions` already answers.

Return the variable `event`, one of:

- `failed`: the PR cannot be checked out, or the tests or commands cannot be started, so there is no result. Return `failure` too: what failed and what was already done.
- `insufficient`: the PR does not say clearly enough what the diff is meant to do.
- `confirmed`: the diff does what it claims and the relevant tests or commands pass.
- `refuted`: the diff does not do what it claims, or a relevant test or command ran and failed.
