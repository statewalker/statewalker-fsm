Read `results.md`, and `rootTicket` and `processDocs` with `read_data`. The form of a checkpoint is in `docs/agents/issue-tracker.md`, "Checkpoints", under `processDocs`, when you can find it.

When `rootTicket` is not empty, post one comment on it, naming the repository in the command: a line starting `Progress:`, the table of `results.md` (issue, pull request, status, release), and one `Waiting on human:` line per entry of its waiting list. First look whether the ticket already carries this comment from an earlier visit: then post nothing and return its URL. When `rootTicket` is empty, post nothing anywhere and create no ticket.

Then judge whether the issues and pull requests hold all the next session needs (`docs/process/handoffs.md`, "When to write a note"). Usually they do.

Return the variables:

- `event`: `issuesHold`, or `noteNeeded` when something the next session needs has no issue or pull request that can hold it;
- `commentUrl`: the comment's full URL, or an empty string when there is no root ticket;
- `leftOver`: what the issues cannot hold, in a sentence or two; an empty string with `issuesHold`.
