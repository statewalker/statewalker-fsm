Diagnose the incident behind the variable `alert`.

1. Read `alert`. When `whyWrong` is given, the engineer found the previous diagnosis wrong: read
   `diagnosis.md` (read it before you rewrite it) and `whyWrong`, and diagnose again from that reason.
2. Work only from these inputs: you have no access to the systems the alert names. Mark what you infer
   as an assumption.
3. Write `diagnosis.md` in Markdown, in this shape:

   ```markdown
   # Diagnosis

   ## Probable cause

   <the most probable cause, and what in the alert points to it>

   ## Affected services

   <the services affected, one per line>

   Severity: <level>
   ```

   `<level>` is `SEV1` (the most severe), `SEV2` or `SEV3` (the least severe), alone after
   `Severity:` on its line.

Return the variable `severity`: the same level, exactly `SEV1`, `SEV2` or `SEV3`; and `event`:
`diagnosed` once `diagnosis.md` is written. When a check sent the file back, fix what it names.
