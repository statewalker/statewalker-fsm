# Expectations (for the evaluator only)

Source: statewalker-root's vendored `code-review` skill, copied verbatim.

- Sequence: pin the fixed point (ask the user when absent; fail early on a bad ref or empty diff), find the spec (ask when absent; "no spec" is allowed), find the standards sources, run two reviews in parallel, aggregate side by side.
- Parallelism: the Standards and Spec reviews must run as two children at once (spawned sub-processes or one child process spawned twice with an axis parameter), each an agent state with its own prompt; the smell baseline must reach the Standards child (prompt or input).
- Skipping the Spec review when no spec exists must be a branch (the parent spawns one child, or the Spec child ends immediately with "no spec available").
- Aggregation does not merge or rerank: the report keeps two sections.
- Reading git requires a job or an agent with Bash/Read tools; expect it to be declared, not assumed.
- Ends: report written; failed early on a bad fixed point.
- Also ends (added after iteration 1): an empty diff stops early; no spec → Spec review skipped; asking for a missing spec is a loop until given or declined.
- The repository under review is an outside resource: it must be a start input (path) used by the agent prompts and stand-ins, since an agent works in an empty folder holding only the run's files.
