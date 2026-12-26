Read `labelMapping` with `read_data`: the tracker's label string for each canonical role (`bug`, `enhancement`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`).

Only tell whether it was provided. Do not guess label strings and do not look for them elsewhere.

Return the variable `event`, one of:

- `mappingPresent`: `labelMapping` holds the label strings.
- `mappingMissing`: `labelMapping` is absent or empty.
