# Template package — hand-over

A new template package was built.

## Package

- `.report/template/template.json`
- `.report/template/style_guide.md`
- `.report/template/content_schema.md`
- `.report/template/derivation_notes.md`
- `.report/template/sample_skeleton.md`
- `.report/template/anchors.json`

Template: **Product Research Note**, 5 sections. The companion stage (report from template) consumes it.

## Gate

Passed (attempt 1).

## Review

approve by agent-input(claude:claude-sonnet-5-5)

## For you to settle

- [JUDGEMENT:include_a11y] "A11y" is printed only by northwind-tools.json; answers.json says "no", so it is left out (intersection of examples). No question re-asked.
- [JUDGEMENT:words] word targets are the rounded mean of the two examples' counts
- [JUDGEMENT:desk_rules] H1 (fees: management and latency budget only, no plan minimums) applies to the Product Facts "Error budget" field; H2 (name the reference suite in every reference suite comparison) written into the Projects guidance. desk_rules.md wins over examples.
- [JUDGEMENT:name] "Product Research Note" taken from the shared title prefix "Product Research Note — <product>" in both examples
- [JUDGEMENT:voice] house speaks as "we", short 2–3 sentence paragraphs, no bullets outside the fact box, rating as final bold line with scale in brackets: identical in both; recorded in the Our View analysisGuidance
- [SINGLE-SOURCE] none among included elements; A11y (single-source) excluded by answer
