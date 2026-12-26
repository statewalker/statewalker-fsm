The maintainer's words are in `rephrasedRequest` when it holds text, else in `request`. Read them loosely and take the route that reasonably fits:

| route | what they want | example |
| --- | --- | --- |
| `attention` | to see what needs attention | "Show me anything that needs my attention" |
| `readyList` | to see what agents can pick up | "What's ready for agents to pick up?" |
| `triage` | to look at one named issue or PR | "Let's look at #42" |
| `override` | to move one named item to a state | "Move #42 to ready-for-agent" |
| `unclear` | none of these | |

A named PR is taken whoever its author is. Only read: change nothing on the tracker.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`. Resolve a bare number to an issue or a PR as `trackerConfig.bareNumbers` says. If the tracker has no item of that number, return nothing and say so.

Return the variables:

- `route`: one bare word of the table.
- For `triage` and `override`: `itemNumber`, the bare number without `#` (`42`), and `itemType`, `issue` or `pr`.
- For `override`: `requestedState`, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` ("close it" is `wontfix`), and `requestedComment`, the comment they asked you to post, in their words, or `""`.

When a check sent the work back (`How the previous visit ended`), correct only what it names.
