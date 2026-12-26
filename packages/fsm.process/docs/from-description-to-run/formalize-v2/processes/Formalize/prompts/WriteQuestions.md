Write the questions of the next form for the process owner.

Read with `read_data`: `workFolder`, `gaps`, `questions`, `questionRound`, `ownerNotes`,
`defaultLoopLimit`. Read `source.md`, `inventory.json` and `model.json` in the folder `workFolder`
names. When `ownerNotes` is not empty, read that file too.

What to ask:

- No `questionRound` yet (the first form): every entry of `gaps`.
- Later rounds: every entry of `questions` with status `open`. Say in the question what was wrong
  with the earlier answer (none given, or what in the source it contradicts).

Merge the points that ask the same thing into one question. Word each so that the owner can answer
it without reading the model. Give each the answers you can offer as `options`, and one suggested
`default`. Take both from the source and the owner notes, never from facts you make up. Ask a point
even when the owner notes seem to settle it, with what the notes say as the default. The default for
the limit of a loop that the source leaves without one is `defaultLoopLimit`.

Return `formQuestions`, a list holding for each question:

- `id`: unique. Keep the id of an open question you ask again; a new id must differ from every id
  in `questions`.
- `question`: its text, different from every other one.
- `options`: at least one.
- `default`: the suggested assumption.
- `covers`: in the first round, the entries of `gaps` it settles, copied word for word; later, the
  ids of the open questions it settles.

Every gap (first round) or open question (later) must appear in the `covers` of some question.
Return `event`: `formWritten`.

When the previous visit was sent back, change only what the reason names.

Done when one form holds a question for every open gap, each with options and a suggested default,
and no two questions ask the same thing.
