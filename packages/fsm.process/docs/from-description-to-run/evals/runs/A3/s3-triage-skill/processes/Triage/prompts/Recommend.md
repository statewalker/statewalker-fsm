Read `gathered.md` and recommend how to triage the item. The maintainer reads this and decides.

Write `recommendation.md`: the recommended category and state with your reasoning, then a brief summary of the codebase relevant to the request, saying whether it is already implemented (`implementedAt`), and what `rejections` and the replies in `openQuestions` change. Keep it short enough to read in a minute.

Categories: `bug` (something is broken), `enhancement` (new feature or improvement). States:

- `needs-triage`: the maintainer needs to evaluate it further;
- `needs-info`: waiting on the reporter for more information;
- `ready-for-agent`: fully specified, an agent can take it alone (for a pull request: the next step on the diff);
- `ready-for-human`: a human must implement it (for a pull request: ready for a human to merge);
- `wontfix`: will not be actioned. A request that is already implemented (`implementedAt` is not empty) is always `wontfix`.

The claim is not verified yet: say what the verification should show. Return `recommendedCategory`, `recommendedState` and `event`: `recommended`.
