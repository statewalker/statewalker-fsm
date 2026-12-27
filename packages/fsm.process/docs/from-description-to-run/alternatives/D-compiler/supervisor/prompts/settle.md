The owner's answers to your questions are in `answers.json` (`{ "answers": [ { "id", "answer", "kind" } ] }`; none when it is absent or empty).

Record each answer in `top.json`'s `answers` (`id`, `question`, `answer`, `kind`, `applied`: where the model carries it). Where an answer differs from the default you built on, change `top.json`, the contracts and `context.md`. Put the answers the parts need in `context.md`. Run the stubbed check again until `model: ok`. Reply with one line: what changed.
