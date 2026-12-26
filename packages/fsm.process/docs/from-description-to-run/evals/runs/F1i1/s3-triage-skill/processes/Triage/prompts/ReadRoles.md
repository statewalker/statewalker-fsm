Read the issue or PR in the `request` variable from the tracker the `tracker` variable describes: its
labels and its comments. Change nothing on the tracker.

Return `event`: `read`, and `inspection`:

- `stateRoles`: every state role whose label string (from `roleLabels`) the request carries, by its
  canonical name. Empty when it carries none. List all of them when they conflict.
- `categoryRoles`: every category role (`bug`, `enhancement`) it carries, the same way.
- `reporterReplied`: true when the reporter wrote after the last triage notes.
- `category`: the category its content shows, `bug` (something is broken) or `enhancement` (new
  feature or improvement), whatever its labels say.
