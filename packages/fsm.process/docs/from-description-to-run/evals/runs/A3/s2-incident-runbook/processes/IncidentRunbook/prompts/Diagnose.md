Diagnose the incident behind the monitoring alert in the `alert` variable. The engineer who
acknowledged the page decides from your diagnosis whether to act, so be brief and concrete.

Write `diagnosis.md` in Markdown, with these sections:

- `## Probable cause`: the cause you judge most likely, and what in the alert points to it.
- `## Affected services`: the services affected, one per line.
- `## Severity`: SEV1, SEV2 or SEV3 (SEV1 the most severe), and why.

Work from the alert and from `feedback`. You have no access to the systems: mark whatever the alert
does not state as an assumption.

When `feedback` is set, the engineer found your earlier diagnosis wrong: it holds their reasons, one
per line, the latest last. Read `diagnosis.md`, then rewrite it so that it answers every reason.
When the check sent the file back, change only what its reason names.

Return `severity`, the severity the file gives, exactly `SEV1`, `SEV2` or `SEV3`, and `event`:
`diagnosed`.
