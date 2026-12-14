# Expense

**Deterministic.** Two forms in a row, no code but handlers that open forms and triggers that
read the answers: the smallest complete process with people in it.

- **Collect** asks for the expense (`details`: a title and an amount, both required).
- **Review** asks for an approval (`ok`, addressed to a person). The decision is the event the run
  ends on: `approve`, `reject`, or `declined` when the reviewer declines the request.

## How to run it

From `packages/fsm-process.core`:

```sh
pnpm example Expense              # answer each form in the terminal
pnpm example Expense --answers    # play the scripted answers (examples/answers.json)
```

In the explorer app (`apps/fsm-process-explorer`, built with this library: `pnpm dev --library
../../packages/fsm-process.core/examples/processes`), start **Expense** from the library and answer
its requests in the run's Requests panel.

## What the user sees

```
── Describe the expense (questions)
Title (text, required): Taxi to the airport
Amount (number, ≥ 0, required): 42
── Approve it? (approval)
Decision (1) approve  2) reject, required): 1
Comment (text):
run r1: ended (approve)
```
