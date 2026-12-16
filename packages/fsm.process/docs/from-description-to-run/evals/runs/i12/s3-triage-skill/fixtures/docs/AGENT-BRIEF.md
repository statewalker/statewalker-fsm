# AGENT-BRIEF: how to write durable agent briefs

An agent brief is a comment on the issue that an AFK agent can pick up without asking anyone. It must
survive refactors: describe behaviour and domain concepts, name files only as starting points.

Every brief has these sections, in this order:

## Summary
One paragraph: what is wrong or wanted, in domain terms.

## Current behavior
What happens now (for a bug: the reproduction and the code path the verification found).

## Desired behavior
What should happen instead.

## Key interfaces
The functions, commands or files the change touches (starting points, not a plan).

## Acceptance criteria
A checklist (`- [ ] …`) an agent can verify with a test or a command.

## Out of scope
What the change must not touch.

For a PR, the brief says what the next step on the diff is (finish, add tests, rebase).
For `ready-for-human`, the same structure plus a `## Why not delegated` section: judgment calls,
external access, design decisions or manual testing that keep it from an agent.
