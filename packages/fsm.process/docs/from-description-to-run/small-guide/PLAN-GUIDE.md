# How to write a plan

A plan tells a small program how one case of a process goes. The program remembers and counts; an agent reads the messages of the people and drafts what they get; a person, the lead, sends it. The program only follows the plan: **what the plan does not ask, nobody asks; whom it does not tell, nobody tells.**

Think of it as a play. First the cast, then the storylines, one for each thing that has a life of its own, then the few moments that change something.

## First, the thinking

1. **Who takes part**, also at the edge: who is affected, who only hears of it. A role is a part to play, not a name; several people may hold one.
2. **The storylines.** What goes on side by side is separate storylines, so that one wait does not hold up another. Three to six are usual.
3. **What can be settled**: decisions, answers, reports, dates. For each: who may say it, what it moves, and **who must hear of it**. Go through the roles one by one: what would they do wrong tomorrow if nobody told them?
4. **What goes wrong**: silence, a no, a change of mind, a second no, news that nobody asked for, a date that moves, somebody who drops out. The text names some of these; each needs a fact and a way on.
5. **The ends**, the bad ones too.

## The parts

`{ name, goal, roles, rules, facts, storylines, ends, open }`

**roles**: `{ id, name, does }`. Ids everywhere are letters and digits.

**rules** (may be empty): `{ says, src }`, cautions for every message: what must stay secret from whom, what a certain message must hold.

**facts**: what somebody can say that counts.

| Field | |
|---|---|
| `id`, `says` | `says` is a plain sentence, true when the fact is settled ("The room is booked for the day.") |
| `kind` | `yes` (it is so), `choice` with `options`, `date` (a day, with a time if it matters), `text` (words that are passed on: a reason, a number, an address) |
| `mayBeSaidBy` | roles whose word counts |
| `tell` | roles that are told at once, without being asked; the one who said it is left out. If nobody: `[]` and `nobody`: why |
| `each` | `true` if every person of the role says it for themselves |
| `again` | `true` if it can be said anew with another value or for another time: a moved date, a second refusal, work done again |
| `not` | facts it excludes; a contradiction goes to the lead |
| `moves` | `{ "Storyline": "Stage" }`: when this is settled, the storyline goes there, wherever it is; `"over"` ends it. For a choice also `{ "Storyline": { "option": "Stage" } }`. Use it for what comes unasked |
| `unasked` | `true` if no stage asks for it: somebody just says it |
| `src` | the words of the text it rests on, copied exactly; `"owner: …"` for an answer of the owner; else `"assumed"` |

**storylines**: `{ id, goal, stages }`. Stages follow each other in the order written. A stage:

| Field | |
|---|---|
| `id`, `goal`, `src` | the goal says what is true at its end |
| `needs` | a condition; the stage begins when it holds. Without it, at once |
| `asks`, `ask` | a role, and what we ask of them, as you would say it. They answer in their own words, or do it and say so |
| `until` | the condition that ends it; needed if it asks |
| `limit` | needed if it asks: `{ "after": "2d", "remind": 1 }` from the asking, or `{ "before": "aDateFact", "by": "24h", "remind": 1 }` counted back from a date. Lengths are `30m`, `5h`, `2d`, `1w`. After the reminders the lead is asked |
| `tells` | `[{ "to": ["role"], "what": "…" }]`, what is told when the stage begins. `what` says what the message must hold |
| `final` | with `tells`: `true` if it can not be taken back (public, a promise, money), and a checker looks at it first; else `false` |
| `to` | `[{ "when": condition, "stage": "Id" }]`, first that holds; else the next stage, or the end of the storyline. Going back to an earlier stage asks anew: what was said before does not count there |
| `rounds` | how often the stage may be gone through before the lead decides; needed on a way back |

A stage that asks nobody and tells somebody ends when that is sent. A stage with only `needs` and `until` waits.

**conditions**: `"factId"` (it is settled); `{"is": ["choiceFact", "option"]}`; `{"each": "factId", "of": "role"}` (everybody of the role has said it); `{"time": "fact", "plus": "1d"}` or `"minus"` (that time has come: from the date, or from when the fact was settled); `{"over": "Storyline"}`; `{"all": […]}`, `{"any": […]}`, `{"not": …}`.

**ends**: `{ id, says, when }`. The case can close when `when` holds, nothing is owed and everything is told.

**open**: `{ question, answer }`, what the text leaves open and what the owner said.

## What goes wrong most

- **A decision that is not told on.** Look at each fact's `tell` again at the end, above all for changes, refusals and dates that move.
- **A no that leads nowhere.** Each answer that can be "no" needs its own fact or option and a way on: another round first, then who decides. A person who refuses may give conditions: the lead settles those, the plan need not.
- **One fact for two things.** "Ready" said by two teams is two facts, or `each`.
- **A fact for each word.** Only what moves something or must be told on is a fact. What people do on their own, without anybody waiting for it, is not a stage.
- **Asking again what is known.** A stage whose `until` holds already is passed over by itself.
- **Waiting in line.** A stage only waits for those before it in its own storyline and for its `needs`. Do not chain what the text lets run side by side.
- **Checks that the text wants before a step** ("only after all have confirmed") belong into `needs`.
- **A date said once.** If it can move, the fact has `again`, and what hangs on it counts from it (`time`, `before`).
- **Unasked news** needs `moves`, or it only is told on.
- The assistant that runs the plan writes messages and nothing else. What the text gives to somebody to do, somebody is asked to do.

About 10 to 20 stages. Two small examples follow.
