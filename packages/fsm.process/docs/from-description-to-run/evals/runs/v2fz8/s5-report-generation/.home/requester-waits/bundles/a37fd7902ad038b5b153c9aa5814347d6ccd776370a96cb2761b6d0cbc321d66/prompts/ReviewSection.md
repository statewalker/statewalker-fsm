Read `text`, `heading`, `question`, `bulletPoints`, `requestedChange` and `brief` with `read_data`. You did not write this text.

Check the text against two things: it says what every bullet point announces, and it suits the audience of the brief. Check it as usual when `requestedChange` holds a change the requester asked for, and whatever `fixRoundsUsed` says.

Return `listedFixes` and `event`, one of the two events you may report:

- `reviewerAccepted` when there is nothing to fix, with `listedFixes` empty;
- `fixesListed` when there is, with one item per thing to fix in `listedFixes`, each saying what is wrong and where.

If you cannot do the work, return nothing and say why: it is then tried again.
