---
"@statewalker/fsm.process.view-shadcn": minor
---

The debugger's panels draw with shadcn/ui and lucide icons: the toolbar's commands, the Start
form on Field, the run tree, history, data, watches, breakpoints, held events and console, the
flame chart in the theme's tokens. A panel's surface draws flat (no card in a card); requests show
"Nothing asked." when there are none; a busy button shows its spinner after 150 ms. The state
charts take their colours from the shadcn tokens, so they follow light and dark (and a host's own
tokens). `@statewalker/fsm.process.view-shadcn/ui` exports the shadcn components the apps use.
The debugger is built from the same components as the catalog renderer and the explorer: the
shared Button, Input, NativeSelect, Checkbox, Tabs and so on, with `data-slot` on each, and the
components the catalog lacks added once in `src/ui` and shared: Toolbar, Tree, ChartFrame and the
kit's resizable split panes.
