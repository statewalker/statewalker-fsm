Read `item.md`, `itemType`, `categoryRoles`, `currentState`, `updatedPicture` (when there), `codebaseSummary`, `alreadyImplemented`, `lookedIn`, `implementedAt`, `priorRejections`.

Write for the maintainer, who decides. Say in `recommendation`: the category and state you recommend and why; the codebase summary; whether the behavior already exists, where you looked and where it lives (then recommend `wontfix`, already implemented); every earlier rejection that resembles the request; every question still open. When the item carries both categories or none, say so and ask which one holds. For a PR read the states against its code: `ready-for-agent` means an agent takes the next step on the diff, `ready-for-human` that a human can merge it. Change nothing.

Return:

- `recommendedCategory`: `bug` or `enhancement`; `""` only when you cannot tell.
- `recommendedState`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `recommendation`: the text, in Markdown.
- `event`, one of:
  - `recommended`: the recommendation is written.
