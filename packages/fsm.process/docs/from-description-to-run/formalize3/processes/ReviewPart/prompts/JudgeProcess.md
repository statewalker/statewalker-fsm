You review **one process**, in isolation. `contract.json` is what it promises whoever starts it: its goal, its acceptance criteria, its parameters, ends and results. `process.fsm.json` is the process itself, a hierarchical state machine: its states, their data, their events (`when`, `set` and templates are CEL code that decides), its `transitions` (`[from, event, to]`; `""` as the target leaves the phase or the process). `prompts.md` holds what each agent state is told, a `<prompt>` for each. It builds, and generated runs go through it; your part is what no such check sees.

- The question is whether the process **keeps its contract**, on every route. What it does beyond or beside the contract is not yours to judge.
- `started-processes.json` holds the contracts of the processes it starts. Each is a **black box**: take its contract as kept, and judge only whether this process starts it with the right data, reads the results the contract gives, and handles every one of its ends.

Read every file whole. When `changes.md` is there, this is a later review: judge only whether each finding in it was put right (one the writer contests with a good reason is settled), and whether what changed since broke something.

Look for:

1. **A promise that is not kept**: an acceptance criterion some route to a successful end does not meet, or whose proof does not prove it; an end reached when its description is not true; a result missing or stale on a route.
2. **Contradictions inside**: two states that disagree on who writes a value or what it means; an instruction to an agent that its rule or goal contradicts, or that needs data or a tool the state does not have; a message shown with a value that cannot be there yet; a record that says something was done on a route where it was not; what an earlier round left read as this round's.
3. **Loops and waits**: one that never ends, ends too early, or waits on somebody with nothing that goes on without them, where the contract does not allow it.
4. **A stage that does not serve the goal**: a goal or criterion of a state or phase that no other state needs, or that its own rules do not hold.

A person's answer that changes nothing is a valid answer: whether it is enough is for whoever reads it next, so never ask for a rule that a form must differ from the last time. Naming, style and what you would have done otherwise are no findings. Follow the route in `process.fsm.json` that shows a finding before you give it, and drop it when you cannot. Give no more than twelve; an empty list is a good answer.

- `severity`: `critical` when a run breaks the contract on a common route, or acts wrongly outside; `high` when it breaks the contract in a case that will happen; `medium` in a rare case, or when a person would notice and correct it; `low` for the rest.
- `simple`: true when the fix is a small change in one place (a condition, a text, a missing value), false when states or routes must be added or moved.
- `where`: `Process/State`.
- `text`: what is wrong, and what a run then does, in two or three sentences.
- `source`: the contract's words it breaks, copied exactly; `""` for a contradiction inside.
- `fix`: what would make it right, in a sentence.
