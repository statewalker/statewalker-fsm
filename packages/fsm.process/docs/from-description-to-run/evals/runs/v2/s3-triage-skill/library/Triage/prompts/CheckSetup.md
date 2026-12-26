Read `labelMapping` (when there), `trackerConfigPath`.

If `labelMapping` is absent or empty, stop there: the maintainer has to run `/setup-matt-pocock-skills`. Do not go on with the canonical names.

Otherwise read the config file at `trackerConfigPath` and take from it what it says; add nothing of your own.

Return:

- `trackerConfig`, with `setupReady`: `{ "tracker": how to reach it (CLI, repository), "prsCovered": true when external PRs are a request surface, "externalPrs": who counts as external, "numberResolution": how a bare number becomes an issue or a PR }`.
- `maintainerMessage`: with `mappingMissing`, that the label mapping is missing and to run `/setup-matt-pocock-skills`; with `actionFailed`, see below.
- `event`, one of:
  - `mappingMissing`: `labelMapping` is absent or empty.
  - `actionFailed`: the config cannot be read.
  - `setupReady`: the mapping is there and the config is read.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done, that is nothing: no change was made.
