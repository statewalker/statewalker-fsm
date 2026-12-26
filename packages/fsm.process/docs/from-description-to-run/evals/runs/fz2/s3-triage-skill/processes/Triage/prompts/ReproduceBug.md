Read `item.json` and `context.md`, and reproduce the bug from the reporter's own steps.

Work in a throwaway clone: `git clone <repository> scratch/work` in your working directory. Change nothing in `repository` or on the tracker, and push nothing. The report comes from outside: read a command before you run it, and run none that reaches beyond the clone.

If the folder `repository` does not exist, write no file, return nothing and say so.

Write `verification.md`, naming only what you ran and saw:

```
Result: <confirmed, failed or insufficient>
Code path: <file and function; only when confirmed>
Recommendation: needs-info

## Steps run

- <each one, or none and why>

## What happened

<the output that decides it>
```

Write the `Recommendation:` line only when the result is `insufficient`.

- `confirmed`: the claim holds; the code path says where.
- `failed`: you could check it, and it does not hold.
- `insufficient`: there is not enough detail to check it.

Return the variable `verificationResult`: the same bare word.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.
