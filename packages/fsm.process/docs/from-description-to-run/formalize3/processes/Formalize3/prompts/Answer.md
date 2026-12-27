The process's owner answered questions about the source: yours (the model's `questions`), and some the completeness check raised about your model. The questions are in `questions.json`, the answers in the input `answers`, by question id. For a question left without an answer, your `default` stands.

1. Record each answer in the model's `answers` (`id`, `question`, `answer`, `kind`, and `applied`: where the model carries it).
2. Change `model.json` wherever an answer differs from what you built, and drop a departure an answer settles.
3. Run `node kit/check.mjs` until it prints `model: ok`: each finding it prints is one line, `[id] what is wrong`: fix its cause, not the wording that triggered it, and put one you judge wrong in the model's `departures` with `finding: "<id>"` and why.
