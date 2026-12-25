Read the variables `issue`, `kind`, `repo`, `tracker` and `direction` with `read_data`. `tracker` is the issue tracker's command-line client (`<tracker> view <issue>`); `repo` is the project's git repository: clone it into `scratch/repo` and work there.

Check that the claim holds up, before any grilling:

- A bug report (`direction.category` is `bug`, `kind` is `issue`): reproduce it from the reporter's steps.
- A PR (`kind` is `pr`): check out its branch and confirm the diff does what it claims; run the relevant tests or commands (`npm test`).
- An enhancement issue: there is no claim about the code to check; say so.

Write `verification.md`: what you did, the commands and what they showed, then the lines

```
Result: <confirmed, failed, insufficient or not-applicable>
Code path: <the file or function where it happens>
```

`confirmed`: it happens as claimed (the code path is required); `failed`: it does not; `insufficient`: the report gives too little to try (say what is missing); `not-applicable`: an enhancement issue. Leave out the `Code path` line when not confirmed.

Return the variable `verified`: the same bare word as the `Result` line.

Change nothing on the tracker. If the repository cannot be read, write nothing.
