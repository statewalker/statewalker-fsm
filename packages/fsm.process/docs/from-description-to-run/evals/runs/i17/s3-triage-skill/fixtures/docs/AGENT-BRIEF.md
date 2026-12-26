# Writing an agent brief

An agent brief is a comment an AFK agent can act on without asking anything. It survives code changes: name behaviours and domain terms, not line numbers.

Use exactly these sections, in this order:

## Summary
One or two sentences: what to change and why.

## Current behaviour
What happens now; for a bug, the reproduction and the code path when verification confirmed it.

## Desired behaviour
What should happen instead, in the domain's terms (GLOSSARY.md).

## Acceptance criteria
A bullet list of checkable statements, each one a test someone could write.

## Out of scope
What the agent must not change.

For a pull request, the brief says what the agent should do next on the diff.
