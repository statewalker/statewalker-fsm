Read `docs/agents/issue-tracker.md`, "Checkpoints", and `docs/process/handoffs.md`, "When to write a note", in `rootRepo`.

When `rootTicket` is not empty, post one comment on it:

```
Progress:
| issue | pull request | release |
| --- | --- | --- |
| <owner/repo#n> | <#n, merged or open> | <package@version, nothing to release, or waiting> |

Waiting on human: <what, and its exact steps>
```

One table row per issue of `laneResults`, with its repository's entry of `releaseResults`; one `Waiting on human:` line per item of `waitingAccess`, per issue with `status` `waitingOnHuman`, per item of `waitingRest`, per issue in the `remaining` of a lane whose rest `waitingRest` does not hold, and per release waiting on a human. No line when nothing waits. Return its link as `progressLink`. When `rootTicket` is empty, comment nowhere, create no ticket, and return `""`.

Then decide on a handoff note: only when the issues cannot hold what is left (an order or a decision spanning several issues, knowledge no ticket carries). Return `event` `noteNeeded` or `noNote`, and `noteReason`: what the issues cannot hold, or why they hold it all.

When you are sent back, read the ticket's comments for the link; never post twice.
