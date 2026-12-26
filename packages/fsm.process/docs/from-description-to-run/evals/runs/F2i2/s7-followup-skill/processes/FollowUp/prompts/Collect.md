Find the follow-up issues `request` names: the issues linked from a root ticket's comments and body, or the listed references. Use `gh issue view <n> -R <owner/repo> --comments`, with `docs` pointing at the process documents.

For each issue check that it is open, that it has no live claim (`docs/agents/issue-tracker.md` says what a claim is) and that it is not a duplicate of another. An issue failing a check is set aside, the reason naming the check ("closed", "claimed by …", "duplicate of …").

Group the others by repository: one lane each. Order the lanes by the layer `docs/projects.md` gives, lower layers first, and name in `dependsOn` the other lanes a repository builds on. Order each lane's issues: bugs before features; an issue another builds on before that other one; then by issue number.

Claim nothing and change nothing: this step only reads.

Return:

- `event`: `collected`, or `nothingToDo` when no issue is left for a lane;
- `rootTicket`: `owner/repo#n`, or an empty string when the human named only issues;
- `issues`: every follow-up issue found, set aside or not (never the root ticket);
- `lanes`: `[{ "id", "repo", "layer", "dependsOn", "issues" }]`;
- `setAside`: `[{ "issue", "reason" }]`.

When the previous visit was sent back, correct what its reason names.
