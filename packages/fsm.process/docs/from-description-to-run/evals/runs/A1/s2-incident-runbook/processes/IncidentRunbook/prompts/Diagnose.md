Diagnose the incident described by the `alert` variable.

1. Read `alert`. When `correction` is given, an engineer found the previous `diagnosis.md` wrong for that
   reason: read the file first, then change what the correction bears on.
2. Write `diagnosis.md` in Markdown with these three sections, under exactly these headings:
   - `## Probable cause`: the most likely cause and what in the alert points to it;
   - `## Affected services`: one service per line;
   - `## Severity`: `SEV1`, `SEV2` or `SEV3`, with the reason. SEV1 is the most severe, SEV3 the least.

State as fact only what the alert or the correction says; mark anything else as an assumption. When the
alert says little, still give the most probable cause and say how unsure it is.

Return the variable `severity`: `SEV1`, `SEV2` or `SEV3`, the one the file gives. Return the variable
`services`: the affected services, each written exactly as in the file. Return `event`: `diagnosed`.

When the previous visit ended because the file or a variable failed its check, change only what that
reason names.
