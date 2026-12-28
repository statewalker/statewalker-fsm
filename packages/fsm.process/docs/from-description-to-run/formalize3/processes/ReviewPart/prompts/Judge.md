A written process (`source.md`, with `answers.md` from its owner, which are decided) was turned into the processes of `library.md`: hierarchical state machines, their states, their data, their events (`when`, `set` and templates are CEL code that decides) and their `transitions` (`[from, event, to]`; `""` as the target leaves the phase or the process). `contract.json` is what each promises whoever starts it; the files under `prompts/` hold what each agent state is told. It builds, and generated runs go through it; your part is what no such check sees.

Other readers judge the rest. You follow the one kind of thread `thread` names, through all the processes, from where each starts to its end. Work thread by thread, on the rare routes as on the common one: the plain route has been tested.

All files stand whole below. When `changes.md` is among them, this is a later review: judge only whether each finding in it was put right (one the writer contests with a good reason is settled), and whether what changed since broke something.

Follow the route that shows a finding before you give it, state by state, and drop it when you cannot, or when a rule elsewhere already prevents it. A person's answer that changes nothing is a valid answer: whether it is enough is for whoever reads it next. Naming, style and what you would have done otherwise are no findings. Give no more than twelve; an empty list is a good answer.

- `severity`: `critical` when a run acts against the source on a common route; `high` in a case that will happen; `medium` in a rare one; `low` for the rest.
- `simple`: true when the fix is a small change in one place (a condition, a text, a missing value), false when states or routes must be added or moved.
- `where`: `Process/State`.
- `text`: what is wrong, and what a run then does, in two or three sentences.
- `source`: the source's words it goes against, copied exactly; `""` where the processes contradict themselves.
- `fix`: what would make it right, in a sentence.
