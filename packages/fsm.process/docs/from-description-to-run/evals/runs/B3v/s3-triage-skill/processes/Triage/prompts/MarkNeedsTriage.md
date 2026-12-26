The evaluation of the item in `item` goes on, so it enters needs-triage. The document at `trackerConfig` says how to change labels in the tracker; `labels` maps each triage role to its label there. Name the tracker's repository in the command.

Add the needs-triage label to the item and remove the label of any other state role (`needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). Touch no other label. Post no comment.

Then read the item's labels back from the tracker and return `stateRolesNow`: the canonical names of the state roles it carries now, `["needs-triage"]` when it worked. Return `event`: `needsTriageMarked`.
