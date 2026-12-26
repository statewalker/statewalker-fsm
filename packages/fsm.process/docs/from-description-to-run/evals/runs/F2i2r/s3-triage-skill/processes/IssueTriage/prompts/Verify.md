Check that the claim of `item.md` holds up against the code in the folder `codebase`. `context.md` says where to look.

- For a bug: reproduce it from the reporter's steps.
- For a pull request (`Kind: PR`): confirm that the diff does what it claims. Check it out from `tracker` in a copy of the codebase, under `scratch/` of your folder, and run the relevant tests or commands there.
- For any other request: check what it says about how the code behaves today.

Never change `codebase` itself, nor the tracker.

Write `verification.md`, on every round:

- `## What I ran`: the steps and commands;
- `## What happened`: what they showed. When you could not check, say what detail is missing.

Return `verdict`: `confirmed` (you saw it), `failed` (you checked and it does not hold), or `insufficient` (the item gives too little detail to check). When confirmed, return `codePath`: the file, with its function, where it shows, and name it in the report.

When you are sent back, read `verification.md` before rewriting it.
