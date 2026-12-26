# Writing agent briefs

An agent brief is the comment an agent works from when an item is `ready-for-agent`. The agent may pick it up weeks later, so the brief must stay true while files move: describe behavior and interfaces, never line numbers.

Use this structure:

```markdown
## Agent Brief

**Category:** bug or enhancement
**Summary:** one line

**Current behavior:** what happens now
**Desired behavior:** what should happen instead, edge cases included
**Key interfaces:** the functions, types or commands that change

**Acceptance criteria:**

- [ ] a specific criterion that can be tested

**Out of scope:** what must not change
```
