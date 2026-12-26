Something waits on a human. Read `rootTicket` (`gh issue view <n> --json labels,title,body,comments -R <owner/repo>`) and `docs/agents/issue-tracker.md` in `rootRepo` to see whether it is a Wayfinder ticket.

- Not a Wayfinder ticket: add the label `ready-for-human`. Return `wayfinder` false, `markedAs` `labelled`.
- A Wayfinder ticket takes no triage label: comment `Waiting on human: <the items, one line each, with their steps>` on it instead. Return `wayfinder` true, `markedAs` `commented`.

The items are what waits in `waitingAccess`, `laneResults` (issues with `status` `waitingOnHuman`, and `remaining`) and `releaseResults`. Do one of the two, once: when you are sent back, read the ticket first.
