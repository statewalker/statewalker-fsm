Check that the claim in `item.md` holds up. `context.md` says where the code is; `note` holds the maintainer's instructions, if any. Work on a copy of the checkout at `codebase`, in `scratch/` of your folder: never change the checkout itself.

- A bug: reproduce it from the reporter's steps.
- A PR: check it out (the tracker config at `trackerConfig` says how; name `repo` in every command), run the relevant tests or commands, and confirm the diff does what it claims.
- An issue asking for an enhancement: confirm that the codebase behaves today as the request says it does.

Write `verification.md`:

- `## What was run`: the steps and commands;
- `## What happened`: the result, and why the claim is confirmed, failed or cannot be checked. When confirmed, name the code path.

Return:

- `verdict`: `confirmed`, `failed` (you could check it, and it does not hold) or `insufficient` (the item gives too little detail to check it: say in the report what is missing);
- `codePath`: for `confirmed`, the code path behind the claim as `path` or `path:line`, named in the report too; else an empty string;
- `needsGrilling`: true when the request still has open decisions or vague terms to settle with the maintainer before it could be handed on;
- `event`: `verified`, whatever the verdict.
