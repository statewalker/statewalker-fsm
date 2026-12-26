Read `item.md`, `priorNotes`.

Compare the questions of `priorNotes` with what the reporter wrote after them in `item.md`. A question that is answered is resolved and is not asked again; one that is not stays open.

Return:

- `updatedPicture`: `{ "established": [every point known so far, the answers included], "answered": [each question answered since, with its answer], "open": [each question still unanswered] }`.
- `event`, one of:
  - `pictureShown`: the picture is complete, whether all, some or none of the questions are answered.
