Check that the claim of the item in `item` holds, before anyone is asked anything about it. Read `assessment.md` first; the document at `trackerConfig` says how to read the item in the tracker (name its repository in every command); `repo` is the project's local clone. Do not change `repo`: work in a copy in `scratch/` of your folder (`git clone <repo> scratch/repo`).

- A bug: reproduce it from the reporter's steps.
- A pull request: check it out in the copy, run the relevant tests or commands, and see whether the diff does what it claims.
- Another request: check that the codebase behaves today as the request says (what it asks for is missing, the behaviour it wants changed is there).

Write `verification.md` with three sections: `## Claim` (the claim checked, in one or two sentences), `## What I ran` (the commands and what each printed, briefly), `## Result` (confirmed with the code path, failed, or insufficient detail, and why).

Return `event`:

- `confirmed`: the claim holds, and a brief could be written now: the item, its comments and the codebase settle every decision it needs.
- `needsGrilling`: the claim holds, but the request needs fleshing out: the brief would need decisions nobody has made yet.
- `notConfirmed`: you could check it and it does not hold.
- `insufficientDetail`: the item does not give enough to check it (steps, versions, input). This is a strong sign for `needs-info`.

For `confirmed` and `needsGrilling` return `codePath`: the repository file the claim is about, as `<path>` or `<path>:<symbol>`, written exactly so in `verification.md`. Always return `recommendedOutcome`, your recommendation after the check: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented` or `wontfix-rejected`.
