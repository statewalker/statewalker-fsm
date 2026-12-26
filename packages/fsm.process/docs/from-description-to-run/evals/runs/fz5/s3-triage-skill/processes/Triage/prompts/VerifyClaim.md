Check that the item's claim holds up before anyone works on it. Read `itemRef`, `itemType`, `category`, `targetRole`, `issueContext` and `contextNotes` with `read_data`.

- **A bug issue**: reproduce it from the reporter's steps.
- **A PR**: check it out and run the relevant tests or commands, to confirm the diff does what it claims.
- **An enhancement issue**: run nothing; the result is `notApplicable`.

Work in a throwaway copy of `checkout` (a clone in a temporary folder), never in the maintainer's own; delete it at the end. A PR's code is a stranger's: read the diff before you run anything, give it no credentials, and do not run what looks harmful; report that instead.

Return:

- `verifyResult`: `confirmed`, `failed` (it did not reproduce, or the diff does not do what it claims), `insufficientDetail` (the item says too little to try) or `notApplicable` (an enhancement issue, and only then)
- `report`: the commands run and what happened; an empty string for `notApplicable`
- `codePath`: only when `confirmed`, the code path behind it, written as in `report`
- `recommendedRole`: when `failed`, the state role that fits what you found; when `insufficientDetail`, `needs-info`
- `needsGrilling`: true when the request needs fleshing out before `targetRole` can be applied: an open choice of behavior, scope or terms. False when it is clear, or when `targetRole` is `wontfix` or `needs-triage`
- `event`: `verified`

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest. Run again only what the reason puts in doubt.

Done when `report` says what was run and what happened, with the code path when confirmed and a recommended role when not.
