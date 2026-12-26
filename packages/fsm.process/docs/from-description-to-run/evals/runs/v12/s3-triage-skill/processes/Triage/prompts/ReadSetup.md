Read the tracker setup. Change nothing.

Read with `read_data`: `trackerConfig` (the path of the issue-tracker config) and `codebase` (the
repository). `Read` the config file, and the label mapping it holds or points to.

Return `setup`:

- `prsInScope`: true only when the config treats external pull requests as a request surface.
- `mapping`: the tracker's label string for each canonical role: `bug`, `enhancement`,
  `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Take them from the
  config or the file it points to. Never guess one: when no mapping was provided, leave `mapping`
  out.

Return `event`: `setupRead` when `setup` holds the mapping, `setupNeeded` when the mapping is
missing (the run then tells the user to run `/setup-matt-pocock-skills`).

On a send-back, change only what `## How the previous visit ended` names.

Done when setup says whether PRs are a request surface and holds every role's label, or the mapping
is missing.
