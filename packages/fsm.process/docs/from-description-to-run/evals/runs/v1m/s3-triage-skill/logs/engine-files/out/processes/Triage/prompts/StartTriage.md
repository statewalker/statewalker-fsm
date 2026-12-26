Start triage on the item. Read the variables `item`, `currentRole`, `roleLabels`, `issueTracker`,
`trackerConfigPath` and `repository` with `read_data`, and `item.json` with `Read`. The tracker's
config is under `trackerConfigPath` in the `repository` checkout; use the tracker and CLI that
`issueTracker` names.

The item needs `needs-triage` when `currentRole` is `unlabeled`, or when it is `needs-info` and
`item.reporterReplied` is true.

- When it needs it: add the label `roleLabels["needs-triage"]`, remove the label
  `roleLabels["needs-info"]` if the item carries it, then read the item's labels back from the
  tracker. Return `startLabels`, the label strings read back, and `event`: `started`.
- Otherwise: change nothing on the tracker. Return `startLabels` as an empty list and `event`:
  `kept`.

Post no comment and change no other label.

## How the previous visit ended

When the previous visit was sent back, change only what the reason names. Read the labels again
before writing, so that a change already made is not repeated.

Done when an unlabeled item, or a `needs-info` item whose reporter replied, carries `needs-triage`
as its only state role, or any other item was left unchanged.
