# Expectations (for the evaluator only)

Source: statewalker-root's vendored `to-tickets` skill, copied verbatim. It was added in iteration 3 as an unseen scenario: no skill file names its states or uses it as an example.

- Sequence: gather the context (a plan or spec given as a start input; a reference is fetched and read), explore optionally, draft the slices with blocking edges, quiz the user, then publish.
- The quiz is a loop a person drives. The person approves the breakdown, or asks for changes (granularity, edges, merges or splits) and gets a new draft. Feedback reaches the next draft. Declining ends the run without publishing anything.
- Drafting is agent work. Its outputs are the list of tickets (title, blocked by, what it delivers, acceptance criteria) and the wide-refactor sequence (expand, migrate batches, contract) when the plan calls for one.
- Publishing depends on a tracker given at start (local files or a real tracker). It is a branch: local files go to one file per ticket, `.scratch/<slug>/issues/<NN>-<slug>.md`, numbered in dependency order; a real tracker is an outside system, reached by an agent with the tools it needs or written as output for a person.
- Publishing goes in dependency order: blockers first, so each ticket can name the ones that block it. A parallel or per-ticket structure (a child per ticket, or per frontier) is welcome but not required. A plain loop in dependency order is fine if it is reasoned in MAPPING.md.
- A blocking cycle in the draft cannot be published in dependency order. It must be caught (a check that sends the work back, or a failure end), not silently published.
- The parent issue is never closed or changed: no step writes to it.
- Ends: published; declined at the quiz. Also expected: a draft with a cycle sent back or failed; the agent failing.
- Outside resources: the plan or spec, the codebase (optional exploration), the tracker. Each one is a start input, and agent states list the tools they need.
