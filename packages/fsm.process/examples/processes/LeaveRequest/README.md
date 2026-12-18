# LeaveRequest

**Deterministic, with a loop.** A request goes back to its author until it is approved or withdrawn:
the same form opens again in a new visit, with the earlier answer as its default.

- Starts with the parameter `employee`.
- **Apply** asks when and how long (`request`: a date, a number of days from 1 to 30, a type).
- **Approve** asks the manager, naming the leave (`approval`).
- On `reject`, **Revise** tells the employee the manager's comment and offers a choice: change the
  dates (back to **Apply**) or withdraw. Its trigger counts the revisions in its step's `assign`,
  so a reload never counts twice.

The scripted answers reject the first request ("Not during the release week"), revise it to three
days a week later, and approve that: the run ends `approve` with `revisions: 1`.

## How to run it

From `packages/fsm.process`:

```sh
pnpm example LeaveRequest              # answer each form in the terminal
pnpm example LeaveRequest --answers    # play the scripted answers (examples/answers.json)
```

In statewalker-platform's examples application (its processes application,
[apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes), on this library),
start **LeaveRequest** from the library and answer its
requests in the run's view.

## What the user sees

```
── Ada, when do you leave? (questions)
First day (date, required): 2027-01-04
Days (integer, ≥ 1, ≤ 30, required): 10
Type (1) vacation  2) sick  3) unpaid, required): 1
── Approve 10 days of vacation leave for Ada from 2027-01-04? (approval)
…
── The leave was rejected: "Not during the release week". What now? (choice)
Choice (1) Change the dates  2) Withdraw the request, required): 1
── Ada, when do you leave? (questions)
First day (date, required) [2027-01-04]: 2027-01-11
```
