# Agent briefs

An agent brief is the comment an agent works from, with no one to ask. The issue is context; the brief is the
contract. It must stay true while the code moves: name behaviours, interfaces and types, not line numbers.

```markdown
## Agent Brief

**Category:** bug / enhancement
**Summary:** one line

**Current behavior:** what happens now

**Desired behavior:** what should happen, edge cases included

**Key interfaces:** the functions, types or options that change, by name

**Acceptance criteria:**

- [ ] a specific criterion that can be tested

**Out of scope:** what not to touch
```

For work a human must do, keep the same structure and add a line `**Why a human:**` with the reason it cannot be
delegated. For a pull request, the brief says what remains to be done on the diff.
