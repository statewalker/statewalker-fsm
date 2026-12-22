---
"@statewalker/fsm-charts": patch
"@statewalker/fsm-viewer": patch
---

Chart panels fit their charts. A panel is as wide as its SVG and its nested panels, and ends at the
drawing's bottom edge, because an empty description no longer adds a gap. A leaf state gets no
panel, unless `buildStatechartsPanel`'s new `leafPanel` option asks for one; fsm-viewer keeps a
leaf's panel only when its `renderer` describes that leaf. No panel is a scroll box any more:
fsm-viewer's chart element scrolls as one region when the chart is wider than its container.
