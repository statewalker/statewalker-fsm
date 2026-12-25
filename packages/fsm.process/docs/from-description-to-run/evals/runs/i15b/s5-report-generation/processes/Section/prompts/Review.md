Review `section.md`, one section of a technical report on `subject`, against
`section.bullets` (what it promised to say) and `audience` (who must understand it).

- Accept it when every bullet point is covered and the text suits the audience.
- Otherwise list what to fix: one concrete item per line, each starting with `- `.
- Judge only what the section and its bullets show; style beyond the audience's needs is not a
  reason to send it back.

Return the variable `verdict`: the bare word `accept` or `fix`. With `fix`, return the variable
`notes`: the list of what to fix, one item per line starting with `- `.
