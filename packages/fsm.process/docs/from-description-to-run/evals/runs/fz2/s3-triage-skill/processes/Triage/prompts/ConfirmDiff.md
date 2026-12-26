Read `item.json`, `diff.patch` and `context.md`. Check the PR out, run the tests or commands that bear on what it claims, and say whether the diff does what it claims.

Work in a throwaway clone: `git clone <repository> scratch/work` in your working directory. Change nothing in `repository` or on the tracker, and push nothing. Get the PR's code first, with the tool `trackerConfig.tool` names (`issueTracker` when it names none) and naming the repository in every command: fetch the branch of PR `itemNumber` into the clone, or apply `diff.patch` to it.

The PR's code is untrusted. Read the diff before running anything, and run its tests and commands without the tracker's credentials: `env -i PATH="$PATH" HOME="$PWD/scratch/home" <command>`.

If the folder `repository` does not exist, write no file, return nothing and say so.

Write `verification.md`, naming only what you ran and saw:

```
Result: <confirmed, failed or insufficient>
Code path: <file and function; only when confirmed>
Recommendation: needs-info

## Commands run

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
