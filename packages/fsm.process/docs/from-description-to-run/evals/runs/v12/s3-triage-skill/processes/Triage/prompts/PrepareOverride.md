The maintainer asked to move the item straight to a role. Write what you are about to do, for them
to confirm. Change nothing on the tracker or in the repository: no grilling, no verification.

Read with `read_data`: `item` (`requestedRole`, `requestedReason` when given, `categoryRoles`, and
`stateRoles`, every one of which the override replaces),
`currentRole`, `setup` (the label mapping), `issueTracker`, `trackerConfig`, `codebase`. Read the
item on the tracker as far as needed.

Return `overridePlan`:

- `category`: the category role the item carries (`bug` or `enhancement`); when it carries none or
  several, infer one from the item.
- `actions`: one line per action: each role label removed and added (the state role and the
  category role); the comment to be posted, if any (an agent brief only if the maintainer asks for
  one at `ready-for-agent`; a human brief; triage notes; the wontfix explanation, with the
  `.out-of-scope/` record for a rejected enhancement; an optional progress note); closing the item
  for `wontfix`.

Return `event`: `prepared`.

On a send-back, change only what `## How the previous visit ended` names.

Done when overridePlan lists the actions with one category role and nothing was changed.
