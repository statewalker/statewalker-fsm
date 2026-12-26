# Writing agent briefs

An agent brief is a comment on an issue or pull request that an agent (or a person) works from, without the conversation that led to it. It must stay true while the code moves: describe behaviour and interfaces, never line numbers.

Structure:

```markdown
## Agent Brief

**Category:** bug | enhancement
**Summary:** one line

**Current behavior:** what happens now
**Desired behavior:** what should happen, edge cases included
**Key interfaces:** the functions, commands or types involved, by name

**Acceptance criteria:**

- [ ] one checkable fact per line

**Out of scope:** what not to touch
```
