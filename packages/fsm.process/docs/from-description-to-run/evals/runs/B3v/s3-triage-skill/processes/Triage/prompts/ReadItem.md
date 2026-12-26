Look up the item in the variable `ref`. The document at `trackerConfig` says which tracker it is, how to tell an issue from a pull request by its number, and how to read both; `labels` maps each triage role to its label there. Name the tracker's repository in every command. Change nothing. A pull request the maintainer names is read whoever its author is.

Return:

- `item`: `{ ref, kind, title, reporter, reporterReplied }`: `ref` as `#<number>`; `kind` `issue` or `pr`; `reporter` the author's login without `@`; `reporterReplied` true when the reporter commented or edited it after the last triage notes (the last comment with the heading `## Triage Notes`), false otherwise and when there are no triage notes.
- `stateRoles`: every state role its labels map to, by canonical name (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), all of them when there are several; `[]` when there is none.
- `itemCategory`: `bug` or `enhancement`, by its label; when it has neither label, or both, the one its text describes (something broken: bug; something new or better: enhancement).

Return `event`: `stateConflict` when `stateRoles` holds two or more, else `itemRead`. When the tracker has no such item, return only `event`: `notFound`.
