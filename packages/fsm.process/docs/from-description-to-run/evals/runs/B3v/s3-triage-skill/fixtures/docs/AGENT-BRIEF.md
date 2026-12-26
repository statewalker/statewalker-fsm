# Writing an agent brief

An agent brief is the comment an agent works from alone, maybe weeks later. It must stay true when the code moves: name behaviour, types and commands, not line numbers.

Under the heading `## Agent Brief`:

- **Category**: bug or enhancement, and a one-line **Summary**.
- **Current behaviour**: what happens today. For a bug, the confirmed reproduction.
- **Desired behaviour**: what happens once it is done, edge cases included.
- **Key interfaces**: the functions, types and files the change goes through.
- **Acceptance criteria**: a checklist (`- [ ] …`), each item testable on its own.
- **Out of scope**: what not to change.

Leave out steps to follow: the agent finds its own way. Leave no open question: a request with one is not ready for an agent.
