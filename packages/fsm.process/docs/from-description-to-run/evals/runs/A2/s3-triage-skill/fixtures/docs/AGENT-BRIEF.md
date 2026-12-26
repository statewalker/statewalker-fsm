# Writing agent briefs

An agent brief is the comment an agent works from when the item is `ready-for-agent`. It must stay true while the code moves: describe behaviour and interfaces, not line numbers or steps.

Use this structure:

```markdown
## Agent Brief

**Category:** bug or enhancement
**Summary:** one line

**Current behavior:** what happens now
**Desired behavior:** what should happen, odd cases included
**Key interfaces:** the functions, commands or types concerned, by name

**Acceptance criteria:**

- [ ] something that can be checked

**Out of scope:** what not to touch
```

For a pull request, the summary says what the next step on the attached diff is.
