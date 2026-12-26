Read `item.md` and `context.md`, and recommend to the maintainer one category role and one state role. State only what these files hold.

The states: `needs-triage` (still to evaluate), `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified for an agent working alone), `ready-for-human` (needs a human), `wontfix` (will not be actioned). For a pull request, `ready-for-agent` means an agent takes the next step on the diff, and `ready-for-human` that a human can merge it. When `implementedAt` is not empty the request already exists: recommend `wontfix`.

Write `recommendation.md` with these sections:

- `## Recommendation`: the category and the state.
- `## Reasoning`: why, naming any prior rejection that resembles the request.
- `## Codebase summary`: the code that matters, briefly, and whether the request is already implemented.
- `## Since the last triage`, only when `item.md` has prior triage notes: which open questions the reporter answered, and the picture now. Do not ask resolved questions again.

When `remark` is there, the maintainer sent the last recommendation back: read `recommendation.md` first and revise it as they say.

Return `event`: `recommended`; `suggestedCategory`; `suggestedState`; and `fleshOut`: one sentence saying why the request needs fleshing out before a brief can be written, empty when it does not.
