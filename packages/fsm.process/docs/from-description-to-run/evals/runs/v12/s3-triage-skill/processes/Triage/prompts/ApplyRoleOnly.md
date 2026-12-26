The maintainer confirmed moving the item to `ready-for-agent` with no agent brief. Apply the roles
and post no comment.

Read with `read_data`: `chosen`, `item`, `setup`, `issueTracker`, `trackerConfig`.

With the tracker's command-line tool (named by the tracker config), using the label strings of
`setup.mapping`: set `ready-for-agent` as the only state role and `chosen.category` as the only
category role, removing the other role labels. Then read the item's labels back.

Return, as canonical role names, `appliedStateRoles` and `appliedCategoryRoles` as read back, and
`event`: `readyForAgent`.

On a send-back, change only what `## How the previous visit ended` names.

Done when the item carries ready-for-agent as its only state role with the chosen category.
