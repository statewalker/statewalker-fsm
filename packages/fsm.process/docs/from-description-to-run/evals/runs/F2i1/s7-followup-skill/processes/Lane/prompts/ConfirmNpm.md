Read `releasing` with `read_data`. The publish job is green, which does not prove that npm serves the versions. For each entry run `npm view <name>@<version> version`; the registry can lag, so repeat a missing one for a few minutes with a background until-loop.

Return `npmSeen`: a list with one entry per entry of `releasing`, `{ "version": "<the entry, exactly as in releasing>", "served": true or false, "output": "<what npm view printed, on one line>" }`.
