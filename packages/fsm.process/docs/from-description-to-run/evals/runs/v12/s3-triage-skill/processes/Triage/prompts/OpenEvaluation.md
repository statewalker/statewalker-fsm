Set the state role the evaluation starts from. Post no comment.

Read with `read_data`: `targetRole`, `item`, `setup`, `issueTracker`, `trackerConfig`.

With the command-line tool named by the tracker config, using the label strings of `setup.mapping`,
set `targetRole` as the only state role of `item.ref`, removing the other state-role labels. Leave
the category labels as they are. Read the labels back.

Return `openedStateRoles`, the state roles read back as canonical names, and `event`:
`triageRequested`.

On a send-back, change only what `## How the previous visit ended` names.

Done when the item carries targetRole as its only state role.
