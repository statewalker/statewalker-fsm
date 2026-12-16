Verify the claim of `item` before any grilling. The tracker is the folder in `tracker`; the codebase is the folder in
`repo` (a git repository). Work on a scratch copy (`cp -r <repo> /tmp/verify-<n>` or a scratch branch) and leave `repo`
unchanged.

- For a bug: reproduce it from the reporter's steps (read `context.md` for them and for any answers in prior triage).
- For a PR: apply its `diff` on the scratch copy and run the relevant tests or commands (`sh test.sh`) before and after.

Write `verification.md` with a line `Verdict: <verdict>` then what you ran and what happened, and set `verdict`:
`confirmed` (name the code path), `failed` (it did not reproduce, or the diff does not do what it claims), or
`insufficient` (too little detail to try).
