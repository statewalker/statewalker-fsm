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

## Results

Two runs of each of the five cases on each side. Every run ended the way the text requires; no act against the text changed an outcome.

| | skill | machine |
|---|---|---|
| facts held | 92 of 98 | **97 of 98** |
| of them incident runbook | 45 of 48 | 47 of 48 |
| of them onboarding | 47 of 50 | **50 of 50** |
| other acts against the text | 8, none grave | 4, none grave |
| messages sent to people | 302 | **100** |
| cost of the agents, ten runs | $2.57 | **$0.37** |
| computing time, ten runs | 1741 s | **485 s** |

Playing the people cost $8.77 and judging $2.23, for both sides together.

**What the skill broke:** it wrote a diagnosis before anybody had acknowledged the alert (both runs of `i3-nobody`); took a repeated reason for a new one and so spent the last re-diagnosis; asked IT a day late to try the Mac again; left the laptop with IT and never asked for the Linux one; wrote and sent the welcome email although IT had never confirmed.

**What the machine broke:** the engineer chose "mitigate" and wrote beside it what they had already done. The form had a field for the choice only, so the words were lost, and are missing from the postmortem and from what the commander was told.

**What neither side's log shows well:** the machine ends an unanswered alert by writing `escalation.md` and the end `escalated`; no message tells the manager. The host has to do that, and the model does not say so.

**Losing the session** broke nothing on the machine's side. On the skill's side one slip came right at a loss: the new session took a repeated reason for a new one (`i1-wrong-twice`, run 2). The skill had the complete log of messages after every loss, which a plain session does not have by itself.

**The played people had a part in two of the skill's slips.** In `o1-all-goes-round`, run 2, they only acknowledged from the moment the skill left the script by telling Maya that no action was needed; in `i1-wrong-twice`, run 2, the engineer said the same reason twice. Real people might have put it right.

**Where the money goes:** the machine calls an agent only where there is something to judge: four times and twice in the incidents, never in onboarding, where people write the texts. The skill calls its agent at every reply and every wake, three to 63 times a run. Making a library costs $3 to $9 once; at the $0.22 a run saved here it pays back after about 13 to 43 runs.

**Limits:** two processes, written as processes with people in the first place, and both among those the formalizer was developed on. The facts were written before the runs, by the author of the formalizer. Five facts between the sides are six slips against one; with two runs a case that is a direction, not a rate.
