Read the issue or pull request named by `itemRef` on the tracker that `tracker` describes. This step
only reads: change nothing on the tracker.

Return `item`: the title, body, every comment (author, date, body), every label string on the item,
the author and the dates. For a pull request, read the diff too and summarise what it changes in
`item.diffSummary`.

Parse any prior triage notes (comments that start with the AI triage disclaimer) into `priorNotes`,
so that resolved questions are not asked again:

- `established`: what earlier sessions resolved, including outstanding questions the reporter has
  answered since;
- `openQuestions`: the questions the reporter has still not answered.

Both lists are empty when there are no notes.

Return `reporterReplied`: true when the reporter has been active since the last triage notes (when
there are no notes, since the item was labeled as waiting for information; `labels` maps each
canonical role to its label string).

Return `event`: `read`.
