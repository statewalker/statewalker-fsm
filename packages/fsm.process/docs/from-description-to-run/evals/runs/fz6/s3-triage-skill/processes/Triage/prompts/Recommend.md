From `issue.json`, `context.json` and, when present, `notes.json`, recommend the roles of the item in
`target`.

Write `recommendation.json`: `category` (`bug` or `enhancement`), `state` (one state role),
`reasoning`, `summary` (brief codebase summary saying whether the request is already implemented),
`rejections` (resembling earlier rejections, possibly empty), and `wontfixReason`
(`alreadyImplemented` or `rejected`) when the state is `wontfix`. When `context.json` names an
implementation, the state is `wontfix` with `alreadyImplemented`. Return `event`: `recommended`.

Done when `recommendation.json` holds the recommendation with its reasoning.

## How the previous visit ended

When it was sent back, change only what the reason names.
