---
"@statewalker/fsm-viewer": patch
---

A chart's default colours sit under `:where(#<id>)`, with no specificity, so a page can theme the
chart by setting its `--state-*` and `--transition-*` custom properties.
