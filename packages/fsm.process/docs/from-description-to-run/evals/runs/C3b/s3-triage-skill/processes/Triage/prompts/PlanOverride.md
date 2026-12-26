The maintainer wants `itemRef` moved to `targetRole`. Trust them: do not question the move, only say what it will do. Read `item.md`.

Return `plannedCategory`: the category role the item carries (`bug` or `enhancement`), else the one its text fits (`bug`: something is broken; `enhancement`: new feature or improvement). Return `plannedReason`: for `wontfix`, `implemented` when the item says the change exists, else `rejected`; for any other role `none`.

Write `plan.md`:

- `## Role changes`: labels removed and added, by canonical role, with the tracker's label from `labelMapping`. The item ends with one category role and one state role.
- `## Comment`: for `ready-for-agent`, an agent brief if the maintainer wants one; for `ready-for-human`, a brief saying why it cannot be delegated; for `needs-info`, triage notes; for `wontfix`, the explanation (and, for a rejected enhancement, the `.out-of-scope/` entry); for `needs-triage`, none.
- `## Close`: closed for `wontfix`, otherwise "Stays open."

Change nothing on the tracker.
