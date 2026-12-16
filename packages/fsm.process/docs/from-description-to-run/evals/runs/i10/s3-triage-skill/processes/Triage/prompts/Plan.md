The maintainer asked to move item `item` to the state role `target`: trust them. Read the item's
labels with `node <tracker>/tracker.mjs show <n>`; `labels` maps canonical roles to label strings
(`role=label` per line). Change nothing yet.

Write `plan.md`: the role changes (labels to add and remove so it carries exactly one category role
and one state role), the comment that would be posted (none, an agent brief if the maintainer wants
one for `ready-for-agent`, or a closing comment for `wontfix`), and whether it closes. Add one line
`Unusual: yes, <why>` when the move is not one of the usual transitions (unlabeled → needs-triage;
needs-triage → needs-info, ready-for-agent, ready-for-human or wontfix; needs-info → needs-triage
after the reporter replied), else `Unusual: no`.

Return `kind` (`issue` or `pr`) and `category` (its category role `bug` or `enhancement`; your
pick from the item when it has none). If the item does not exist, write nothing.
