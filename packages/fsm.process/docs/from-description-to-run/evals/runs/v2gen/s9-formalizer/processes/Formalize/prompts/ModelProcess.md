Read `source.md` and `inventory.json` whole with `Read`, and the variables `workFolder` and `ownerNotes` with `read_data`.

Write `model.json`, an object of five arrays:
- `states`: what is true of an entity at each moment (`name`, `entity`, `from`, `to`);
- `events`: what moves it: a person's decision, an agent's result, a value crossing a limit, a time running out (`name`, `fromState`, `toState`, `from`, `to`);
- `ends`: the ends the process can reach (`name`, `from`, `to`);
- `loops`: a step done again after it is sent back (`name`, `states`, then `limit` when the source gives one, else `gap`);
- `gaps`: one sentence each, a string.

On a state, event or end, `from` and `to` are the first and last line of `source.md` that says it. Invent nothing: a point the source does not say is a gap, not a state or a rule. That includes two places that contradict each other, a decision or a failure whose outcome is not said, and every loop with no limit. A loop's `gap` repeats, word for word, the entry of `gaps` asking for its limit. Word each gap so that the process owner can answer it without the model, naming the source lines.

When `ownerNotes` names a file, `Read` it. Its words are not the source: a point only the notes settle stays a gap, whose sentence ends with what the notes say.

Then copy the file with `cp model.json <workFolder>/model.json`.

Output `event`: `gapsFound` when `gaps` holds at least one entry, else `noGaps`.

After a send-back (`## How the previous visit ended`), change only what the reason names, then copy the file again.

Done when `model.json`, here and in the work folder, lists the states, events, ends and loops traced to the source, with every point the source does not say in `gaps`.
