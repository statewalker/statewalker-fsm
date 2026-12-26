Read `item` in the issue tracker: its body, labels, author, dates and comments. Run tracker commands only on the repository `repo` (`cd` there, and name the repository where the tool takes it: `gh … -R <owner/name>`, taken from the config). The tracker config is `trackerConfig` inside `repo`. Change nothing in the tracker or the repository. The config says how a bare number resolves to an issue or a PR; a named PR is read whoever wrote it.

Return:
- `kind`: `issue` or `pr`; `title`; `reporter`: the author's handle without `@`.
- `stateRoles`: every canonical state role whose label (`labels`) the item carries; `[]` when none.
- `category`: the canonical category role it carries; when it carries none or both, the one its text calls for (`bug`: something is broken; `enhancement`: a new feature or improvement).
- `priorNotes`: true when a comment holds earlier triage notes (`## Triage Notes`).
- `replied`: true when the reporter was active after the last of those notes; false without notes.
- `priorSummary`: with such notes, what they established, which of their questions the reporter has answered since and which are open, in a few sentences; `""` without notes.
- `event`: `read`; `conflict` when it carries several state roles; `unmatched` when the tracker has no such item (then nothing else counts).
