The maintainer typed this after `/triage`. Map it to one kind:

- `attention`: "Show me anything that needs my attention"
- `item`: "Let's look at #42" (an issue or PR)
- `override`: "Move #42 to ready-for-agent" (set `target` to the canonical state role: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix)
- `ready`: "What's ready for agents to pick up?"

Resolve a bare `#42` to an issue or PR using the issue-tracker config. Use the canonical role names; if the label mapping is missing, say so and tell the user to run `/setup-matt-pocock-skills`.

When done, `intent` is returned.
