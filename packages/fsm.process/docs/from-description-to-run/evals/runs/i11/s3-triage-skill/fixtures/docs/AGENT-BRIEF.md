# Agent briefs

An agent brief is a comment on an issue or PR that lets an agent working away from keyboard (AFK) take the next step without asking anyone. Write it to last: name domain concepts from the glossary and files by path, not line numbers, and quote the reporter only where the wording matters.

A brief has these sections, in this order, each a `##` heading:

- `## Summary`: one or two sentences: what is asked and why.
- `## Current behaviour`: what happens now, with the verification result and its code path when there is one.
- `## Desired behaviour`: what should happen instead.
- `## Acceptance criteria`: a checklist (`- [ ]`) a reviewer can tick.
- `## Out of scope`: what the agent must not change.

For a PR, the brief says what the agent should do next on the diff (finish, test, rebase), and the acceptance criteria are about the diff.

A `ready-for-human` comment has the same sections plus `## Why this needs a human`: the judgment calls, external access, design decisions or manual testing that keep it from an agent (for a PR: that a human must review and merge it).
