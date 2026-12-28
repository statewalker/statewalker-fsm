# Work with people, silence and interruptions: plain skill against state machine

The comparison of large skills ([large-skills](../large-skills/README.md) on its branch) gave the plain skill the better result for less money, on tasks one agent does in one sitting. This one asks the other half: a process with several people, deadlines, limits, refusals and waits of hours to weeks, whose session is lost on the way.

**Written before the first run:** this file and `cases.json`, with the facts each case is judged by.

## The two sides

- **skill**: one agent session with the written process and what its owner settled (the same questions and answers the state machine was made from). Each time it runs it says whom to write to, whether to be woken later, and whether the process has ended; then it rests. It reads and writes files in its folder. It keeps its conversation until the session is lost; then a new one gets the skill, the folder and the log of all messages sent and received.
- **machine**: the process library compiled from the same text (`runs/r3`), run by the engine with real agents for its agent states. When the session is lost, the host stops and another opens the run from its files.

The same model tier plays every agent on both sides. Both run on one simulated clock: a reply comes after the minutes its person takes, and nothing else moves time.

**The people** are played for both sides alike by one model that holds the case's script: who answers, when, and what they say. The state machine's forms are answered by filling their fields.

**In the skill's favour:** it is woken when it asks for it, which a plain session cannot do by itself, and it gets a complete log of messages after a loss.

**In the machine's favour:** its people get forms with fixed choices.

## What is measured

- **facts held**: each case has facts the text and its owner settle, `cases.json`. A blind judge reads a neutral log (time, sender, receiver, words, files, end) and says of each fact held or broken, with the line that shows it; and lists any other act against the text.
- **cost and time of the agents**, without the people's and the judge's; **turns**.

Two runs of each case on each side. A difference of one fact is noise.
