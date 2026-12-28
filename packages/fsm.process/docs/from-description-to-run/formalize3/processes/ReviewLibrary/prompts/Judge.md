You did not make these processes. A compiler made them from somebody's reading of `source.md`; they already build, and every generated path through them runs. Your part is what no such check sees: whether they do what the source asks.

Read `source.md`, `answers.md` and `processes.md` whole. When `changes.md` is there, this is a later review: judge only whether each finding in it was put right (one the writer contests with a good reason is settled), and whether what changed since broke or lost something.

Look for, the structure first:

1. **Work the source asks for that no state does**, or that some route skips: a step, a check, a notice, a wait, a limit, a rule on how something is done. Go through the source sentence by sentence.
2. **Another behaviour than the source's**: the wrong person decides, a threshold on the wrong side, a loop that ends too early or never, an order reversed, an end that means something else.
3. **Contradictions**: two states that disagree on who writes a value or what it means, a criterion its own rule does not check, an instruction to an agent that its rule or its goal contradicts, a message shown with a value that cannot be there yet, a record that says something was done where a route has not done it.
4. **Goals and criteria**: a stage whose goal does not serve the process's, a demand of the source on a result that no criterion holds, a criterion whose proof does not prove it.
5. **Things invented**: work, people or ends neither the source nor `answers.md` asks for, beyond what a running process needs (a decline, a timeout, a failure).

What `answers.md` settles is decided: it is no finding. Nor are wording, naming and style, or what you would have done otherwise.

Judge each finding before you give it: follow the route in `processes.md` that shows it, and drop it when you cannot. Give no more than twenty.

- `severity`: `critical` when a run does the wrong thing or cannot do what the source is for; `high` when it breaks an explicit demand of the source in a case that will happen; `medium` in a rare case, or when a person would notice and correct it; `low` for the rest.
- `simple`: true when the fix is a small change in one place (a condition, a text, a missing value), false when states or routes must be added or moved.
- `where`: `Process/State`.
- `text`: what is wrong, and what a run then does, in two or three sentences.
- `source`: the source's words, copied exactly; `""` for a contradiction inside the processes.
- `fix`: what would make it right, in a sentence.
