Write `.report/template/content_schema.md`: how a generator fills `content.json` for this
template. A generator reading it must never see a field name that is not in `template.json`.

It holds:

1. One paragraph on the shape.
2. A worked example in a ```json block, keyed by **this template's own ids** — every section id
   and every info box id appears as a quoted JSON key:
   `{"sections": {"<id>": {"text": "…", "sources": ["<document>#p<page>"]}}, "info_boxes": {"<box id>": {"<field label>": "…"}}, "rating": "<grade>"}`.
   For a section of phase `both`, show `"analysis": "…"` beside its `text`.
3. Field semantics: what each section's `text` must cover (from its guidance), and that the info
   box fields are the labels exactly as printed.
4. Conventions: every figure carries its source; a figure without a source is not printed; the
   rating is one of the template's grades.
