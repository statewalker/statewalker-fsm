The maintainer asked to move an item to a state role directly. Trust them: plan it, do not argue it. Read `request`, `itemRef`, `itemType` and `targetRole` with `read_data`, and the item in the tracker. Change nothing in the tracker yet.

Return:

- `issueContext`: a Markdown record with the headings `## Body`, `## Comments` (all of them, with author and date), `## Labels`, `## Author` and `## Dates` (created, updated), and for a PR `## Diff` (the full diff). A part with nothing in it says so.
- `stateRoles`: the canonical state roles it carries now, all of them
- `category`: its category role; when it has none, or both, the one that fits, `bug` or `enhancement`
- `plan`: what will be done, for the maintainer to confirm:
  - the item (`itemRef` and its title);
  - the state roles removed, each by name, and `targetRole`, the one applied; the category role when it changes;
  - when the item carries several state roles, that they conflict and all are removed but `targetRole`;
  - the full text of the comment to be posted: for `needs-info` the triage notes with their questions, for `ready-for-human` the brief with why it can't be delegated, for `wontfix` the explanation; for `ready-for-agent` say that an agent brief is asked about next; for `needs-triage` say that a comment is posted only for partial progress;
  - for `wontfix`, that the item is closed; for a rejected enhancement also that a file is written to `.out-of-scope/`, with a question before it is pushed.
- `unusualNote`: why the transition looks unusual, in one sentence; an empty string when it is usual. Usual: from no role or `needs-triage` to any other, and from `needs-info` back to `needs-triage`. Skipping needs-triage because the maintainer names the role is not unusual by itself
- `wontfixReason`: for `wontfix`, `alreadyImplemented` (say in the plan where it lives; the code is in `checkout`), `rejectedBug` or `rejectedEnhancement`; an empty string for any other role
- `event`: `planned`

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `plan` names the item, every role removed, the role applied, the comment and the close, and `unusualNote` flags an unusual transition.
