Put the item `itemRef` of the tracker `tracker` in the state role `needs-triage`: add the label `labels.needsTriage` and remove the label of any other state role. Leave its category labels alone, post no comment. Name the repository in every command (`gh … -R <tracker>`); `trackerConfig` says how the tracker is reached.

Then read the item again and return through `submit_outputs`:

- `markedRoles`: the canonical state roles whose labels it carries now (`needs-triage`, not the label string).
- `event`: `marked`.

If the tracker refuses the change, submit nothing and say why.
