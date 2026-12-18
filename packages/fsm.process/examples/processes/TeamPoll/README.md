# TeamPoll

**Sub-processes: a fan-out.** One child per voter, all asking at once; the parent waits for every
child and counts their ends.

- **Ask** asks the question and the voters (`setup`: names separated by commas).
- **Poll** spawns one **Ballot** per voter (`ballot-1`, `ballot-2`, …: fixed keys, so a reload starts
  no second ballot). Each Ballot asks its voter (`ballot`, a choice of yes, no, abstain) and ends
  on the answer. Poll's trigger watches `child:*`; once every ballot ended it assigns the `tally`
  and ends the poll `carried` (more yes than no) or `rejected`.

The children are instances `root.1`, `root.2`, `root.3`; the scripted answers address each ballot by
its instance (`root.2/Cast/ballot`), so Ada and Cy vote yes, Bob no: `carried`.

## How to run it

From `packages/fsm.process`:

```sh
pnpm example TeamPoll              # answer each form in the terminal
pnpm example TeamPoll --answers    # play the scripted answers (examples/answers.json)
```

In statewalker-platform's examples application (its processes application,
[apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes), on this library),
start **TeamPoll** from the library and answer its
requests in the run's view. The three ballots show at
once, one per child instance.

## What the user sees

```
── What do you ask, and whom? (questions)
Question (text, required): Ship the release on Friday?
Voters (text, required): Ada, Bob, Cy
── Ada: Ship the release on Friday? (choice)
Choice (1) Yes  2) No  3) Abstain, required): 1
── Bob: Ship the release on Friday? (choice)
…
run r1: ended (carried)
```
