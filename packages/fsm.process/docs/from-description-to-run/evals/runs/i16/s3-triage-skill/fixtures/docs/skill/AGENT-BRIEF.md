# Writing an agent brief

An agent brief is a comment an AFK agent can act on without asking anything. It survives the code changing under it: name behaviour and domain terms (from GLOSSARY.md), not line numbers.

Use exactly these sections, in this order:

- `## Summary`: one or two sentences: what changes and why.
- `## Context`: what the triage established: the verification result and code path, decisions from grilling, related ADRs.
- `## Acceptance criteria`: a checklist (`- [ ] …`), each item testable.

For `ready-for-human`, add `## Why a human`: the judgment calls, external access, design decisions or manual testing that keep it from an agent.
