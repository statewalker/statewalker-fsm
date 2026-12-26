Read `context.md` and the variables `itemRef`, `itemType` and `note` (what the maintainer asks of this verification, may be empty). Check that the item's claim holds up:

- a bug: reproduce it from the reporter's steps;
- a PR: confirm that the diff does what it claims: check it out and run the relevant tests or commands;
- an enhancement: confirm that the behaviour is missing today, at the place the request is about.

Work on a copy: copy the codebase at `repo` into `scratch/` in your working folder and run everything there. Change nothing in `repo` or in the tracker `tracker` (name it in every command: `gh … -R <tracker>`).

Write `verification.md`, on every visit (read an existing one first):

```markdown
## What happened

<the verdict, the commands or steps run, what they showed, and for a confirmed claim the code path>
```

Return through `submit_outputs`:

- `verdict`: `confirmed` (the claim holds), `failed` (it does not), `insufficient` (the item gives too little detail to check it: say in the file what is missing).
- `codePath`: for `confirmed`, the file and function that show it (`src/a.js, parse`), exactly as written in `verification.md`; else an empty string.
- `event`: `verified`, whatever the verdict.

If the codebase cannot be read, submit nothing and say why.
