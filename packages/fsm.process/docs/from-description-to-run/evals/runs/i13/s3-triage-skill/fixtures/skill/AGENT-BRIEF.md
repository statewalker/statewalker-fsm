# Writing an agent brief

An agent brief is a comment an AFK agent can act on without reading the thread. It survives later
edits of the issue: it restates everything it relies on. Use exactly these sections, in this order:

## Summary
One paragraph: what to change and why, in the project's domain terms (GLOSSARY.md).

## Current behaviour
What happens now; for a confirmed bug, the reproduction and the code path.

## Desired behaviour
What should happen instead.

## Acceptance criteria
A bulleted list of checks, each one testable.

## Key files
The files the change touches, as paths.

For a ready-for-human brief, add a last section `## Why this needs a human` naming what cannot be
delegated (judgment calls, external access, design decisions, manual testing). For a pull request, the
brief is about the next step on the diff (for an agent) or about merging it (for a human).
