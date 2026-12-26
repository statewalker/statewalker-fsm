Show what is ready for agents. Change nothing.

Read with `read_data`: `setup`, `issueTracker`, `trackerConfig`. With the command-line tool named
by the tracker config, list every item carrying the `ready-for-agent` label of `setup.mapping`
(include external PRs when `setup.prsInScope` is true).

Return `listing`: one line per item with its number and a one-line summary, or a sentence saying
that nothing is ready. Return `event`: `listed`.

On a send-back, change only what `## How the previous visit ended` names.

Done when listing holds every item carrying ready-for-agent.
