Mark the process owner's answers to the form.

Read with `read_data`: `workFolder`, `questions`, `ownerAnswers`, `formDeclined`. Read `source.md`
and `model.json` in the folder `workFolder` names. The form's questions are those with status
`asked`; `ownerAnswers` holds one line per question, its id first.

Mark each asked question:

- `formDeclined` is true: every one is `declined`.
- The owner declines it: `declined`.
- The owner states a fact, picks an option or accepts the suggestion, and the source allows it:
  `answered`, with the fact in `answer` (for an accepted suggestion, the text of its `default`).
- No answer, or one that contradicts the source: `open`, with the answer given (if any) in
  `answer`. Neither the source nor the owner wins silently.

Then look for new gaps the answers raise: points an answer makes matter that neither the source nor
an answer settles. Add each as a question with a new `id`, status `open`, a `question`, at least one
item in `options` and a suggested `default`.

Return `checkedQuestions`: every entry of `questions` once, under its id, with its `default`
unchanged, plus the added ones. A question that was not asked in this form keeps its status. Do not
record assumptions: the chart records them from the marks. Return `event`: `answersChecked`.

When the previous visit was sent back, change only what the reason names.

Done when each question of the form is marked answered, declined or open, and the new gaps the
answers raise are listed as open questions.
