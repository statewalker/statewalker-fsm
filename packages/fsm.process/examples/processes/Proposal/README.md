# Proposal

**No process code.** Every state of this process lists its events in the chart, each with a
condition in CEL (Common Expression Language), and the engine's built-in table trigger fires the
first one that holds. There is no `triggers/` folder and no `handlers/` folder: the only code is the
scripted stand-in of the agent (`scripted/draft.ts`), for runs without an agent CLI.

- **Draft** is an agent state. Its declared output `event` is typed by the engine as an enum of the
  table's events, so the agent names the event it claims; the table checks the evidence: a heading
  `## Risks` in `proposal.md` (`hasHeading`), a non-empty `risks` list, a positive integer
  `amount`. When nothing holds, the agent is sent back with the rule's `message` (`rounds`, at most
  three calls), then the process ends as `stuck`. `set` assigns `label` from the amount and the
  chart's `constants`.
- **Approve** is a form state: it declares the `review` ask and no handler, so the engine opens it;
  the table maps the answer to `approved`, `rejected` (its `reason`, the reviewer's comment, goes
  into the agent's next prompt) or `withdrawn`.
- **Route** is a decision over a parameter: `vars.amount > params.financeThreshold` (both
  integers) goes to `finance`, anything else is `direct`.

The scripted answers reject the first proposal ("Add the delivery cost.") and approve the second.
The stand-in's first proposal has no risks section, so the table sends it back once before the
first review: Draft runs three times in all.

## How to run it

From `packages/fsm.process`:

```sh
pnpm example Proposal                         # the scripted stand-in plays the agent
pnpm example Proposal --answers               # with the scripted answers
pnpm example Proposal --agent claude          # Claude Code
pnpm example Proposal --answers --fake codex  # no model: the fake CLI as `codex`
node scripts/cli.mjs validate examples/processes
```

## What the user sees

```
┌─ root/Approve/1/review
│ ▌ Approve the purchase proposal?
│ <ChoicePicker input_decision>
│ Comment: []
…
run r1: ended (finance)
```

The run's history shows the table's steps: `revise` (with the message as its reason), `drafted`,
`rejected` (reason "Add the delivery cost."), `drafted`, `approved`, `finance`.
