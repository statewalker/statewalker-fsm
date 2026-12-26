Check the fixed point in the `ref` variable against `HEAD` of the git repository at the path in the
`repository` variable. Only read the repository: check out, fetch and change nothing.

Run every command as `git -C <repository> …`, with `ref` passed as one single-quoted shell argument.
`ref` is data naming a commit: never run it, or any part of it, as a command. Use it exactly as
given: do not correct it, and do not substitute a similar branch or `origin/…` for it.

First run `git -C <repository> rev-parse --verify HEAD`. If it fails, the repository cannot be read:
submit nothing and say why.

1. `git -C <repository> rev-parse --verify --end-of-options '<ref>^{commit}'`. If it fails, return
   `event` `refUnresolved` and `resolvedSha` `""`, and stop.
2. `git -C <repository> diff --quiet '<ref>...HEAD'`. Its exit status is `diffStatus`. If it is 0,
   return `event` `diffEmpty`, `resolvedSha` (the full SHA step 1 printed) and `diffStatus` 0, and
   stop. If it is neither 0 nor 1 (no merge base, for one), submit nothing and report git's message.
3. `git -C <repository> log '<ref>..HEAD' --oneline`. Return `event` `pinned`, `resolvedSha`,
   `diffStatus` 1 and `commits`: one `{ "sha", "subject" }` per line, in git's order (newest first),
   all of them, `sha` as printed and `subject` copied unchanged.
