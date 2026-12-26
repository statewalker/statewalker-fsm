Read the variables `workFolder`, `questions`, `assumptions`, `fault` and `defaultLoopLimit` with
`read_data`. In the work folder, `Read` `source.md`, `inventory.json` and `model.json`.

Write `design/top-level.json` in the work folder: the main phases, each with its `id` (unique),
`purpose`, `needs`, `handsOn`, `ends` (at least one), `dependsOn` (ids of the phases it must be
drawn after), `wave` (1 with no dependency, else higher than the wave of each phase it depends on)
and `perItem` (the source runs it once per item); and `assumptions`, each one you had to make
(a loop nobody bounds gets
`defaultLoopLimit`, recorded here). A phase groups steps that share data (what one writes and the next reads); steps that share nothing with their neighbours stay ungrouped. Follow the owner's answers and the
assumptions; invent nothing.

When `fault` has kind `route`, the file already exists: mend what its `reason` names and keep the
rest.

Return `designPhases`, the file's list of phases, and `event`: `drawn`.

## How the previous visit ended

When the check sent you back, change only what the reason names.

Done when the top level lists the main phases, each with its purpose, what it needs, what it hands
on and how it can end.
