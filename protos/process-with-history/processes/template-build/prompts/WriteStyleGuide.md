Write `.report/template/style_guide.md` from `template.json` and the example descriptions.

Structure:

```
# Style guide — <template name>
## Voice            register, person, tense, as the examples write; the domain vocabulary they use
## Length           per section, from the examples' word counts
## Rating scale     the grades as the examples print them; propose-and-flag where a grade is not defined; none invented
## Must-include checklists
### <section heading, spelled EXACTLY as template.json spells it>
- <a kind of fact the section must state>
### <section heading> (analysis)        — only for a section of phase both
- <a point of the reading>
## Desk rules       only when desk_rules.md exists: its rules win where this guide differs
```

Rules that drive recall and fidelity — keep them in the guide:

- Retain enumerations verbatim: every named factor or metric in the source's own terms.
- Each fact is said once, in the section that owns it.
- Checklist items name **kinds** of fact the house's next product can fill ("the number of positions
  and the top-20 weight"), never values copied from an example.
- Each side of a comparison is a checklist item: where the examples set a figure against a
  reference suite, ask for both the product's figure and the reference suite's.
- The views checklist holds judgements to reach, never facts to find.

Every section of `template.json` must have its `### <heading>` checklist.
