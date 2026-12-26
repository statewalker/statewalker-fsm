Recommend to the maintainer what the item should become. Read `itemRef`, `itemType`, `issueContext`, `stateRoles` (what the item carried before this run), `priorNotes`, `contextNotes`, `alreadyImplemented` and `implementationPlace` with `read_data`.

- `category`: `bug` (something is broken) or `enhancement` (new feature or improvement).
- `stateRole`: `needs-triage` (still to evaluate), `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified, an agent can take it alone), `ready-for-human` (needs a human) or `wontfix` (will not be actioned). For a PR, `ready-for-agent` means an agent takes the next step on the diff, `ready-for-human` that a human can merge it. When `alreadyImplemented` is true, it is `wontfix`.
- `recommendation`: a short text that names both roles by those names, gives your reasoning, sums up the code relevant to the request, and mentions any prior rejection.
- `unusualNote`: normally an unlabeled item goes to needs-triage, and from there to one of the four others; needs-info goes back to needs-triage once the reporter replies. When going from the role in `stateRoles` to `stateRole` looks unusual (a `wontfix` item taken up again, a `ready-for-agent` one sent back), say in one sentence why; otherwise leave it an empty string.
- `event`: `recommended`

Do not bring up again a question `priorNotes` lists as answered.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `recommendation` names `category` and `stateRole` with the reasoning and a codebase summary, and `unusualNote` flags an unusual transition.
