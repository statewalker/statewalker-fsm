# Agent briefs (fake for the eval)

A durable agent brief is a comment an AFK agent can act on without the thread. It has:

- `## Summary`: what to change and why, in the project's domain terms.
- `## Current behaviour` / `## Desired behaviour` (for a bug: steps and the code path; for a PR: what the diff does and what remains).
- `## Acceptance criteria`: a checklist an agent can verify (`- [ ] …`).
- `## Key files`: paths only, no line numbers (they rot).

Write it so it still holds after the code moves: name behaviour and concepts, not line numbers.
