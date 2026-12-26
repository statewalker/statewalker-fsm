Read `context.md` and the variables `item`, `itemType`, `category`, `target`, `tracker` and `repo` with `read_data`.

Check that the claim holds up, without changing `repo`:

- for a bug, reproduce it from the reporter's steps against the code at `repo` (run its tests or a short script);
- for a PR, confirm the diff does what it claims: copy `repo` into `scratch/` of your folder, apply `gh pr diff <item> -R <tracker>` there, and run the relevant tests or commands;
- for an enhancement issue there is nothing to reproduce: the result is `notApplicable`.

Write `verification.md`:

```
## Verification
Result: <confirmed|failed|insufficient|notApplicable>
<what you ran and what happened; for confirmed, the code path>
```

`failed`: the claim does not hold. `insufficient`: the report lacks the detail to try it.

Return the variables `verdict` (the same bare word) and, when confirmed, `codePath`: the file and function where it happens (`src/x.js f()`), also named in verification.md.
