# Writing agent briefs (fake for the eval runs)

An agent brief is a comment that lets an AFK agent do the work without asking anything. It survives
code changes: name behaviour and domain terms (GLOSSARY.md), not line numbers.

Sections, in this order:

## Summary
One or two sentences: what is wrong or wanted.

## Current behaviour
What happens now, with the verified reproduction or code path.

## Desired behaviour
What should happen, as observable facts.

## Acceptance criteria
A checklist the agent can verify (tests to add, commands to run).

## Out of scope
What not to touch.

For a `ready-for-human` brief, add `## Why this needs a human` (judgment calls, external access,
design decisions, manual testing).
