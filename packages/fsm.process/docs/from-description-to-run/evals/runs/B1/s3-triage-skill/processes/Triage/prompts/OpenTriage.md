Evaluation of item `number` of `repo` starts now, so it goes to `needs-triage`. Following the tracker config at `trackerConfig`, add the label that `labels` maps to `needs-triage`, and remove the label of every other state role the item carries (`needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, each by its label in `labels`): an item that came with conflicting state roles keeps none of them, since the maintainer has settled the conflict. Leave category labels and labels outside the mapping alone, post no comment, and name `repo` in every command.

Then read the item again on the tracker and return `openedLabels`: its labels as they are now, spelled as the tracker spells them.

When this step was sent back, read the item again first. When the tracker still shows a label to add or to remove, finish that change; then return `openedLabels` as read after it.
