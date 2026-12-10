# FSM lane graph

Four throwaway pages that ask one question: can a hierarchical state machine be drawn the way
commit-graph tools draw git history, one point per state, with state descriptions beside the
graph? Each page is a single HTML file with no build and no dependencies; open it in a browser.

- `v1-lanes.html`: descriptions on the left, graph on the right. The longest path from the
  initial state to a final state is the spine, forward jumps take lanes on one side and back
  links on the other, and a composite state opens its sub-states in a nested panel.
- `v2-labels-and-cards.html`: the graph on the left with a label pill next to each point, and a
  card per state joined to its point by a dotted leader.
- `v3-compact.html`: v2 made compact. Translucent pills sit over the lines, and sub-states fold
  into collapsible panels as in v1.
- `v4-process-config.html`: v1's arrangement (graph left, panels right) over a real
  `FsmStateConfig`, the `metrics-analysis` process from `process-with-history`, embedded as is.
  - All lines are one colour, and every line carries its event name.
  - `""` transitions become start and exit points, and a `"*"` transition is a dotted line every
    state taps.
  - A transition to the same state leaves the bottom of its box and comes back from above,
    like a back link.
  - Firing an event follows the engine's lookup order, and an exit from a sub-state bubbles to
    the parent.
  - You can paste your own config as JSON.

Hand-made sample data (v1 to v3) is built so that its natural main path is the longest one. On
real configs the longest path is not always the one a reader expects; v4 shows this in
`FillTabs`.
