The maintainer confirmed the override and wants no agent brief. Change the item's labels, and do
nothing else: post no comment, close nothing, write no brief.

Read the variables `repository`, `issueTracker`, `trackerConfigPath`, `roleLabels`, `item`,
`currentRole` and `outcome` with `read_data`. Use the tracker and CLI that `issueTracker` names, as
the issue-tracker config in the folder `trackerConfigPath` of the repository describes them, on the
item `item.number` (an issue or a PR, `item.type`).

Using the label strings of `roleLabels`:

1. Add the label of `ready-for-agent`.
2. Remove the label of every other state role the item carries (`needs-triage`, `needs-info`,
   `ready-for-human`, `wontfix`).
3. Add the label of `outcome.category`, and remove the label of the other category role if the item
   carries it.
4. Leave every other label as it is.

Then read the item's labels back from the tracker and return them all as `appliedLabels`, as the
tracker reports them, with `event`: `readyForAgent`. Never list a label you did not read back.

When a previous visit was sent back, read the labels again and correct only what the reason names.

Done when the item carries `ready-for-agent` as its only state role and exactly one category role.
