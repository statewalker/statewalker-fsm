# Triage

**An LLM through a CLI agent that asks the user.** Classify is an agent state whose tools include
the engine's `ask`: when the report does not say which component is affected, the agent asks the
reporter, and the question opens as a request on Classify (`agent-ask-1`) like any other form. The
agent goes on with the answer and submits `severity` and `component`; the run ends on the severity.

- **Report** asks for the issue (`issue`: a summary and the customer).
- **Classify** is the agent: `ask` (served over MCP to a CLI agent) and `read_data`.

## How to run it

From `packages/fsm.process`:

```sh
pnpm example Triage                        # the scripted stand-in (scripted/classify.ts) plays the agent
pnpm example Triage --agent claude         # Claude Code
pnpm example Triage --answers --fake codex # no model: the fake CLI as `codex`
```

In statewalker-platform's examples application (its processes application,
[apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes), on this library),
start **Triage** from the library and answer its
requests in the run's view. Its engine plays the scripted stand-in, which asks the
same question.

## What the user sees

```
── What went wrong? (questions)
Summary (text, required): Invoices show the wrong total
Customer (text): ACME
── Which component is affected? (questions)
Component (1) billing  2) search  3) login, required): 1
run r1: ended (high)
```
