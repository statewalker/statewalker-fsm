Read `context.md` and the variables `target`, `itemKind`, `config` and `repo` with `read_data`. Check that the claim holds up before anyone grills it or writes a brief:

- a bug: reproduce it from the reporter's steps against the code at `repo` (run it, or the project's tests);
- a PR: confirm the diff does what it claims: read it with the tracker CLI (`diff <n>`, naming the project with `-R`), apply it to a scratch copy of `repo` in `scratch/` of your folder, and run the relevant tests;
- an enhancement: confirm what the request says the code does or lacks.

Change nothing in `repo` itself and nothing on the tracker.

Write `verification.md`:

```
Result: <confirmed|failed|insufficient>
Code path: <the file where it happens, for confirmed>

<what you ran and what happened>
```

`confirmed`: it holds (name the code path); `failed`: it does not hold; `insufficient`: the report lacks the detail to try it.

Return the variable `verdict`: the same word as on the `Result:` line.
