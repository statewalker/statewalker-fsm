The maintainer moves `item` straight to `targetState`: trust them, skip grilling. The tracker is the folder in
`tracker` (`config.json` maps roles to label strings; `issues/<n>.json`).

Read the item and write `plan.md`: `# Override #<n> → <targetState>`, then `- Labels now: …`, `- Labels after: …`
(exactly one category label and one state label), `- Comment: …` (for ready-for-agent: an agent brief if the maintainer
wants one; for wontfix: a closing comment; otherwise none), `- Close: yes|no` (yes only for wontfix). Set `kind`
(`issue` or `pr`), `title`, `category` (the item's category role, or your judgment of `bug` or `enhancement` when it
has none), and `implementedAt` only when the requested behaviour already exists in the codebase (`repo`). Change nothing.
