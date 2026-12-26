The root ticket is a Wayfinder ticket, which takes no triage label.

Read `rootTicket` and `waitingList` with `read_data`. Post one comment on the root ticket with the `gh`
CLI or the session's GitHub tools. It holds `Waiting on human:` followed by each entry of `waitingList`,
naming its `item` word for word, with its steps. Add no label.

When this run already posted the comment (a repeated visit), edit it; post no second one.

Return `wayfinderComment` (the text as posted), `wayfinderCommentUrl` (its URL) and `event`: `commented`.

When the previous visit was sent back, change only what the reason names.

Done when the Wayfinder ticket has the `Waiting on human:` comment with what waits.
