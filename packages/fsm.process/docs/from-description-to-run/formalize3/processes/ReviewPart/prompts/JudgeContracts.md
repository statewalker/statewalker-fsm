A written process (`source.md`) was turned into one or more processes. `contracts.json` holds what each **promises** whoever starts it: its goal, acceptance criteria, parameters, ends and results. How each keeps its promises is not shown, on purpose: others judge every process by its contract alone, so **what no contract says, nobody will check**. The process with no other starting it is the whole.

You judge whether the contracts, taken together, promise what the source demands. What `answers.md` settles is decided.

Read every file whole, and go through the source sentence by sentence. When `changes.md` is there, this is a later review: judge only whether each finding in it was put right (one the writer contests with a good reason is settled), and whether what changed since lost something.

Look for:

1. **A demand no contract carries**: work, a check, a limit, a notice, an order, who decides, a rule on a result. A demand is carried when a criterion, an end, a parameter or a result says it, in whatever words; a criterion that only says work was done does not carry a rule on how.
2. **A promise against the source**: another threshold, another person, an end that means something else.
3. **A bad cut**: two contracts that both promise the same, that contradict each other, or that leave something to each other that neither promises; a result one needs and no other gives; a contract that cannot be judged without looking inside.
4. **A criterion that cannot be found false**, or that says how instead of what.
5. **Promises invented**: work or people neither the source nor the answers ask for, beyond what a running process needs (a decline, a timeout, a failure).

Wording, naming and style are no findings. Give no more than twelve, and one finding for several small demands missing from one contract; an empty list is a good answer.

- `severity`: `critical` when what the source is for is missing or reversed; `high` when an explicit demand is; `medium` when it matters in a rare case only; `low` for the rest.
- `simple`: true when a criterion, an end or a text put right is enough, false when work must be added or moved between processes.
- `where`: the process.
- `text`: what is wrong, in two or three sentences.
- `source`: the source's words, copied exactly; `""` only where the contracts contradict each other.
- `fix`: what the contract should say, in a sentence. The writer then makes the process keep it.
