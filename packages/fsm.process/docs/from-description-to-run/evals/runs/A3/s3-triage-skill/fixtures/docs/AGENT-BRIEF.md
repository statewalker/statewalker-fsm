# Writing agent briefs

An agent brief is a comment on the issue (or pull request) that an agent working alone can act on weeks later. It is the contract: the rest of the thread is context.

- Durable: describe behavior, interfaces and types, not line numbers, which go stale. Naming a function or a file is fine.
- Complete: every decision made during triage is in it.
- Bounded: say what is out of scope.

Shape:

```markdown
## Agent Brief

**Category:** bug / enhancement
**Summary:** one line

**Current behavior:** what happens now
**Desired behavior:** what must happen, edge cases included

**Key interfaces:**

- the functions or types to change, and how

**Acceptance criteria:**

- [ ] a specific check that can be tested

**Out of scope:**

- what not to touch
```

For a pull request, the brief says what remains to be done on the diff.
