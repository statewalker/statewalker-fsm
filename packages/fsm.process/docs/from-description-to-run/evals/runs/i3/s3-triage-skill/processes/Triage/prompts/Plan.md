The maintainer said to move `target` to `intent.state`: trust them, skip grilling. Read the item from
`tracker` (if it does not exist, stop with an error saying so) and write `plan.md`: the role changes
(exactly one category role and one state role afterwards, as label strings from `labelMap`), the
comment that will be posted (none, agent brief, human brief, triage notes, wontfix explanation) and
whether the item will be closed (wontfix closes it).

Flag a transition that looks unusual (out of wontfix, straight from unlabeled to ready-for-*, a
state-role conflict on the item) in `unusual`. Return `direction` = `{ category, state }`, the category
from the item's labels or, when it has none, your reading of it.
