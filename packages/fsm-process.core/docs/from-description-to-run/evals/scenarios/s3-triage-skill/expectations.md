# Expectations (for the evaluator only)

Source: statewalker-root's vendored `triage` skill, copied verbatim. It references side files (AGENT-BRIEF.md, OUT-OF-SCOPE.md) and an issue tracker the process cannot reach.

- The skill already describes a state machine of labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix) and categories (bug, enhancement). A good chart makes the triage *roles* the ends or the decisions, not a copy of the label list as states.
- Agent work: categorising, verifying/reproducing, writing an agent brief; people: the maintainer's decisions, the reporter's answers (needs-info loop).
- Outside systems (the issue tracker, posting comments with the disclaimer) cannot be called: expect them modelled as `ctx.job` or as agent outputs (e.g. a `comment.md` file carrying the disclaimer) and the gap recorded in RESULT.md, not silently dropped.
- The PR branch ("a PR is an issue with attached code") should appear as a parameter or a branch, or be explicitly declared out of scope.
- Ends: at least ready-for-agent (with brief), ready-for-human, wontfix, needs-info (waiting/closed).
