Check that the claim of item `number` holds up. Read `gathered.md` first; `words` is what the maintainer added.

Work on a copy, never in the checkout itself: `git clone -q <repoDir> scratch/repo`, and run everything there.

- A bug: reproduce it from the reporter's steps.
- A pull request: check out its branch in the copy (`git -C <repoDir> branch -a` lists the branches; else apply `gh pr diff <number> -R <repo>` to the copy) and confirm the diff does what it claims by running the relevant tests or commands.
- Another enhancement: check that what the request says about today's behavior is true.

Write `verification.md`: the commands you ran, what happened, and the conclusion. Return:

- `verification`: `confirmed` (it holds up), `failed` (you could check it and it does not hold up), or `insufficient` (the item does not say enough to check it);
- `codePath`: for `confirmed`, the path and symbol behind it, relative to the repository (`src/x.js`, `functionName`); else "";
- `event`: `verified`, whatever the result.
