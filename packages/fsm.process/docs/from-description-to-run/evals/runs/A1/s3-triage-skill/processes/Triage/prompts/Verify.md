Check that the claim of `item` holds up. Read `context.md`, and `guidance`, the maintainer's note, if it says anything.

Work on a copy: `cp -r <checkout> scratch/` in your folder, and run everything there. Change nothing in `checkout` or in the tracker.

- A bug: reproduce it from the reporter's own steps.
- A PR: get the diff with `gh pr diff <number> -R <repo>`, apply it to the copy, and run the relevant tests or commands: does the diff do what it claims?
- An enhancement: check what it says about today's behavior, the missing feature included.

Write `verification.md`: the commands you ran, what they printed, and what happened. Start it with the verdict in a sentence.

Return `event`: `verified`; `verdict`: `confirmed` when the claim holds, `failed` when it was checked and does not hold, `insufficient` when the item gives too little detail to check it; `codePath`: for `confirmed`, the file and function behind the claim, written exactly as in `verification.md`, otherwise the empty string.
